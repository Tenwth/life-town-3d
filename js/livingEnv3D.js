/**
 * GTA 6 灵魂级动态环境与连锁反应引擎 (LivingEnv3D)
 * 对应 4 大环境真实感核心支柱（全套纯 HD 3D 像素体素风格，严格关闭半透明 depthWrite 绝无描边杂斑）：
 * 1. 光线与材质物理互动：雨天渐变湿润/雨停缓慢蒸发、随天色反光的 14 处路面水洼 + 雨滴涟漪、夜间路灯暖光洒地光斑、浅滩/深水层次
 * 2. 状态变化与残留痕迹：雪地与湿地的像素脚印/车辙、踩水洼溅水花、烟花落地焦痕与五彩像素纸屑残留
 * 3. 生态与生活密度：4 处实时循环红绿灯（车流真停红灯！）、河面游动小鸭、日间彩蝶、夏夜萤火虫、广场鸽群
 * 4. 可交互与连锁反应：撞飞路障锥/木箱/垃圾桶物理翻滚弹跳、撞击消防栓喷出 3D 像素水柱、冲进鸽群惊飞盘旋，并惊动附近镇民转头围观吐槽！
 */
(function () {
  const S = 0.05;
  const WORLD_W = 2400;
  const WORLD_H = 1650;

  class LivingEnv3D {
    constructor(scene, pxTex) {
      this.scene = scene;
      this.pxTex = pxTex;
      this.group = new THREE.Group();
      this.scene.add(this.group);

      this.wetness = 0; // 0 = 干燥, 1 = 倾盆湿透（雨停后缓慢蒸发！）
      this.puddles = [];
      this.puddleRipples = [];
      this.lightPools = [];
      this.roadMats = [];
      this.footprints = [];
      this.fxParticles = [];
      this.trafficLights = [];
      this.trafficPhase = 0; // < 7s 绿灯, 7..8.5 黄灯, 8.5..14 红灯

      this.ducks = [];
      this.butterflies = [];
      this.fireflies = [];
      this.pigeons = [];
      this.knockProps = [];
      this.hydrants = [];

      this.rippleTimer = 0;
      this.stepTraceCd = 0;
      this.splashCd = 0;
      this.timeTick = 0;

      // 复用共享几何体与临时颜色对象，彻底杜绝每帧 GC 与显存泄漏
      this._tmpColorA = new THREE.Color();
      this._tmpColorB = new THREE.Color();
      this._geoRipple = new THREE.RingGeometry(0.08, 0.14, 10);
      this._geoFootWalk = new THREE.PlaneGeometry(0.22, 0.26);
      this._geoFootCar = new THREE.PlaneGeometry(0.2, 0.55);
      this._geoDrop = new THREE.BoxGeometry(0.18, 0.22, 0.18);

      this.initPuddles();
      this.initTrafficLights();
      this.initLightPools();
      this.initWildlife();
      this.initKnockableProps();
      this.initRiverShallows();
    }

    registerRoadMaterial(mat) {
      if (mat) this.roadMats.push(mat);
    }

    // ==================== 1. 随天色反光的动态雨后积水洼 ====================
    initPuddles() {
      const spots = [
        [340, 355, 2.4, 1.5], [520, 345, 2.0, 1.3], [880, 360, 2.8, 1.6], [1280, 350, 2.2, 1.4],
        [1580, 362, 2.5, 1.5], [1940, 352, 2.1, 1.3], [645, 620, 1.9, 2.2], [1715, 580, 2.0, 2.4],
        [380, 1315, 2.6, 1.5], [820, 1325, 2.3, 1.4], [1220, 1318, 2.7, 1.6], [1560, 1322, 2.1, 1.4],
        [1920, 1316, 2.4, 1.5], [1040, 745, 2.2, 1.5]
      ];
      spots.forEach(([wx, wy, rw, rd]) => {
        const mat = new THREE.MeshPhongMaterial({
          color: 0x6ea8cc,
          specular: 0xffffff,
          shininess: 110,
          transparent: true,
          opacity: 0,
          depthWrite: false
        });
        const mesh = new THREE.Mesh(new THREE.PlaneGeometry(rw, rd), mat);
        mesh.rotation.x = -Math.PI / 2;
        mesh.position.set(wx * S, 0.145, wy * S);
        mesh.visible = false;
        this.group.add(mesh);
        this.puddles.push({ x: wx, y: wy, r: Math.max(rw, rd) * 10, mesh, mat, baseW: rw, baseD: rd });
      });
    }

    // ==================== 2. 河岸浅滩层次（水色深浅过渡） ====================
    initRiverShallows() {
      const shallowMat = new THREE.MeshBasicMaterial({
        color: 0x8be0f0,
        transparent: true,
        opacity: 0.34,
        depthWrite: false
      });
      const len = WORLD_W * S + 30;
      const stripN = new THREE.Mesh(new THREE.PlaneGeometry(len, 0.85), shallowMat);
      stripN.rotation.x = -Math.PI / 2;
      stripN.position.set((WORLD_W * S) / 2, 0.158, 823 * S);
      const stripS = stripN.clone();
      stripS.position.z = 917 * S;
      this.group.add(stripN, stripS);
    }

    // ==================== 3. 夜间路灯与夜市地面暖光洒地光斑 ====================
    initLightPools() {
      const spots = [];
      for (let x = 220; x <= 2180; x += 320) {
        spots.push([x, 326, 2.6, 0xffd98a]);
        spots.push([x, 1292, 2.6, 0xffd98a]);
      }
      spots.push([645, 805, 2.8, 0xffd98a], [1715, 805, 2.8, 0xffd98a]);
      spots.push([295, 1210, 4.2, 0xff7b47]); // 南门大排档红灯笼暖光晕

      spots.forEach(([wx, wy, rad, col]) => {
        const mat = new THREE.MeshBasicMaterial({
          color: col,
          transparent: true,
          opacity: 0,
          depthWrite: false
        });
        const mesh = new THREE.Mesh(new THREE.CircleGeometry(rad, 16), mat);
        mesh.rotation.x = -Math.PI / 2;
        mesh.position.set(wx * S, 0.142, wy * S);
        mesh.visible = false;
        this.group.add(mesh);
        this.lightPools.push({ mesh, mat, maxOp: col === 0xff7b47 ? 0.24 : 0.18 });
      });
    }

    // ==================== 4. 4 处路口工作红绿灯（车流真的会等红灯！） ====================
    initTrafficLights() {
      const poleMat = new THREE.MeshLambertMaterial({ color: 0x353840 });
      const boxMat = new THREE.MeshLambertMaterial({ color: 0x1e2026 });
      const coords = [
        [572, 304], [1642, 304],
        [572, 1270], [1642, 1270]
      ];
      coords.forEach(([wx, wy]) => {
        const g = new THREE.Group();
        const pole = new THREE.Mesh(new THREE.BoxGeometry(0.16, 3.2, 0.16), poleMat);
        pole.position.y = 1.6; pole.castShadow = true;
        const head = new THREE.Mesh(new THREE.BoxGeometry(0.42, 1.05, 0.34), boxMat);
        head.position.set(0, 3.1, 0); head.castShadow = true;

        const rMat = new THREE.MeshBasicMaterial({ color: 0x3d1614 });
        const yMat = new THREE.MeshBasicMaterial({ color: 0x3b3112 });
        const gMat = new THREE.MeshBasicMaterial({ color: 0x2be36b });

        const rL = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.22, 0.38), rMat); rL.position.set(0, 3.4, 0);
        const yL = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.22, 0.38), yMat); yL.position.set(0, 3.1, 0);
        const gL = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.22, 0.38), gMat); gL.position.set(0, 2.8, 0);

        g.add(pole, head, rL, yL, gL);
        g.position.set(wx * S, 0, wy * S);
        this.group.add(g);
        this.trafficLights.push({ x: wx, y: wy, rMat, yMat, gMat });
      });
    }

    isRedLightForHorizontalCar(carX, carY, dir) {
      if (this.trafficPhase < 8.5) return false; // 红灯时段: 8.5s ~ 14.0s
      const stopXs = [575, 1645];
      for (const sx of stopXs) {
        const dist = (sx - carX) * dir;
        if (dist > 15 && dist < 85) return true;
      }
      return false;
    }

    // ==================== 5. 活生态：河面游鸭、日间彩蝶、夏夜萤火虫、广场可惊飞鸽群 ====================
    initWildlife() {
      // 1. 清溪河排成小队游动的小黄鸭（3 只）
      const duckMat = new THREE.MeshLambertMaterial({ color: 0xf7d354 });
      const beakMat = new THREE.MeshLambertMaterial({ color: 0xe67e22 });
      for (let i = 0; i < 3; i++) {
        const dg = new THREE.Group();
        const body = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.22, 0.44), duckMat); body.position.y = 0.14;
        const head = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.24, 0.24), duckMat); head.position.set(0, 0.3, 0.2);
        const beak = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.08, 0.14), beakMat); beak.position.set(0, 0.27, 0.36);
        dg.add(body, head, beak);
        const wx = 860 + i * 28;
        const wy = 852 + (i % 2) * 10;
        dg.position.set(wx * S, 0.12, wy * S);
        this.group.add(dg);
        this.ducks.push({ mesh: dg, x: wx, y: wy, dir: 1, spd: 18, phase: i * 1.4 });
      }

      // 2. 春夏白天花丛彩蝶（8 只）
      const bfCols = [0xf59bb4, 0xffd166, 0x74c7ec, 0xfab387];
      for (let i = 0; i < 8; i++) {
        const bg = new THREE.Group();
        const mat = new THREE.MeshBasicMaterial({ color: bfCols[i % bfCols.length], side: THREE.DoubleSide });
        const wL = new THREE.Mesh(new THREE.PlaneGeometry(0.16, 0.12), mat); wL.position.x = -0.08;
        const wR = new THREE.Mesh(new THREE.PlaneGeometry(0.16, 0.12), mat); wR.position.x = 0.08;
        bg.add(wL, wR);
        this.group.add(bg);
        const cx = (i < 4 ? 105 : 1020) + (i % 4) * 35;
        const cy = (i < 4 ? 265 : 705) + ((i + 1) % 3) * 28;
        this.butterflies.push({ group: bg, wL, wR, cx: cx * S, cz: cy * S, phase: i * 1.3, rad: 1.8 + (i % 3) * 0.7 });
      }

      // 3. 夏秋夜晚清溪河畔发光萤火虫（14 只）
      const ffMat = new THREE.MeshBasicMaterial({ color: 0xd8ff78, transparent: true, opacity: 0.9, depthWrite: false });
      for (let i = 0; i < 14; i++) {
        const m = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.11, 0.11), ffMat);
        const fx = (260 + i * 145) * S;
        const fz = (i % 2 === 0 ? 785 : 955) * S;
        m.position.set(fx, 0.9, fz);
        m.visible = false;
        this.group.add(m);
        this.fireflies.push({ mesh: m, bx: fx, bz: fz, phase: i * 0.9 });
      }

      // 4. 中心公园与广场可惊飞像素鸽群（7 只）
      const pMat = new THREE.MeshLambertMaterial({ color: 0xd8dce3 });
      const pWingMat = new THREE.MeshLambertMaterial({ color: 0x8e96a3 });
      const pSpots = [
        [980, 680], [1005, 695], [1030, 675], [965, 705],
        [450, 395], [475, 405], [495, 390]
      ];
      pSpots.forEach(([wx, wy], i) => {
        const pg = new THREE.Group();
        const body = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.2, 0.3), pMat); body.position.y = 0.15; body.castShadow = true;
        const head = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.16, 0.16), pMat); head.position.set(0, 0.28, 0.14);
        const wL = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.05, 0.18), pWingMat); wL.position.set(-0.16, 0.2, 0);
        const wR = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.05, 0.18), pWingMat); wR.position.set(0.16, 0.2, 0);
        pg.add(body, head, wL, wR);
        pg.position.set(wx * S, 0, wy * S);
        this.group.add(pg);
        this.pigeons.push({
          group: pg, wL, wR,
          homeX: wx, homeY: wy, x: wx, y: wy, h: 0,
          vx: 0, vy: 0, vh: 0,
          state: "ground", timer: 0, phase: i * 1.7
        });
      });
    }

    // ==================== 6. 可撞翻的物理街景杂物 & 可撞爆喷水的消防栓 ====================
    initKnockableProps() {
      const coneMat = new THREE.MeshLambertMaterial({ color: 0xeb6424 });
      const stripeMat = new THREE.MeshLambertMaterial({ color: 0xf7f5f0 });
      const crateMat = new THREE.MeshLambertMaterial({ color: 0xb88652, map: this.pxTex ? this.pxTex.wood : null });
      const binMat = new THREE.MeshLambertMaterial({ color: 0x486e58 });

      const specs = [
        { type: "cone",  x: 568, y: 392 }, { type: "cone",  x: 706, y: 392 },
        { type: "cone",  x: 1640, y: 392 }, { type: "cone",  x: 1785, y: 1272 },
        { type: "crate", x: 472, y: 585 }, { type: "crate", x: 350, y: 1228 },
        { type: "crate", x: 1510, y: 1235 }, { type: "crate", x: 1965, y: 555 },
        { type: "bin",   x: 280, y: 396 }, { type: "bin",   x: 965, y: 396 },
        { type: "bin",   x: 1380, y: 1270 }, { type: "bin",   x: 860, y: 785 }
      ];

      specs.forEach((sp) => {
        const g = new THREE.Group();
        if (sp.type === "cone") {
          const base = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.1, 0.46), coneMat); base.position.y = 0.05;
          const mid = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.32, 0.32), coneMat); mid.position.y = 0.26; mid.castShadow = true;
          const st = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.14, 0.26), stripeMat); st.position.y = 0.48;
          const top = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.18, 0.18), coneMat); top.position.y = 0.64;
          g.add(base, mid, st, top);
        } else if (sp.type === "crate") {
          const box = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.68, 0.68), crateMat);
          box.position.y = 0.34; box.castShadow = true; box.receiveShadow = true;
          g.add(box);
        } else {
          const body = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.82, 0.54), binMat); body.position.y = 0.41; body.castShadow = true;
          const lid = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.12, 0.6), new THREE.MeshLambertMaterial({ color: 0x354d40 })); lid.position.y = 0.86;
          g.add(body, lid);
        }
        g.position.set(sp.x * S, 0, sp.y * S);
        this.group.add(g);
        this.knockProps.push({
          type: sp.type, mesh: g,
          homeX: sp.x, homeY: sp.y, x: sp.x, y: sp.y, h: 0,
          vx: 0, vy: 0, vh: 0, rx: 0, rz: 0, vrx: 0, vrz: 0,
          knocked: false, cd: 0
        });
      });

      // 3 处路边红色消防栓（高速撞击会喷出 6 秒 3D 像素水柱！）
      const hydMat = new THREE.MeshLambertMaterial({ color: 0xd93829 });
      [[540, 398], [1420, 398], [660, 1272]].forEach(([wx, wy]) => {
        const hg = new THREE.Group();
        const body = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.72, 0.32), hydMat); body.position.y = 0.36; body.castShadow = true;
        const cap = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.16, 0.4), hydMat); cap.position.y = 0.76;
        const side = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.16, 0.16), hydMat); side.position.y = 0.52;
        hg.add(body, cap, side);
        hg.position.set(wx * S, 0, wy * S);
        this.group.add(hg);
        this.hydrants.push({ x: wx, y: wy, mesh: hg, sprayTimer: 0, cd: 0, emitAcc: 0 });
      });
    }

    // 每年重置被撞翻的街景道具（环保工人清理好了）
    resetPropsForNewYear() {
      for (const p of this.knockProps) {
        p.x = p.homeX; p.y = p.homeY; p.h = 0;
        p.vx = 0; p.vy = 0; p.vh = 0;
        p.rx = 0; p.rz = 0; p.vrx = 0; p.vrz = 0;
        p.knocked = false;
        p.mesh.position.set(p.x * S, 0, p.y * S);
        p.mesh.rotation.set(0, 0, 0);
      }
    }

    // 烟花落地焦痕与五彩像素纸屑残留
    spawnFireworkResidue(wx, wy) {
      const scorch = new THREE.Mesh(
        new THREE.CircleGeometry(0.55, 10),
        new THREE.MeshBasicMaterial({ color: 0x26221e, transparent: true, opacity: 0.45, depthWrite: false })
      );
      scorch.rotation.x = -Math.PI / 2;
      scorch.position.set(wx * S, 0.146, wy * S);
      this.group.add(scorch);
      this.footprints.push({ mesh: scorch, life: 22, maxLife: 22 });

      const cols = [0xff595e, 0xffca3a, 0x8ac926, 0x1982c4, 0xf78fb3];
      for (let i = 0; i < 10; i++) {
        const cf = new THREE.Mesh(
          new THREE.PlaneGeometry(0.18, 0.18),
          new THREE.MeshBasicMaterial({ color: cols[i % cols.length], transparent: true, opacity: 0.9, depthWrite: false })
        );
        cf.rotation.x = -Math.PI / 2;
        cf.position.set((wx + (Math.random() - 0.5) * 70) * S, 0.148, (wy + (Math.random() - 0.5) * 70) * S);
        this.group.add(cf);
        this.footprints.push({ mesh: cf, life: 20, maxLife: 20 });
      }
    }

    spawnSplash(wx, wy, count = 5) {
      for (let i = 0; i < count; i++) {
        const m = new THREE.Mesh(
          new THREE.BoxGeometry(0.13, 0.13, 0.13),
          new THREE.MeshBasicMaterial({ color: 0xa8e6ff, transparent: true, opacity: 0.85, depthWrite: false })
        );
        m.position.set(wx * S, 0.22, wy * S);
        this.group.add(m);
        const ang = Math.random() * Math.PI * 2;
        this.fxParticles.push({
          mesh: m,
          vx: Math.cos(ang) * (1.2 + Math.random() * 1.4),
          vy: 2.2 + Math.random() * 2.0,
          vz: Math.sin(ang) * (1.2 + Math.random() * 1.4),
          life: 0.48
        });
      }
    }

    // 每帧更新所有动态环境、材质湿润蒸发、脚印车辙、生态动物与物理连锁反应
    update(dt, envState) {
      this.timeTick += dt;
      const {
        weather = "clear",
        seasonIndex = 0,
        timeIndex = 0,
        nightFactor = 0,
        skyHex = 0x99d1f2,
        player = null,
        playerMoved = false,
        isSprinting = false,
        onChainReact = null
      } = envState || {};

      // 1. 路面湿润度渐变（下雨迅速变湿，雨停后缓慢自然风干！）
      const wantWet = weather === "rain" ? 1 : 0;
      const wetRate = weather === "rain" ? 0.18 : 0.038;
      this.wetness += (wantWet - this.wetness) * Math.min(1, dt * wetRate);
      if (this.wetness < 0.005) this.wetness = 0;

      // 柏油路面随湿润度变深反光（复用临时 Color，避免每帧分配 GC）
      this._tmpColorA.setHex(0xc2c5cc);
      this._tmpColorB.setHex(0x737b8a);
      this._tmpColorA.lerp(this._tmpColorB, this.wetness);
      for (const rm of this.roadMats) {
        rm.color.copy(this._tmpColorA);
        if (rm.shininess != null) rm.shininess = 10 + this.wetness * 85;
      }

      // 14 处路面水洼：随湿度显隐、随天色/夜色实时变反光色！
      this._tmpColorA.setHex(skyHex);
      this._tmpColorB.setHex(nightFactor >= 0.5 ? 0xffb866 : 0xb8e6ff);
      this._tmpColorA.lerp(this._tmpColorB, 0.35);
      for (const pd of this.puddles) {
        if (this.wetness > 0.06) {
          pd.mesh.visible = true;
          const sc = 0.4 + 0.6 * this.wetness;
          pd.mesh.scale.set(sc, sc, 1);
          pd.mat.opacity = Math.min(0.68, this.wetness * 0.72);
          pd.mat.color.copy(this._tmpColorA);
        } else {
          pd.mesh.visible = false;
        }
      }

      // 雨天在水洼上冒出像素雨滴涟漪（共享几何体 + 消失时释放材质）
      if (weather === "rain" && this.wetness > 0.2) {
        this.rippleTimer -= dt;
        if (this.rippleTimer <= 0) {
          this.rippleTimer = 0.22;
          const pd = this.puddles[Math.floor(Math.random() * this.puddles.length)];
          const ring = new THREE.Mesh(
            this._geoRipple,
            new THREE.MeshBasicMaterial({ color: 0xdff6ff, side: THREE.DoubleSide, transparent: true, opacity: 0.7, depthWrite: false })
          );
          ring.rotation.x = -Math.PI / 2;
          ring.position.set(
            (pd.x + (Math.random() - 0.5) * pd.baseW * 12) * S,
            0.152,
            (pd.y + (Math.random() - 0.5) * pd.baseD * 12) * S
          );
          this.group.add(ring);
          this.puddleRipples.push({ mesh: ring, life: 0.55 });
        }
      }
      for (let i = this.puddleRipples.length - 1; i >= 0; i--) {
        const rp = this.puddleRipples[i];
        rp.life -= dt;
        const sc = 1 + (0.55 - rp.life) * 5.2;
        rp.mesh.scale.set(sc, sc, 1);
        rp.mesh.material.opacity = Math.max(0, rp.life * 1.2);
        if (rp.life <= 0) {
          this.group.remove(rp.mesh);
          if (rp.mesh.material) rp.mesh.material.dispose();
          this.puddleRipples.splice(i, 1);
        }
      }

      // 2. 夜间路灯与夜市地面暖光晕
      for (const lp of this.lightPools) {
        lp.mesh.visible = nightFactor >= 0.35;
        if (lp.mesh.visible) {
          lp.mat.opacity = lp.maxOp * nightFactor * (0.94 + Math.sin(this.timeTick * 3) * 0.06);
        }
      }

      // 3. 路口红绿灯自动循环（绿 7s -> 黄 1.5s -> 红 5.5s）
      this.trafficPhase = (this.trafficPhase + dt) % 14.0;
      for (const tl of this.trafficLights) {
        tl.gMat.color.setHex(this.trafficPhase < 7.0 ? 0x2be36b : 0x163320);
        tl.yMat.color.setHex(this.trafficPhase >= 7.0 && this.trafficPhase < 8.5 ? 0xffd23f : 0x3b3112);
        tl.rMat.color.setHex(this.trafficPhase >= 8.5 ? 0xff3b2f : 0x3d1614);
      }

      // 4. 玩家脚印 / 车辙残留 + 踩水洼溅水花！
      if (player && playerMoved) {
        this.stepTraceCd -= dt;
        const leaveTrace = seasonIndex === 3 || this.wetness > 0.22;
        if (leaveTrace && this.stepTraceCd <= 0 && this.footprints.length < 90) {
          this.stepTraceCd = player.vehicle === "walk" ? 0.24 : 0.11;
          const isCar = player.vehicle === "car";
          const col = seasonIndex === 3 ? 0x9eb0b5 : 0x3c434d;
          const offsets = isCar ? [-0.52, 0.52] : [0];
          const cos = Math.cos(player.yaw);
          const sin = Math.sin(player.yaw);
          offsets.forEach((lat) => {
            const fp = new THREE.Mesh(
              isCar ? this._geoFootCar : this._geoFootWalk,
              new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.42, depthWrite: false })
            );
            fp.rotation.x = -Math.PI / 2;
            fp.rotation.z = -player.yaw;
            fp.position.set(player.x * S + lat * cos, 0.144, player.y * S - lat * sin);
            this.group.add(fp);
            this.footprints.push({ mesh: fp, life: 13, maxLife: 13 });
          });
        }

        // 踩水洼溅水花！
        this.splashCd -= dt;
        if (this.wetness > 0.2 && this.splashCd <= 0) {
          for (const pd of this.puddles) {
            if (Math.hypot(player.x - pd.x, player.y - pd.y) < pd.r) {
              this.splashCd = 0.28;
              this.spawnSplash(player.x, player.y, player.vehicle === "walk" ? 5 : 9);
              if (window.TownSound && window.TownSound.splash) window.TownSound.splash();
              break;
            }
          }
        }
      }

      for (let i = this.footprints.length - 1; i >= 0; i--) {
        const f = this.footprints[i];
        f.life -= dt;
        if (f.life < 3) f.mesh.material.opacity = Math.max(0, (f.life / 3) * 0.42);
        if (f.life <= 0) {
          this.group.remove(f.mesh);
          if (f.mesh.material) f.mesh.material.dispose();
          this.footprints.splice(i, 1);
        }
      }

      // 5. 生态动物：河面游鸭 / 彩蝶 / 萤火虫 / 可惊飞鸽群
      for (const dk of this.ducks) {
        dk.x += dk.dir * dk.spd * dt;
        if (dk.x > 1580) dk.dir = -1;
        if (dk.x < 740) dk.dir = 1;
        dk.mesh.position.set(dk.x * S, 0.12 + Math.sin(this.timeTick * 3.5 + dk.phase) * 0.04, dk.y * S);
        dk.mesh.rotation.y = dk.dir > 0 ? Math.PI / 2 : -Math.PI / 2;
      }

      const showButterflies = (seasonIndex === 0 || seasonIndex === 1) && nightFactor < 0.5 && weather === "clear";
      for (const bf of this.butterflies) {
        bf.group.visible = showButterflies;
        if (!showButterflies) continue;
        const a = this.timeTick * 1.3 + bf.phase;
        bf.group.position.set(bf.cx + Math.cos(a) * bf.rad, 1.1 + Math.sin(a * 2.2) * 0.35, bf.cz + Math.sin(a * 0.8) * bf.rad);
        bf.group.rotation.y = -a;
        const fl = Math.sin(this.timeTick * 18 + bf.phase) * 0.7;
        bf.wL.rotation.y = fl; bf.wR.rotation.y = -fl;
      }

      const showFireflies = (seasonIndex === 1 || seasonIndex === 2) && nightFactor >= 0.45 && weather === "clear";
      for (const ff of this.fireflies) {
        ff.mesh.visible = showFireflies;
        if (!showFireflies) continue;
        ff.mesh.position.set(
          ff.bx + Math.sin(this.timeTick * 0.9 + ff.phase) * 1.8,
          0.9 + Math.sin(this.timeTick * 1.7 + ff.phase) * 0.45,
          ff.bz + Math.cos(this.timeTick * 0.8 + ff.phase) * 1.5
        );
        ff.mesh.material.opacity = 0.35 + Math.abs(Math.sin(this.timeTick * 2.5 + ff.phase)) * 0.65;
      }

      // 广场鸽群（玩家靠近冲刺即惊飞盘旋！）
      let startledFlock = false;
      for (const pg of this.pigeons) {
        if (pg.state === "ground") {
          pg.group.position.y = Math.abs(Math.sin(this.timeTick * 4 + pg.phase)) * 0.05;
          pg.wL.rotation.z = 0; pg.wR.rotation.z = 0;
          if (player && Math.hypot(player.x - pg.x, player.y - pg.y) < (isSprinting || player.vehicle !== "walk" ? 75 : 42)) {
            pg.state = "flying";
            pg.timer = 4.2 + Math.random() * 1.5;
            const ang = Math.atan2(pg.y - player.y, pg.x - player.x) + (Math.random() - 0.5) * 1.2;
            pg.vx = Math.cos(ang) * 95;
            pg.vy = Math.sin(ang) * 95;
            pg.vh = 5.2 + Math.random() * 1.6;
            startledFlock = true;
          }
        } else {
          pg.timer -= dt;
          pg.x += pg.vx * dt;
          pg.y += pg.vy * dt;
          pg.h = Math.max(0, pg.h + pg.vh * dt);
          if (pg.timer > 1.8) {
            pg.vh += (0 - pg.vh) * Math.min(1, dt * 1.5);
          } else {
            // 盘旋回落原广场
            const toX = pg.homeX - pg.x;
            const toY = pg.homeY - pg.y;
            pg.vx += (toX * 1.4 - pg.vx) * Math.min(1, dt * 2.2);
            pg.vy += (toY * 1.4 - pg.vy) * Math.min(1, dt * 2.2);
            pg.vh = -pg.h / Math.max(0.2, pg.timer);
          }
          const fl = Math.sin(this.timeTick * 22 + pg.phase) * 0.85;
          pg.wL.rotation.z = fl; pg.wR.rotation.z = -fl;
          pg.group.rotation.y = Math.atan2(pg.vx, pg.vy);
          pg.group.position.set(pg.x * S, pg.h, pg.y * S);
          if (pg.timer <= 0) {
            pg.state = "ground";
            pg.x = pg.homeX; pg.y = pg.homeY; pg.h = 0;
            pg.group.position.set(pg.x * S, 0, pg.y * S);
          }
        }
      }
      if (startledFlock && window.TownSound && window.TownSound.flutter) {
        window.TownSound.flutter();
      }

      // 6. 可撞翻物理街景杂物（路障锥 / 木箱 / 垃圾桶）& 连锁反应
      for (const p of this.knockProps) {
        if (p.cd > 0) p.cd -= dt;
        if (player && p.cd <= 0 && Math.hypot(player.x - p.x, player.y - p.y) < 26) {
          p.cd = 1.1;
          p.knocked = true;
          const dx = p.x - player.x;
          const dy = p.y - player.y;
          const d = Math.max(1, Math.hypot(dx, dy));
          const power = (isSprinting || player.vehicle !== "walk") ? 150 : 85;
          p.vx = (dx / d) * power + (Math.random() - 0.5) * 30;
          p.vy = (dy / d) * power + (Math.random() - 0.5) * 30;
          p.vh = 4.6 + Math.random() * 2.2;
          p.vrx = (Math.random() - 0.5) * 14;
          p.vrz = (Math.random() - 0.5) * 14;
          if (window.TownSound && window.TownSound.clatter) window.TownSound.clatter();
          if (onChainReact) onChainReact("prop", p.x, p.y, p.type);
        }
        if (p.h > 0 || Math.abs(p.vx) > 1 || Math.abs(p.vy) > 1) {
          p.x = Math.max(40, Math.min(WORLD_W - 40, p.x + p.vx * dt));
          p.y = Math.max(50, Math.min(WORLD_H - 40, p.y + p.vy * dt));
          p.h += p.vh * dt;
          p.vh -= 17 * dt;
          p.rx += p.vrx * dt;
          p.rz += p.vrz * dt;
          if (p.h <= 0) {
            p.h = 0;
            if (Math.abs(p.vh) > 1.8) {
              p.vh = -p.vh * 0.42;
            } else {
              p.vh = 0;
            }
            p.vx *= 0.72; p.vy *= 0.72;
            p.vrx *= 0.65; p.vrz *= 0.65;
          }
          p.mesh.position.set(p.x * S, p.h, p.y * S);
          p.mesh.rotation.set(p.rx, 0, p.rz);
        }
      }

      // 7. 撞击消防栓喷出 3D 像素水柱！
      for (const hy of this.hydrants) {
        if (hy.cd > 0) hy.cd -= dt;
        if (player && hy.cd <= 0 && (isSprinting || player.vehicle !== "walk") && Math.hypot(player.x - hy.x, player.y - hy.y) < 26) {
          hy.cd = 8;
          hy.sprayTimer = 6.0;
          if (window.TownSound && window.TownSound.splash) window.TownSound.splash();
          if (onChainReact) onChainReact("hydrant", hy.x, hy.y, "hydrant");
        }
        if (hy.sprayTimer > 0) {
          hy.sprayTimer -= dt;
          hy.emitAcc += dt;
          if (hy.emitAcc >= 0.06) {
            hy.emitAcc = 0;
            const drop = new THREE.Mesh(
              this._geoDrop,
              new THREE.MeshBasicMaterial({ color: 0x9ce3ff, transparent: true, opacity: 0.88, depthWrite: false })
            );
            drop.position.set(hy.x * S, 0.88, hy.y * S);
            this.group.add(drop);
            const ang = Math.random() * Math.PI * 2;
            this.fxParticles.push({
              mesh: drop,
              vx: Math.cos(ang) * (1.2 + Math.random() * 1.4),
              vy: 6.5 + Math.random() * 2.5,
              vz: Math.sin(ang) * (1.2 + Math.random() * 1.4),
              life: 0.9
            });
          }
        }
      }

      // 通用水花/喷泉微粒物理更新（消失时释放材质防止显存泄漏）
      for (let i = this.fxParticles.length - 1; i >= 0; i--) {
        const fx = this.fxParticles[i];
        fx.life -= dt;
        fx.vy -= 14 * dt;
        fx.mesh.position.x += fx.vx * dt;
        fx.mesh.position.y = Math.max(0.14, fx.mesh.position.y + fx.vy * dt);
        fx.mesh.position.z += fx.vz * dt;
        fx.mesh.material.opacity = Math.max(0, fx.life * 1.1);
        if (fx.life <= 0) {
          this.group.remove(fx.mesh);
          if (fx.mesh.geometry && fx.mesh.geometry !== this._geoDrop) fx.mesh.geometry.dispose();
          if (fx.mesh.material) fx.mesh.material.dispose();
          this.fxParticles.splice(i, 1);
        }
      }
    }
  }

  window.LivingEnv3D = LivingEnv3D;
})();
