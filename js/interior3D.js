/**
 * 3D 像素温馨自家室内小屋 (HomeInterior3D)
 * 灵感源自 GitHub: kiuckhuang/cozy-room & amiradeu/mistwood-cottage
 * - 纯程序化像素体素家具，零外部贴图/模型依赖
 * - 随房产等级（老城单间 -> 电梯两居 -> 滨河大平层）实时变换房间面积与精装陈设
 * - 家具全部可点击交互：大床休息 / 电脑书桌学习 / 灶台烹饪料理 / 推门回小镇
 * - 已领养的小柴犬「阿柴」会乖乖趴在室内地毯上摇尾巴陪你！
 */
(function () {
  class HomeInterior3D {
    constructor(renderer, pxTex, onAction) {
      this.renderer = renderer;
      this.pxTex = pxTex;
      this.onAction = onAction || function () {};
      this.active = false;
      this.scene = new THREE.Scene();
      this.camera = new THREE.PerspectiveCamera(40, 960 / 580, 0.2, 80);
      this.raycaster = new THREE.Raycaster();
      this.mouseNDC = new THREE.Vector2();
      this.clickables = [];
      this.roomGroup = new THREE.Group();
      this.scene.add(this.roomGroup);

      this.orbitYaw = 0.72;
      this.timeTick = 0;
      this.petMesh = null;
      this.lampLight = null;
      this.steamPuffs = [];
      this.steamTimer = 0;

      // 基础室内灯光
      this.hemi = new THREE.HemisphereLight(0xfff4e0, 0x6b5c4d, 0.85);
      this.scene.add(this.hemi);

      this.dirLight = new THREE.DirectionalLight(0xfff1d6, 1.05);
      this.dirLight.position.set(8, 13, 9);
      this.dirLight.castShadow = true;
      this.dirLight.shadow.mapSize.width = 1024;
      this.dirLight.shadow.mapSize.height = 1024;
      this.scene.add(this.dirLight);

      this.lampLight = new THREE.PointLight(0xffcf82, 0.8, 14, 1.4);
      this.lampLight.position.set(-2.5, 2.4, -2.2);
      this.scene.add(this.lampLight);
    }

    buildRoom(houseTier, timeIndex, hasPet, achCount) {
      while (this.roomGroup.children.length > 0) {
        this.roomGroup.remove(this.roomGroup.children[0]);
      }
      this.clickables = [];
      this.steamPuffs = [];
      this.petMesh = null;

      const isVilla = houseTier === "villa";
      const isApt = houseTier === "apt";
      const rw = isVilla ? 10.5 : isApt ? 8.6 : 7.0;
      const rd = isVilla ? 9.5 : isApt ? 7.8 : 6.4;
      const rh = isVilla ? 4.4 : 3.9;
      const isNight = timeIndex >= 2;

      const skyCols = [0xd6ecfa, 0x99d1f2, 0xe68d5c, 0x16223d];
      const bgCols  = [0x2a2621, 0x2a2621, 0x221d1a, 0x131622];
      this.scene.background = new THREE.Color(bgCols[timeIndex] || 0x2a2621);
      this.dirLight.intensity = isNight ? 0.55 : 1.08;
      this.lampLight.intensity = isNight ? 1.65 : 0.45;

      const px = this.pxTex;
      const woodMat = new THREE.MeshLambertMaterial({ color: isVilla ? 0xd9b382 : isApt ? 0xcfa574 : 0xb58b5c, map: px ? px.wood : null });
      const wallMat = new THREE.MeshLambertMaterial({ color: isVilla ? 0xfcf6ea : isApt ? 0xf2ede1 : 0xe8decb, map: px ? px.wall : null });
      const trimMat = new THREE.MeshLambertMaterial({ color: 0x7a5738 });

      // 1. 地板 + 两面切角微缩墙壁（立体盒子盆景视角）
      const floor = new THREE.Mesh(new THREE.BoxGeometry(rw, 0.35, rd), woodMat);
      floor.position.y = -0.175;
      floor.receiveShadow = true;
      this.roomGroup.add(floor);

      const wallBack = new THREE.Mesh(new THREE.BoxGeometry(rw, rh, 0.28), wallMat);
      wallBack.position.set(0, rh / 2, -rd / 2);
      wallBack.receiveShadow = true;
      const wallLeft = new THREE.Mesh(new THREE.BoxGeometry(0.28, rh, rd), wallMat);
      wallLeft.position.set(-rw / 2, rh / 2, 0);
      wallLeft.receiveShadow = true;
      this.roomGroup.add(wallBack, wallLeft);

      // 踢脚线
      const baseB = new THREE.Mesh(new THREE.BoxGeometry(rw, 0.22, 0.34), trimMat);
      baseB.position.set(0, 0.11, -rd / 2 + 0.04);
      const baseL = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.22, rd), trimMat);
      baseL.position.set(-rw / 2 + 0.04, 0.11, 0);
      this.roomGroup.add(baseB, baseL);

      // 2. 窗外昼夜风景窗（大平层是超宽落地江景窗！）
      const winW = isVilla ? 4.4 : isApt ? 2.8 : 1.9;
      const winH = isVilla ? 2.4 : 1.7;
      const winFrame = new THREE.Mesh(new THREE.BoxGeometry(winW + 0.28, winH + 0.28, 0.18), trimMat);
      winFrame.position.set(0.6, rh * 0.56, -rd / 2 + 0.14);
      const winGlass = new THREE.Mesh(
        new THREE.BoxGeometry(winW, winH, 0.22),
        new THREE.MeshBasicMaterial({ color: skyCols[timeIndex] || 0x99d1f2 })
      );
      winGlass.position.set(0.6, rh * 0.56, -rd / 2 + 0.15);
      this.roomGroup.add(winFrame, winGlass);

      // 3. 柔软地毯
      const rugCol = isVilla ? 0xb84032 : isApt ? 0x5c8f79 : 0xc49c5e;
      const rug = new THREE.Mesh(
        new THREE.BoxGeometry(rw * 0.48, 0.05, rd * 0.44),
        new THREE.MeshLambertMaterial({ color: rugCol })
      );
      rug.position.set(0.2, 0.025, 0.3);
      rug.receiveShadow = true;
      this.roomGroup.add(rug);

      const addClickable = (mesh, action, label) => {
        mesh.userData = { interiorAction: action, label };
        this.clickables.push(mesh);
      };

      // 4. 可点击【舒适大床】（左后角）
      const bedGroup = new THREE.Group();
      const bedW = isVilla ? 2.4 : 1.85;
      const bedBase = new THREE.Mesh(new THREE.BoxGeometry(bedW, 0.5, 2.6), trimMat);
      bedBase.position.y = 0.25; bedBase.castShadow = true;
      const mattress = new THREE.Mesh(new THREE.BoxGeometry(bedW - 0.14, 0.3, 2.46), new THREE.MeshLambertMaterial({ color: 0xfaf5eb }));
      mattress.position.y = 0.62;
      const quilt = new THREE.Mesh(
        new THREE.BoxGeometry(bedW - 0.1, 0.22, 1.65),
        new THREE.MeshLambertMaterial({ color: isVilla ? 0xc94a38 : isApt ? 0x4b7fa3 : 0xd6894b })
      );
      quilt.position.set(0, 0.72, 0.36); quilt.castShadow = true;
      const pillow = new THREE.Mesh(new THREE.BoxGeometry(bedW * 0.62, 0.22, 0.48), new THREE.MeshLambertMaterial({ color: 0xffffff }));
      pillow.position.set(0, 0.84, -0.82);
      const headboard = new THREE.Mesh(new THREE.BoxGeometry(bedW, 1.25, 0.18), trimMat);
      headboard.position.set(0, 0.625, -1.26);
      bedGroup.add(bedBase, mattress, quilt, pillow, headboard);
      bedGroup.position.set(-rw / 2 + bedW / 2 + 0.45, 0, -rd / 2 + 1.55);
      this.roomGroup.add(bedGroup);
      addClickable(quilt, "rest", "床铺（睡一觉回健康）");
      addClickable(bedBase, "rest", "床铺（睡一觉回健康）");

      // 床头暖灯
      const lampStand = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.75, 0.24), trimMat);
      lampStand.position.set(-rw / 2 + 0.55, 0.38, -rd / 2 + 3.2);
      const lampShade = new THREE.Mesh(
        new THREE.BoxGeometry(0.48, 0.42, 0.48),
        new THREE.MeshLambertMaterial({ color: 0xffebb3, emissive: isNight ? 0xffb84d : 0x3b2a0f })
      );
      lampShade.position.set(-rw / 2 + 0.55, 0.96, -rd / 2 + 3.2);
      this.roomGroup.add(lampStand, lampShade);
      this.lampLight.position.set(-rw / 2 + 0.8, 1.9, -rd / 2 + 3.2);

      // 5. 可点击【电脑书桌】（左侧靠墙）
      const deskGroup = new THREE.Group();
      const deskTop = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.12, 2.0), woodMat);
      deskTop.position.y = 0.95; deskTop.castShadow = true;
      const leg1 = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.92, 0.12), trimMat); leg1.position.set(0, 0.46, -0.88);
      const leg2 = leg1.clone(); leg2.position.z = 0.88;
      const monitor = new THREE.Mesh(
        new THREE.BoxGeometry(0.12, 0.62, 0.95),
        new THREE.MeshLambertMaterial({ color: 0x262930, emissive: 0x1b3c59 })
      );
      monitor.position.set(-0.22, 1.38, 0);
      const screenGlow = new THREE.Mesh(
        new THREE.BoxGeometry(0.04, 0.48, 0.82),
        new THREE.MeshBasicMaterial({ color: 0x8ad4ff })
      );
      screenGlow.position.set(-0.15, 1.38, 0);
      const chair = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.52, 0.65), new THREE.MeshLambertMaterial({ color: 0x4d5d73 }));
      chair.position.set(0.85, 0.26, 0);
      deskGroup.add(deskTop, leg1, leg2, monitor, screenGlow, chair);
      deskGroup.position.set(-rw / 2 + 0.85, 0, rd / 2 - 1.45);
      this.roomGroup.add(deskGroup);
      addClickable(deskTop, "study", "书桌电脑（充电学习/做副业）");
      addClickable(monitor, "study", "书桌电脑（充电学习/做副业）");

      // 6. 可点击【温馨像素灶台厨房】（右后侧）
      const kitGroup = new THREE.Group();
      const counter = new THREE.Mesh(new THREE.BoxGeometry(2.3, 1.0, 1.05), new THREE.MeshLambertMaterial({ color: 0xe6dfd1 }));
      counter.position.y = 0.5; counter.castShadow = true;
      const topSlab = new THREE.Mesh(new THREE.BoxGeometry(2.38, 0.1, 1.12), new THREE.MeshLambertMaterial({ color: 0x5c5852 }));
      topSlab.position.y = 1.05;
      const pot = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.36, 0.56), new THREE.MeshLambertMaterial({ color: 0xbf3b2b }));
      pot.position.set(-0.45, 1.28, 0); pot.castShadow = true;
      const burner = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.05, 0.46), new THREE.MeshBasicMaterial({ color: 0xff6b2b }));
      burner.position.set(-0.45, 1.11, 0);
      kitGroup.add(counter, topSlab, pot, burner);
      kitGroup.position.set(rw / 2 - 1.55, 0, -rd / 2 + 0.8);
      this.roomGroup.add(kitGroup);
      this.potPos = new THREE.Vector3(rw / 2 - 2.0, 1.55, -rd / 2 + 0.8);
      addClickable(counter, "kitchen", "温馨灶台（打开食谱烹饪料理）");
      addClickable(pot, "kitchen", "温馨灶台（打开食谱烹饪料理）");

      // 7. 成就奖杯书架（根据已解锁人生图鉴数量摆满金色小奖杯！）
      const shelf = new THREE.Mesh(new THREE.BoxGeometry(1.5, 1.9, 0.48), trimMat);
      shelf.position.set(rw / 2 - 3.6, 0.95, -rd / 2 + 0.42);
      shelf.castShadow = true;
      this.roomGroup.add(shelf);
      const trophies = Math.min(8, Math.max(1, Math.floor((achCount || 0) / 2)));
      const goldMat = new THREE.MeshLambertMaterial({ color: 0xf4c430, emissive: 0x453208 });
      for (let i = 0; i < trophies; i++) {
        const t = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.24, 0.18), goldMat);
        t.position.set(rw / 2 - 4.1 + (i % 4) * 0.32, i < 4 ? 1.55 : 0.95, -rd / 2 + 0.56);
        this.roomGroup.add(t);
      }

      // 8. 绿植盆栽（两居/大平层专属加倍温馨！）
      if (isApt || isVilla) {
        const plantPot = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.52, 0.55), new THREE.MeshLambertMaterial({ color: 0xb85c38 }));
        plantPot.position.set(rw / 2 - 0.65, 0.26, rd / 2 - 0.7);
        const leaf1 = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.75, 0.9), new THREE.MeshLambertMaterial({ color: 0x4b943c, map: px ? px.foliage : null }));
        leaf1.position.set(rw / 2 - 0.65, 0.95, rd / 2 - 0.7); leaf1.castShadow = true;
        this.roomGroup.add(plantPot, leaf1);
      }
      if (isVilla) {
        // 大平层豪华小沙发与茶几
        const sofa = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.78, 0.95), new THREE.MeshLambertMaterial({ color: 0x3b6e5c }));
        sofa.position.set(1.4, 0.39, 1.9); sofa.castShadow = true;
        const table = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.42, 0.75), woodMat);
        table.position.set(1.4, 0.21, 0.5); table.castShadow = true;
        this.roomGroup.add(sofa, table);
      }

      // 9. 推门回小镇入口（右前角欢迎踏垫）
      const exitMat = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.08, 1.0), new THREE.MeshLambertMaterial({ color: 0xbf3b2b }));
      exitMat.position.set(rw / 2 - 1.2, 0.04, rd / 2 - 0.75);
      this.roomGroup.add(exitMat);
      addClickable(exitMat, "exit", "门口踏垫（出门回小镇街道）");

      // 10. 如果领养了小柴犬「阿柴」，它正乖乖趴在室内地毯上摇尾巴！
      if (hasPet && window.TownExtras3D && window.TownExtras3D.createPetShiba3D) {
        this.petMesh = window.TownExtras3D.createPetShiba3D(px);
        this.petMesh.position.set(0.2, 0.05, 0.35);
        this.petMesh.rotation.y = 0.6;
        this.roomGroup.add(this.petMesh);
        addClickable(this.petMesh.children[0], "pet", "抚摸阿柴（快乐+2）");
      }

      this.camDist = isVilla ? 15.2 : isApt ? 13.4 : 11.8;
    }

    enter(houseTier, timeIndex, hasPet, achCount) {
      this.active = true;
      this.orbitYaw = 0.74;
      this.buildRoom(houseTier, timeIndex, hasPet, achCount);
      this.resize(this.renderer.domElement.clientWidth || 960, this.renderer.domElement.clientHeight || 580);
    }

    exit() {
      this.active = false;
    }

    resize(w, h) {
      this.camera.aspect = Math.max(1, w) / Math.max(1, h);
      this.camera.updateProjectionMatrix();
    }

    handleClick(clientX, clientY) {
      if (!this.active) return false;
      const rect = this.renderer.domElement.getBoundingClientRect();
      this.mouseNDC.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      this.mouseNDC.y = -((clientY - rect.top) / rect.height) * 2 + 1;
      this.raycaster.setFromCamera(this.mouseNDC, this.camera);
      const hits = this.raycaster.intersectObjects(this.clickables, false);
      if (hits.length > 0 && hits[0].object.userData && hits[0].object.userData.interiorAction) {
        this.onAction(hits[0].object.userData.interiorAction);
        return true;
      }
      return false;
    }

    update(dt) {
      if (!this.active) return;
      this.timeTick += dt;
      if (this.petMesh && this.petMesh.userData && this.petMesh.userData.tail) {
        this.petMesh.userData.tail.rotation.z = Math.sin(this.timeTick * 8) * 0.35;
      }

      // 灶台热锅缓缓升起像素热气
      this.steamTimer -= dt;
      if (this.steamTimer <= 0 && this.potPos) {
        this.steamTimer = 0.55;
        const p = new THREE.Mesh(
          new THREE.BoxGeometry(0.18, 0.18, 0.18),
          new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.55, depthWrite: false })
        );
        p.position.set(this.potPos.x + (Math.random() - 0.5) * 0.2, this.potPos.y, this.potPos.z + (Math.random() - 0.5) * 0.2);
        this.roomGroup.add(p);
        this.steamPuffs.push({ mesh: p, life: 1.5 });
      }
      for (let i = this.steamPuffs.length - 1; i >= 0; i--) {
        const sf = this.steamPuffs[i];
        sf.life -= dt;
        sf.mesh.position.y += 0.7 * dt;
        sf.mesh.material.opacity = Math.max(0, (sf.life / 1.5) * 0.5);
        if (sf.life <= 0) {
          this.roomGroup.remove(sf.mesh);
          this.steamPuffs.splice(i, 1);
        }
      }

      const d = this.camDist || 12.5;
      this.camera.position.set(Math.sin(this.orbitYaw) * d, d * 0.62, Math.cos(this.orbitYaw) * d);
      this.camera.lookAt(0, 0.9, 0);
    }

    render() {
      if (!this.active) return;
      this.renderer.setRenderTarget(null);
      this.renderer.render(this.scene, this.camera);
    }
  }

  window.HomeInterior3D = HomeInterior3D;
})();
