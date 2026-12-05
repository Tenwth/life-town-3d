/**
 * 人生小镇 3D 扩展互动模块 (TownExtras3D)
 * 集合 GitHub 高赞 3D 小镇与生活模拟开源项目核心优点：
 * 1. CozyStreetBuilder / voxel-sandbox：6 种 3D 体素像素装饰自由摆放（樱花树/路灯/长椅/花坛/灯笼架/喷泉）
 * 2. Stardew / Animal Crossing：自家院旁 4 块 3D 可视化菜园地块（播种 -> 抽芽 -> 成熟发光收获）
 * 3. 3D 萌宠伴游：领养一只会摇尾巴、会跟跑、会跟着一起跳跃的体素小柴犬「阿柴」
 */
(function () {
  const DECOR_CATALOG = [
    { id: "flowerbed", name: "鲜花花坛", price: 80,  desc: "红黄像素小花箱，装点街角" },
    { id: "bench",     name: "木质长椅", price: 120, desc: "复古木板长椅，随时歇脚" },
    { id: "sakura",    name: "像素樱花树", price: 150, desc: "三层体素樱花树，春意拉满" },
    { id: "lantern",   name: "灯笼木架", price: 180, desc: "入夜自动亮暖红灯笼" },
    { id: "lamp",      name: "复古路灯", price: 200, desc: "夜晚自动亮起暖黄光晕" },
    { id: "fountain",  name: "像素喷泉", price: 350, desc: "带动态水柱的石雕小喷泉" }
  ];

  const CROP_DEFS = {
    tomato:    { id: "tomato",    name: "小番茄", seedCost: 40,  itemId: "crop_tomato",    color: 0xe04838, growYears: 1 },
    sunflower: { id: "sunflower", name: "向日葵", seedCost: 70,  itemId: "crop_sunflower", color: 0xf4c430, growYears: 1 },
    bamboo:    { id: "bamboo",    name: "招财竹", seedCost: 140, itemId: "crop_bamboo",    color: 0x3b9e56, growYears: 2 }
  };

  // 构建 6 种纯像素体素风 3D 装饰物
  function buildDecorMesh(typeId, pxTex, nightGlowList, animatedList) {
    const g = new THREE.Group();
    const woodMat = new THREE.MeshLambertMaterial({ color: 0x996e46, map: pxTex ? pxTex.wood : null });
    const stoneMat = new THREE.MeshLambertMaterial({ color: 0xd6ccb8, map: pxTex ? pxTex.path : null });

    if (typeId === "flowerbed") {
      const box = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.42, 0.9), woodMat);
      box.position.y = 0.21; box.castShadow = true; box.receiveShadow = true;
      const soil = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.12, 0.7), new THREE.MeshLambertMaterial({ color: 0x5c422c }));
      soil.position.y = 0.44;
      g.add(box, soil);
      const cols = [0xeb5e55, 0xf4c430, 0xf28db2, 0xffffff];
      for (let i = 0; i < 6; i++) {
        const stem = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.26, 0.1), new THREE.MeshLambertMaterial({ color: 0x4b943c }));
        const fx = -0.45 + (i % 3) * 0.45;
        const fz = i < 3 ? -0.15 : 0.15;
        stem.position.set(fx, 0.56, fz);
        const bud = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.2, 0.22), new THREE.MeshLambertMaterial({ color: cols[i % cols.length] }));
        bud.position.set(fx, 0.74, fz);
        g.add(stem, bud);
      }
    } else if (typeId === "bench") {
      const seat = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.2, 0.58), woodMat);
      seat.position.y = 0.42; seat.castShadow = true;
      const back = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.36, 0.14), woodMat);
      back.position.set(0, 0.68, -0.22); back.castShadow = true;
      const legMat = new THREE.MeshLambertMaterial({ color: 0x3b3834 });
      [-0.68, 0.68].forEach((lx) => {
        const leg = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.42, 0.5), legMat);
        leg.position.set(lx, 0.21, 0);
        g.add(leg);
      });
      g.add(seat, back);
    } else if (typeId === "sakura") {
      const trunk = new THREE.Mesh(new THREE.BoxGeometry(0.4, 1.5, 0.4), woodMat);
      trunk.position.y = 0.75; trunk.castShadow = true;
      const mat = new THREE.MeshLambertMaterial({ color: 0xf7a1bd, map: pxTex ? pxTex.foliage : null, flatShading: true });
      const t1 = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.8, 1.8), mat); t1.position.y = 1.72; t1.castShadow = true;
      const t2 = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.72, 1.3), mat); t2.position.set(0.06, 2.38, 0.04); t2.castShadow = true;
      const t3 = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.52, 0.8), mat); t3.position.y = 2.9; t3.castShadow = true;
      g.add(trunk, t1, t2, t3);
    } else if (typeId === "lantern") {
      const pL = new THREE.Mesh(new THREE.BoxGeometry(0.18, 2.3, 0.18), woodMat); pL.position.set(-0.7, 1.15, 0); pL.castShadow = true;
      const pR = pL.clone(); pR.position.x = 0.7;
      const bar = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.18, 0.2), woodMat); bar.position.y = 2.25; bar.castShadow = true;
      const lMat = new THREE.MeshLambertMaterial({ color: 0xd93829, emissive: 0x521208 });
      if (nightGlowList) nightGlowList.push({ mat: lMat, day: 0x3b0d06, night: 0xff4526 });
      [-0.36, 0.36].forEach((lx) => {
        const lan = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.44, 0.36), lMat);
        lan.position.set(lx, 1.9, 0);
        g.add(lan);
      });
      g.add(pL, pR, bar);
    } else if (typeId === "lamp") {
      const poleMat = new THREE.MeshLambertMaterial({ color: 0x383633 });
      const base = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.25, 0.4), poleMat); base.position.y = 0.125;
      const pole = new THREE.Mesh(new THREE.BoxGeometry(0.16, 2.6, 0.16), poleMat); pole.position.y = 1.4; pole.castShadow = true;
      const cap = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.14, 0.56), poleMat); cap.position.y = 2.88;
      const bulbMat = new THREE.MeshLambertMaterial({ color: 0xfff0c2, emissive: 0x000000 });
      if (nightGlowList) nightGlowList.push({ mat: bulbMat, day: 0x000000, night: 0xffe07d });
      const bulb = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.36, 0.36), bulbMat); bulb.position.y = 2.66;
      g.add(base, pole, cap, bulb);
    } else if (typeId === "fountain") {
      const basin = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.42, 2.1), stoneMat); basin.position.y = 0.21; basin.castShadow = true; basin.receiveShadow = true;
      const pool = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.14, 1.75), new THREE.MeshLambertMaterial({ color: 0x4caed6, map: pxTex ? pxTex.water : null }));
      pool.position.y = 0.4;
      const col = new THREE.Mesh(new THREE.BoxGeometry(0.5, 1.2, 0.5), stoneMat); col.position.y = 0.9; col.castShadow = true;
      const spout = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.42, 0.36), new THREE.MeshLambertMaterial({ color: 0x9ce3ff, transparent: true, opacity: 0.85, depthWrite: false }));
      spout.position.y = 1.72;
      if (animatedList) animatedList.push({ type: "fountain", mesh: spout, baseY: 1.72 });
      g.add(basin, pool, col, spout);
    }

    return g;
  }

  // ==================== 2. 3D 萌宠伴游：体素小柴犬「阿柴」 ====================
  function createPetShiba3D(pxTex) {
    const root = new THREE.Group();
    const furMat = new THREE.MeshLambertMaterial({ color: 0xd99244 });
    const creamMat = new THREE.MeshLambertMaterial({ color: 0xfff2d6 });
    const collarMat = new THREE.MeshLambertMaterial({ color: 0xbf3b2b });
    const darkMat = new THREE.MeshLambertMaterial({ color: 0x1e1a16 });

    const body = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.38, 0.78), furMat);
    body.position.y = 0.36; body.castShadow = true;
    const chest = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.24, 0.46), creamMat);
    chest.position.set(0, 0.28, 0.12);
    const collar = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.1, 0.14), collarMat);
    collar.position.set(0, 0.46, 0.34);

    const head = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.42, 0.44), furMat);
    head.position.set(0, 0.64, 0.44); head.castShadow = true;
    const snout = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.16, 0.18), creamMat);
    snout.position.set(0, 0.56, 0.68);
    const nose = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.07, 0.06), darkMat);
    nose.position.set(0, 0.6, 0.77);

    const eyeGeo = new THREE.BoxGeometry(0.07, 0.08, 0.05);
    const eL = new THREE.Mesh(eyeGeo, darkMat); eL.position.set(-0.12, 0.68, 0.66);
    const eR = new THREE.Mesh(eyeGeo, darkMat); eR.position.set(0.12, 0.68, 0.66);

    const earGeo = new THREE.BoxGeometry(0.12, 0.18, 0.1);
    const earL = new THREE.Mesh(earGeo, furMat); earL.position.set(-0.16, 0.9, 0.4);
    const earR = new THREE.Mesh(earGeo, furMat); earR.position.set(0.16, 0.9, 0.4);

    const legGeo = new THREE.BoxGeometry(0.13, 0.26, 0.14);
    const legs = [[-0.15, 0.13, 0.24], [0.15, 0.13, 0.24], [-0.15, 0.13, -0.24], [0.15, 0.13, -0.24]].map(([lx, ly, lz]) => {
      const m = new THREE.Mesh(legGeo, creamMat);
      m.position.set(lx, ly, lz); m.castShadow = true;
      root.add(m);
      return m;
    });

    const tail = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.3, 0.14), furMat);
    tail.position.set(0, 0.6, -0.4);
    tail.rotation.x = 0.45;

    root.add(body, chest, collar, head, snout, nose, eL, eR, earL, earR, tail);
    root.userData = { legs, tail };
    return root;
  }

  // ==================== 3. 自家院旁 3D 可视化像素菜园（4 块可种可收地块） ====================
  function createGardenPlotMesh(plotIndex, S, pxTex) {
    const group = new THREE.Group();
    const borderMat = new THREE.MeshLambertMaterial({ color: 0x8f643e, map: pxTex ? pxTex.wood : null });
    const soilMat = new THREE.MeshLambertMaterial({ color: 0x5c3e26 });

    const frame = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.2, 1.35), borderMat);
    frame.position.y = 0.1; frame.receiveShadow = true;
    const soil = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.22, 1.08), soilMat);
    soil.position.y = 0.12; soil.receiveShadow = true;

    const cropGroup = new THREE.Group();
    cropGroup.position.y = 0.24;

    // 透明碰撞体方便左键点击地块
    const hitBox = new THREE.Mesh(
      new THREE.BoxGeometry(1.85, 1.2, 1.45),
      new THREE.MeshBasicMaterial({ visible: false })
    );
    hitBox.position.y = 0.6;

    group.add(frame, soil, cropGroup, hitBox);
    group.userData = { plotIndex, cropGroup, hitBox, soilMat };
    return group;
  }

  function rebuildGardenCropVisual(plotGroup, state) {
    const cg = plotGroup.userData.cropGroup;
    while (cg.children.length > 0) cg.remove(cg.children[0]);
    if (!state || !state.cropId) {
      plotGroup.userData.soilMat.color.setHex(0x63452c);
      return;
    }
    const def = CROP_DEFS[state.cropId] || CROP_DEFS.tomato;
    plotGroup.userData.soilMat.color.setHex(state.watered ? 0x3f2918 : 0x593c24);

    const stage = state.stage || 0; // 0: 刚播种嫩芽, 1: 抽苗, 2: 成熟可收！
    const stemMat = new THREE.MeshLambertMaterial({ color: 0x489c3c });
    const fruitMat = new THREE.MeshLambertMaterial({ color: def.color, emissive: stage >= 2 ? 0x3a2808 : 0x000000 });

    const offsets = [[-0.4, -0.22], [0.4, -0.22], [-0.4, 0.22], [0.4, 0.22]];
    offsets.forEach(([ox, oz]) => {
      if (stage === 0) {
        const sprout = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.22, 0.14), stemMat);
        sprout.position.set(ox, 0.11, oz);
        cg.add(sprout);
      } else if (stage === 1) {
        const stem = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.48, 0.18), stemMat);
        stem.position.set(ox, 0.24, oz);
        const leaf = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.14, 0.36), stemMat);
        leaf.position.set(ox, 0.42, oz);
        cg.add(stem, leaf);
      } else {
        const stem = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.64, 0.18), stemMat);
        stem.position.set(ox, 0.32, oz);
        const fruit = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.34, 0.34), fruitMat);
        fruit.position.set(ox, 0.72, oz);
        fruit.castShadow = true;
        cg.add(stem, fruit);
      }
    });
  }

  window.TownExtras3D = {
    DECOR_CATALOG,
    CROP_DEFS,
    buildDecorMesh,
    createPetShiba3D,
    createGardenPlotMesh,
    rebuildGardenCropVisual
  };
})();
