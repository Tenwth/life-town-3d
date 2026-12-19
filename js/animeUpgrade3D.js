/**
 * 日漫赛璐璐画风 + GitHub 精选 4 大系统升级模块 (AnimeUpgrade3D)
 * 1. 日漫赛璐璐着色（3 阶 Toon Gradient）+ 新海诚/吉卜力场景元素（朱红鸟居、电线杆与垂弧电线、街头自动贩卖机、满开樱花、积雨云、丁达尔光束）
 * 2. NPC 四时段真实作息（清晨早点铺/晨练 -> 正午商区/书院 -> 黄昏广场/河畔 -> 夜晚南门大排档/河岸散步）
 * 3. 小镇商铺投资升级（6 大商铺 1->3 级，每年分红 + 3D 建筑肉眼可见加灯笼/花箱/二层阁楼/霓虹招牌/彩旗）
 * 4. 供 mapEngine3D 与 app.js 调用的零依赖纯 Three.js r147 扩展
 */
(function () {
  const S = 0.05;
  let sharedGradient = null;

  function getToonGradient() {
    if (sharedGradient) return sharedGradient;
    // 3 阶清晰日漫赛璐璐色阶：冷灰影 / 柔和中间调 / 明亮高光
    const colors = new Uint8Array([122, 204, 255]);
    const tex = new THREE.DataTexture(colors, 3, 1, THREE.LuminanceFormat);
    tex.minFilter = THREE.NearestFilter;
    tex.magFilter = THREE.NearestFilter;
    tex.generateMipmaps = false;
    tex.needsUpdate = true;
    sharedGradient = tex;
    return tex;
  }

  function makeToonMat(opts) {
    return new THREE.MeshToonMaterial(Object.assign({
      gradientMap: getToonGradient()
    }, opts));
  }

  // 把场景里的静态 Lambert/Phong 材质升级为日漫 3 阶赛璐璐材质（保留动态引用材质不变）
  function applyAnimeToonScene(scene, excludeSet) {
    const grad = getToonGradient();
    const converted = new Map();
    scene.traverse((obj) => {
      if (!obj.isMesh || !obj.material) return;
      const upgradeOne = (m) => {
        if (!m || (excludeSet && excludeSet.has(m))) return m;
        if (m.isMeshToonMaterial || m.isMeshBasicMaterial || m.isShaderMaterial || m.isSpriteMaterial) return m;
        if (converted.has(m)) return converted.get(m);
        if (m.isMeshLambertMaterial || m.isMeshPhongMaterial) {
          const tm = new THREE.MeshToonMaterial({
            color: m.color ? m.color.clone() : 0xffffff,
            map: m.map || null,
            transparent: !!m.transparent,
            opacity: m.opacity != null ? m.opacity : 1,
            side: m.side != null ? m.side : THREE.FrontSide,
            depthWrite: m.depthWrite != null ? m.depthWrite : true,
            emissive: m.emissive ? m.emissive.clone() : new THREE.Color(0x000000),
            emissiveIntensity: m.emissiveIntensity != null ? m.emissiveIntensity : 1,
            gradientMap: grad
          });
          converted.set(m, tm);
          return tm;
        }
        return m;
      };
      if (Array.isArray(obj.material)) {
        obj.material = obj.material.map(upgradeOne);
      } else {
        obj.material = upgradeOne(obj.material);
      }
    });
  }

  // ==================== 日漫经典街景道具（鸟居 / 电线杆与电线 / 贩卖机 / 樱花 / 积雨云 / 丁达尔光束） ====================
  function buildAnimeScenery(scene) {
    const group = new THREE.Group();
    scene.add(group);
    const sunbeams = [];
    const vendingGlows = [];
    const petals = [];

    // 1. 河畔朱红鸟居（Torii Gate）—— 放在清溪河北岸观景点 (1150, 765)
    const torii = new THREE.Group();
    const vermilion = makeToonMat({ color: 0xd93829 });
    const darkBase = makeToonMat({ color: 0x262326 });
    const goldMat = makeToonMat({ color: 0xf4c44e });
    [-1.4, 1.4].forEach((px) => {
      const base = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.5, 0.46), darkBase);
      base.position.set(px, 0.25, 0);
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.2, 3.8, 8), vermilion);
      col.position.set(px, 2.15, 0);
      col.castShadow = true;
      torii.add(base, col);
    });
    const kasagiTop = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.26, 0.48), darkBase);
    kasagiTop.position.set(0, 4.18, 0);
    const kasagi = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.26, 0.38), vermilion);
    kasagi.position.set(0, 3.94, 0);
    kasagi.castShadow = true;
    const nuki = new THREE.Mesh(new THREE.BoxGeometry(3.5, 0.22, 0.24), vermilion);
    nuki.position.set(0, 3.32, 0);
    const plaque = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.62, 0.16), darkBase);
    plaque.position.set(0, 3.62, 0.08);
    const plaqueFrame = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.48, 0.18), goldMat);
    plaqueFrame.position.set(0, 3.62, 0.09);
    torii.add(kasagiTop, kasagi, nuki, plaque, plaqueFrame);
    torii.position.set(1150 * S, 0.1, 765 * S);
    group.add(torii);

    // 2. 日漫街头发光自动贩卖机 ×4（不挡路、紧贴人行道边缘）
    const vmSpots = [
      { x: 465, y: 298, col: 0x2e86de, rot: 0 },
      { x: 1320, y: 298, col: 0xe84c3d, rot: 0 },
      { x: 870, y: 1258, col: 0x27ae60, rot: Math.PI },
      { x: 1850, y: 1258, col: 0xf39c12, rot: Math.PI }
    ];
    vmSpots.forEach((vm) => {
      const vg = new THREE.Group();
      const body = new THREE.Mesh(new THREE.BoxGeometry(0.95, 1.85, 0.65), makeToonMat({ color: vm.col }));
      body.position.y = 0.92;
      body.castShadow = true;
      const displayMat = new THREE.MeshBasicMaterial({ color: 0xfff8e6 });
      const display = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.88, 0.08), displayMat);
      display.position.set(0, 1.24, 0.31);
      const slot = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.26, 0.08), makeToonMat({ color: 0x242830 }));
      slot.position.set(0, 0.34, 0.31);
      // 缤纷饮料瓶色点
      const bottleCols = [0xff6b81, 0x54a0ff, 0x1dd1a1, 0xffd32a];
      for (let b = 0; b < 4; b++) {
        const dot = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.18, 0.09), new THREE.MeshBasicMaterial({ color: bottleCols[b] }));
        dot.position.set(-0.24 + b * 0.16, 1.32, 0.33);
        vg.add(dot);
      }
      vg.add(body, display, slot);
      vg.position.set(vm.x * S, 0.12, vm.y * S);
      vg.rotation.y = vm.rot;
      group.add(vg);
      vendingGlows.push(displayMat);
    });

    // 3. 新海诚灵魂元素：日系木质电线杆 + 垂弧电线（沿南北主干道北侧排开）
    const poleMat = makeToonMat({ color: 0x5c4738 });
    const crossMat = makeToonMat({ color: 0x3b3532 });
    const wireMat = new THREE.LineBasicMaterial({ color: 0x26242a, transparent: true, opacity: 0.55 });
    const poleRows = [
      { y: 288, xs: [140, 420, 740, 1080, 1420, 1760, 2120] },
      { y: 1252, xs: [160, 500, 840, 1200, 1560, 1920, 2240] }
    ];
    poleRows.forEach((row) => {
      const tops = [];
      row.xs.forEach((px) => {
        const pg = new THREE.Group();
        const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.14, 6.4, 6), poleMat);
        pole.position.y = 3.2;
        pole.castShadow = true;
        const bar1 = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.1, 0.12), crossMat);
        bar1.position.y = 5.95;
        const bar2 = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.09, 0.1), crossMat);
        bar2.position.y = 5.45;
        pg.add(pole, bar1, bar2);
        pg.position.set(px * S, 0.1, row.y * S);
        group.add(pg);
        tops.push(new THREE.Vector3(px * S, 5.98, row.y * S));
      });
      // 相邻电线杆之间拉出两根自然下垂的弧线电线
      for (let i = 0; i < tops.length - 1; i++) {
        [-0.45, 0.45].forEach((offsetZ) => {
          const p0 = tops[i].clone(); p0.z += offsetZ;
          const p2 = tops[i + 1].clone(); p2.z += offsetZ;
          const mid = p0.clone().lerp(p2, 0.5);
          mid.y -= 0.72;
          const curve = new THREE.QuadraticBezierCurve3(p0, mid, p2);
          const geo = new THREE.BufferGeometry().setFromPoints(curve.getPoints(10));
          group.add(new THREE.Line(geo, wireMat));
        });
      }
    });

    // 4. 满开日漫樱花树（粉白渐变双层花冠，点缀河畔与街角）
    const sakuraSpots = [
      [1040, 760], [1260, 760], [510, 770], [790, 770],
      [1580, 765], [1860, 765], [460, 965], [1480, 965],
      [220, 620], [2180, 560]
    ];
    const trunkMat = makeToonMat({ color: 0x5c3c2e });
    const sakuraPink1 = makeToonMat({ color: 0xffb7cc });
    const sakuraPink2 = makeToonMat({ color: 0xffdce8 });
    sakuraSpots.forEach(([sx, sy], idx) => {
      const sg = new THREE.Group();
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.28, 2.3, 6), trunkMat);
      trunk.position.y = 1.15;
      trunk.castShadow = true;
      const c1 = new THREE.Mesh(new THREE.DodecahedronGeometry(1.65, 0), sakuraPink1);
      c1.position.set(0, 2.7, 0);
      c1.scale.set(1.15, 0.78, 1.1);
      c1.castShadow = true;
      const c2 = new THREE.Mesh(new THREE.DodecahedronGeometry(1.15, 0), sakuraPink2);
      c2.position.set(idx % 2 ? 0.85 : -0.85, 3.15, 0.35);
      c2.scale.set(1.05, 0.75, 1.0);
      sg.add(trunk, c1, c2);
      sg.position.set(sx * S, 0.1, sy * S);
      group.add(sg);
    });

    // 5. 新海诚标志性高耸积雨云塔（远方天际线）
    const cumulusMat = new THREE.MeshBasicMaterial({ color: 0xfffdf8, transparent: true, opacity: 0.92, depthWrite: false });
    const cumulusShadow = new THREE.MeshBasicMaterial({ color: 0xcfe2f7, transparent: true, opacity: 0.75, depthWrite: false });
    const cumulusSpots = [
      { x: -12, y: 26, z: -48, sc: 1.3 },
      { x: 52, y: 31, z: -56, sc: 1.65 },
      { x: 118, y: 28, z: -50, sc: 1.4 }
    ];
    cumulusSpots.forEach((cs) => {
      const cg = new THREE.Group();
      const puffs = [
        [0, 0, 0, 7.5, cumulusShadow],
        [-5, 2, 1, 6.0, cumulusMat],
        [5.5, 2.2, 0.5, 6.2, cumulusMat],
        [0.5, 6.5, 0, 6.8, cumulusMat],
        [-2.5, 11.2, 0.4, 4.8, cumulusMat],
        [2.2, 13.5, 0, 3.6, cumulusMat]
      ];
      puffs.forEach(([px, py, pz, r, m]) => {
        const puff = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 1), m);
        puff.position.set(px, py, pz);
        cg.add(puff);
      });
      cg.scale.setScalar(cs.sc);
      cg.position.set(cs.x, cs.y, cs.z);
      group.add(cg);
    });

    // 6. 清晨/黄昏柔和丁达尔动漫光束（depthWrite: false 绝不产生描边杂斑）
    const beamGeo = new THREE.PlaneGeometry(4.2, 26);
    const beamSpots = [[24, 18], [58, 40], [92, 28]];
    beamSpots.forEach(([bx, bz]) => {
      const bMat = new THREE.MeshBasicMaterial({
        color: 0xffe4b5,
        transparent: true,
        opacity: 0.0,
        side: THREE.DoubleSide,
        depthWrite: false,
        blending: THREE.AdditiveBlending
      });
      const beam = new THREE.Mesh(beamGeo, bMat);
      beam.position.set(bx, 11, bz);
      beam.rotation.z = -0.38;
      beam.rotation.y = 0.25;
      group.add(beam);
      sunbeams.push(bMat);
    });

    // 7. 飘舞樱花瓣（始终柔和飘落，营造动画场景感）
    const petalGeo = new THREE.PlaneGeometry(0.18, 0.12);
    const petalMat = new THREE.MeshBasicMaterial({ color: 0xffc6d9, side: THREE.DoubleSide, transparent: true, opacity: 0.88, depthWrite: false });
    for (let i = 0; i < 42; i++) {
      const m = new THREE.Mesh(petalGeo, petalMat);
      const sx = 12 + Math.random() * 96;
      const sz = 10 + Math.random() * 64;
      const sy = 1.5 + Math.random() * 10;
      m.position.set(sx, sy, sz);
      group.add(m);
      petals.push({ mesh: m, phase: Math.random() * 6.28, spd: 0.65 + Math.random() * 0.55 });
    }

    return {
      group,
      update(dt, timeIndex, weather, timeTick) {
        // 丁达尔光束在清晨/黄昏晴天柔和显现
        const wantBeam = weather === "clear" ? (timeIndex === 0 ? 0.075 : timeIndex === 2 ? 0.105 : 0) : 0;
        const beamCol = timeIndex === 2 ? 0xffb36b : 0xfff0c8;
        for (const bm of sunbeams) {
          bm.opacity += (wantBeam - bm.opacity) * Math.min(1, dt * 3);
          bm.color.setHex(beamCol);
        }
        // 夜间自动贩卖机发出温暖微光
        const vmCol = timeIndex === 3 ? 0xfff6d1 : 0xf4f7fb;
        for (const vm of vendingGlows) vm.color.setHex(vmCol);
        // 樱花瓣随微风盘旋飘落
        for (const p of petals) {
          p.mesh.position.x += Math.sin(timeTick * 0.8 + p.phase) * 0.65 * dt + 0.35 * dt;
          p.mesh.position.y -= p.spd * dt;
          p.mesh.position.z += Math.cos(timeTick * 0.6 + p.phase) * 0.45 * dt;
          p.mesh.rotation.x += dt * 1.8;
          p.mesh.rotation.y += dt * 2.2;
          if (p.mesh.position.y < 0.25) {
            p.mesh.position.y = 9.5 + Math.random() * 3;
            p.mesh.position.x = 12 + Math.random() * 96;
          }
        }
      }
    };
  }

  // ==================== NPC 四时段真实作息日程（按点上下班/吃饭/逛夜市） ====================
  // 索引 0:清晨 1:正午 2:黄昏 3:夜晚
  const NPC_SCHEDULES = {
    npc_mei:     [[520, 315], [540, 340], [880, 690], [420, 1285]],
    npc_deer:    [[1060, 745], [1060, 355], [1160, 770], [460, 1280]],
    npc_coder:   [[560, 340], [1520, 360], [1480, 410], [390, 1285]],
    npc_doctor:  [[330, 645], [350, 650], [640, 730], [330, 645]],
    npc_teacher: [[1060, 330], [1080, 350], [1220, 740], [920, 1080]],
    npc_agent:   [[1960, 660], [1820, 420], [1960, 660], [1640, 1260]],
    npc_wang:    [[930, 740], [960, 760], [1100, 765], [620, 1275]],
    npc_zhou:    [[540, 350], [520, 1180], [740, 1080], [480, 1290]],
    npc_qiang:   [[520, 330], [460, 1240], [330, 1290], [310, 1290]],
    npc_mo:      [[2020, 1280], [2020, 1280], [1820, 1260], [2020, 1280]]
  };

  function updateNpcSchedules(engine, timeIndex) {
    if (!engine || !engine.npcs) return;
    const t = Math.max(0, Math.min(3, timeIndex || 0));
    for (const npc of engine.npcs) {
      const sched = NPC_SCHEDULES[npc.cfg.id];
      if (!sched || !sched[t]) continue;
      const [ax, ay] = sched[t];
      if (npc.anchorX !== ax || npc.anchorY !== ay) {
        npc.anchorX = ax;
        npc.anchorY = ay;
        // 若目标点无阻挡，立刻启动走向新日程地点
        if (!engine.isBlocked(ax, ay)) {
          npc.tx = ax;
          npc.ty = ay;
          npc.waitTimer = 0.2;
        }
      }
    }
  }

  // ==================== 小镇商铺投资升级（6 大地标 1->3 级，3D 外观肉眼可见豪华变形） ====================
  const SHOP_INVESTMENTS = [
    { id: "breakfast", name: "阿梅早点铺", desc: "升级日式暖帘门面与二层观景茶座", lv2Cost: 18000, lv2Div: 3200, lv3Cost: 48000, lv3Div: 9500 },
    { id: "market",    name: "南门大排档", desc: "升级深夜食堂灯笼长廊与天台露台", lv2Cost: 25000, lv2Div: 4800, lv3Cost: 68000, lv3Div: 14000 },
    { id: "curio",     name: "老街旧货铺", desc: "升级昭和风杂货橱窗与藏宝阁楼",   lv2Cost: 22000, lv2Div: 4200, lv3Cost: 60000, lv3Div: 12000 },
    { id: "school",    name: "清风书院",   desc: "升级樱花庭院与动漫藏书阁（额外+智力）", lv2Cost: 30000, lv2Div: 5500, lv3Cost: 80000, lv3Div: 15000, intBonus: 1 },
    { id: "office",    name: "高新创业园", desc: "升级玻璃幕墙连廊与屋顶霓虹主标", lv2Cost: 60000, lv2Div: 12000, lv3Cost: 160000, lv3Div: 35000 },
    { id: "bank",      name: "小镇证券所", desc: "升级金色迎宾门廊与全景行情塔楼", lv2Cost: 85000, lv2Div: 18000, lv3Cost: 220000, lv3Div: 52000 }
  ];

  function syncShopUpgrades(engine, shopLevels) {
    if (!engine || !engine.buildingGroups || !shopLevels) return;
    for (const shop of SHOP_INVESTMENTS) {
      const lv = Math.max(1, Math.min(3, Number(shopLevels[shop.id]) || 1));
      const grp = engine.buildingGroups[shop.id];
      const b = engine.buildings && engine.buildings.find((x) => x.id === shop.id);
      if (!grp || !b) continue;
      if (grp.userData.shopUpgradeLv === lv) continue;

      // 清理旧升级装饰
      if (grp.userData.shopUpgradeGroup) {
        grp.remove(grp.userData.shopUpgradeGroup);
        grp.userData.shopUpgradeGroup = null;
      }
      grp.userData.shopUpgradeLv = lv;
      if (lv <= 1) continue;

      const ug = new THREE.Group();
      const bw = b.w * S;
      const bd = b.h * S;
      const baseH = b.id === "office" || b.id === "bank" ? 5.8 : 4.2;

      // Lv.2：门前挂一排发光日式红灯笼 + 鲜花木箱 + 彩条遮阳棚
      const lanternMat = new THREE.MeshBasicMaterial({ color: 0xff6b57 });
      for (let i = -1; i <= 1; i++) {
        const lan = new THREE.Mesh(new THREE.SphereGeometry(0.24, 8, 6), lanternMat);
        lan.scale.set(0.9, 1.25, 0.9);
        lan.position.set(i * (bw * 0.3), 2.55, bd / 2 + 0.35);
        ug.add(lan);
      }
      const boxMat = makeToonMat({ color: 0x8c5a3c });
      const flowerMat = makeToonMat({ color: 0xff8fab });
      [-bw * 0.36, bw * 0.36].forEach((fx) => {
        const box = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.42, 0.48), boxMat);
        box.position.set(fx, 0.25, bd / 2 + 0.32);
        const fl = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.28, 0.36), flowerMat);
        fl.position.set(fx, 0.56, bd / 2 + 0.32);
        ug.add(box, fl);
      });
      const awning = new THREE.Mesh(new THREE.BoxGeometry(bw * 0.78, 0.14, 0.95), makeToonMat({ color: 0xe65c4f }));
      awning.position.set(0, 2.85, bd / 2 + 0.42);
      awning.rotation.x = 0.22;
      ug.add(awning);

      // Lv.3：屋顶加盖日漫二层阁楼 + 发光金色招牌 + 庆典彩旗
      if (lv >= 3) {
        const pent = new THREE.Mesh(new THREE.BoxGeometry(bw * 0.62, 1.7, bd * 0.56), makeToonMat({ color: 0xfff4e0 }));
        pent.position.set(0, baseH + 0.9, 0);
        pent.castShadow = true;
        const pRoof = new THREE.Mesh(new THREE.ConeGeometry(Math.max(bw, bd) * 0.44, 1.25, 4), makeToonMat({ color: 0x2b6cb0 }));
        pRoof.rotation.y = Math.PI / 4;
        pRoof.position.set(0, baseH + 2.35, 0);
        pRoof.castShadow = true;
        const neonSign = new THREE.Mesh(new THREE.BoxGeometry(bw * 0.52, 0.58, 0.18), new THREE.MeshBasicMaterial({ color: 0xffe066 }));
        neonSign.position.set(0, baseH + 1.1, bd * 0.3);
        ug.add(pent, pRoof, neonSign);

        const flagCols = [0xff6b81, 0x54a0ff, 0xffd32a, 0x1dd1a1];
        for (let k = 0; k < 4; k++) {
          const flg = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.4, 3), new THREE.MeshBasicMaterial({ color: flagCols[k] }));
          flg.rotation.z = Math.PI;
          flg.position.set(-bw * 0.36 + k * (bw * 0.24), baseH + 0.25, bd / 2 + 0.18);
          ug.add(flg);
        }
      }

      grp.add(ug);
      grp.userData.shopUpgradeGroup = ug;
    }
  }

  window.AnimeUpgrade3D = {
    getToonGradient,
    makeToonMat,
    applyAnimeToonScene,
    buildAnimeScenery,
    NPC_SCHEDULES,
    updateNpcSchedules,
    SHOP_INVESTMENTS,
    syncShopUpgrades
  };
})();
