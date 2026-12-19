/**
 * GTA 6 灵魂级“活人感”物理与差异化行为引擎 (LivingNpc3D)
 * 把 GTA 6 预告片背后的 5 大核心底层规律完整落到 HD 3D 像素体素世界：
 * 1. 实时物理反馈：转弯侧倾、急停回弹、碰撞踉跄护头本能反应（Euphoria 风格）
 * 2. 反完美人类多样性：高矮胖瘦、啤酒肚、驼背、宽肩、雀斑、黑眼圈、皱纹、胡茬、独立步态
 * 3. 微表情与环境生理：自然眨眼、开心/惊讶切脸、奔跑/夏日像素汗珠、冬日口吐白气、雨天撑伞/抬手挡雨
 * 4. 头发与布料独立次级物理：马尾辫、大衣下摆、围裙、挎包随加速度与微风弹簧摆动
 * 5. 当代微习惯与群体差异化反应：边走边刷发光手机、放烟花时「举手机拍 / 欢呼起哄 / 吓一跳 / 淡定吐槽」各不相同！
 */
(function () {
  const NPC_PROFILES = {
    npc_deer:    { height: 0.94, bodyW: 0.88, gait: "bouncy",  personality: "filmer",   umbrella: 0xf28db2, hairStyle: "ponytail", phoneHabit: true,  traits: { freckles: true } },
    npc_mei:     { height: 0.96, bodyW: 0.96, gait: "normal",  personality: "cheer",    umbrella: 0xd95b43, hairStyle: "bun",      apron: true,       traits: {} },
    npc_doctor:  { height: 1.03, bodyW: 0.90, gait: "poised",  personality: "calm",     umbrella: 0x6baed6, hairStyle: "bob",      coat: true,        traits: {} },
    npc_teacher: { height: 1.02, bodyW: 0.94, gait: "scholar", personality: "calm",     umbrella: 0x3b526b, hairStyle: "short",    traits: { glasses: true } },
    npc_coder:   { height: 0.99, bodyW: 0.93, gait: "slouch",  personality: "filmer",   umbrella: 0x4b525c, hairStyle: "messy",    phoneHabit: true,  torsoPitch: 0.09, traits: { eyebags: true, glasses: true } },
    npc_agent:   { height: 1.01, bodyW: 0.90, gait: "brisk",   personality: "filmer",   umbrella: 0xa63a4b, hairStyle: "bob",      toteBag: true,     phoneHabit: true, traits: { beautyMark: true } },
    npc_rider:   { height: 0.98, bodyW: 0.98, gait: "brisk",   personality: "skittish", umbrella: null,     hairStyle: "helmet",   traits: {} },
    npc_wang:    { height: 0.91, bodyW: 0.96, gait: "shuffle", personality: "cheer",    umbrella: 0x8a6b48, hairStyle: "short",    torsoPitch: 0.16,  traits: { elder: true, wrinkles: true, beard: true, glasses: true } },
    npc_zhou:    { height: 0.97, bodyW: 1.14, gait: "swagger", personality: "calm",     umbrella: 0x4f8a5b, hairStyle: "short",    beerBelly: true,   traits: { beard: true, wrinkles: true } },
    npc_qiang:   { height: 1.05, bodyW: 1.16, gait: "swagger", personality: "cheer",    umbrella: null,     hairStyle: "short",    apron: true,       traits: { beard: true } },
    npc_mo:      { height: 1.05, bodyW: 0.92, gait: "poised",  personality: "calm",     umbrella: 0x2b2933, hairStyle: "short",    coat: true,        traits: { elder: true, wrinkles: true, beard: true } }
  };

  function getProfile(id) {
    return NPC_PROFILES[id] || {
      height: 1.0, bodyW: 1.0, gait: "normal", personality: "cheer",
      umbrella: 0xc94a38, hairStyle: "short", traits: {}
    };
  }

  // 构建带层次关节、差异化体型、微表情材质、次级物理挂件、发光手机与雨伞的 3D 活人
  function buildLivingCharacter3D(cfg) {
    const root = new THREE.Group();
    const prof = getProfile(cfg.id);
    const traits = Object.assign({}, prof.traits);
    const shirtMat = new THREE.MeshLambertMaterial({ color: cfg.shirt || "#bf3b2b" });
    const skinMat = new THREE.MeshLambertMaterial({ color: cfg.skin || "#f3cfb3" });
    const hairMat = new THREE.MeshLambertMaterial({ color: traits.elder ? "#d6d2c9" : (cfg.hair || "#2c241e") });
    const pantsMat = new THREE.MeshLambertMaterial({ color: 0x3b3d46 });

    const walker = new THREE.Group();
    walker.scale.set(prof.bodyW, prof.height, prof.bodyW > 1.05 ? 1.06 : 1.0);
    root.add(walker);

    // 1. 髋关节腿部（以髋为轴，摆动自然）
    function makeLeg(sx) {
      const p = new THREE.Group();
      p.position.set(sx, 0.58, 0);
      const m = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.58, 0.26), pantsMat);
      m.position.y = -0.29;
      m.castShadow = true;
      p.add(m);
      return p;
    }
    const legL = makeLeg(-0.16);
    const legR = makeLeg(0.16);
    walker.add(legL, legR);

    // 2. 上半身脊柱枢轴（支持呼吸起伏、转弯侧倾、驼背、碰撞后仰！）
    const upperBody = new THREE.Group();
    upperBody.position.set(0, 0.58, 0);
    walker.add(upperBody);

    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.72, 0.36), shirtMat);
    torso.position.y = 0.36;
    torso.castShadow = true;
    upperBody.add(torso);

    // 反完美身材特征：啤酒肚（老周）
    if (prof.beerBelly) {
      const belly = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.34, 0.2), shirtMat);
      belly.position.set(0, 0.22, 0.16);
      upperBody.add(belly);
    }

    // 次级物理衣物挂件：围裙 / 白大褂与长袍下摆 / 单肩托特包
    let clothPendulum = null;
    if (prof.apron) {
      clothPendulum = new THREE.Group();
      clothPendulum.position.set(0, 0.42, 0.19);
      const ap = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.52, 0.05), new THREE.MeshLambertMaterial({ color: 0xf5efe2 }));
      ap.position.y = -0.26;
      clothPendulum.add(ap);
      upperBody.add(clothPendulum);
    } else if (prof.coat) {
      clothPendulum = new THREE.Group();
      clothPendulum.position.set(0, 0.08, -0.14);
      const hem = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.42, 0.12), shirtMat);
      hem.position.y = -0.2;
      clothPendulum.add(hem);
      upperBody.add(clothPendulum);
    }

    let bagPendulum = null;
    if (prof.toteBag) {
      bagPendulum = new THREE.Group();
      bagPendulum.position.set(0.38, 0.32, -0.02);
      const bag = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.36, 0.32), new THREE.MeshLambertMaterial({ color: 0x7c4a2d }));
      bag.position.y = -0.22;
      bag.castShadow = true;
      bagPendulum.add(bag);
      upperBody.add(bagPendulum);
    }

    // 3. 肩关节手臂（以肩为轴，支持举手机、撑伞、抬手挡雨、碰撞张开护头！）
    function makeArm(sx) {
      const p = new THREE.Group();
      p.position.set(sx, 0.66, 0);
      const sleeve = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.46, 0.22), shirtMat);
      sleeve.position.y = -0.23;
      sleeve.castShadow = true;
      const hand = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.14, 0.17), skinMat);
      hand.position.y = -0.52;
      p.add(sleeve, hand);
      return p;
    }
    const armL = makeArm(-0.42);
    const armR = makeArm(0.42);
    upperBody.add(armL, armR);

    // 右手发光像素智能手机（刷手机 & 举高拍烟花！）
    const propPhone = new THREE.Group();
    const phoneBody = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.2, 0.04), new THREE.MeshLambertMaterial({ color: 0x1e2229 }));
    const phoneScreen = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.15, 0.05), new THREE.MeshBasicMaterial({ color: 0x99e6ff }));
    propPhone.add(phoneBody, phoneScreen);
    propPhone.position.set(0, -0.56, 0.1);
    propPhone.visible = false;
    armR.add(propPhone);

    // 右手 3D 像素雨伞（下雨天自动撑开！）
    let propUmbrella = null;
    if (prof.umbrella) {
      propUmbrella = new THREE.Group();
      const stick = new THREE.Mesh(new THREE.BoxGeometry(0.06, 1.35, 0.06), new THREE.MeshLambertMaterial({ color: 0x3b3530 }));
      stick.position.y = 0.65;
      const canopyMat = new THREE.MeshLambertMaterial({ color: prof.umbrella, flatShading: true });
      const canopy = new THREE.Mesh(new THREE.BoxGeometry(1.38, 0.22, 1.38), canopyMat);
      canopy.position.y = 1.32;
      canopy.castShadow = true;
      const tip = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.14, 0.82), canopyMat);
      tip.position.y = 1.48;
      propUmbrella.add(stick, canopy, tip);
      propUmbrella.position.set(0.04, -0.46, 0.1);
      propUmbrella.visible = false;
      armR.add(propUmbrella);
    }

    // 4. 独立颈部与头颅（支持独立转头看路人、看天空烟花、低头看手机 + 4 种实时微表情！）
    const headGroup = new THREE.Group();
    headGroup.position.set(0, 0.72, 0);
    upperBody.add(headGroup);

    let faceTextures = null;
    let faceMat = skinMat;
    if (window.TownPixelArt3D && window.TownPixelArt3D.createPixelCharFace) {
      const mk = (expr) => window.TownPixelArt3D.createPixelCharFace(cfg.skin, cfg.hair, false, traits, expr);
      faceTextures = {
        normal: mk("normal"),
        blink: mk("blink"),
        happy: mk("happy"),
        surprised: mk("surprised")
      };
      faceMat = new THREE.MeshLambertMaterial({ map: faceTextures.normal });
    }
    const headMats = [skinMat, skinMat, skinMat, skinMat, faceMat, skinMat];
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.54, 0.54), headMats);
    head.position.y = 0.28;
    head.castShadow = true;
    headGroup.add(head);

    // 头发与次级物理马尾辫
    let hairPendulum = null;
    if (prof.hairStyle === "helmet") {
      const helmet = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.34, 0.64), new THREE.MeshLambertMaterial({ color: 0xeba92d }));
      helmet.position.set(0, 0.48, 0);
      helmet.castShadow = true;
      const visor = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.1, 0.12), new THREE.MeshLambertMaterial({ color: 0x22262e }));
      visor.position.set(0, 0.38, 0.32);
      headGroup.add(helmet, visor);
    } else {
      const hairTop = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.24, 0.6), hairMat);
      hairTop.position.set(0, 0.52, -0.02);
      hairTop.castShadow = true;
      const hairBack = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.36, 0.16), hairMat);
      // 日漫两侧鬓角碎发 + 额前立体刘海
      const sideLockL = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.34, 0.12), hairMat);
      sideLockL.position.set(-0.27, 0.24, 0.23);
      const sideLockR = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.34, 0.12), hairMat);
      sideLockR.position.set(0.27, 0.24, 0.23);
      headGroup.add(sideLockL, sideLockR);
      // 青春角色头顶元气呆毛 (Ahoge)
      if (!traits.elder) {
        const ahoge = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.18, 0.08), hairMat);
        ahoge.position.set(0.05, 0.69, 0.06);
        ahoge.rotation.z = -0.35;
        headGroup.add(ahoge);
      }
      // 日系水手领 / 小领结装饰
      const collar = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.12, 0.36), new THREE.MeshLambertMaterial({ color: 0xfffaf0 }));
      collar.position.set(0, 0.65, 0.02);
      const ribbon = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.12, 0.08), new THREE.MeshLambertMaterial({ color: cfg.id === "npc_deer" ? 0xff5e7e : 0xd9483b }));
      ribbon.position.set(0, 0.58, 0.21);
      upperBody.add(collar, ribbon);
      hairBack.position.set(0, 0.3, -0.25);
      headGroup.add(hairTop, hairBack);

      if (prof.hairStyle === "ponytail") {
        hairPendulum = new THREE.Group();
        hairPendulum.position.set(0, 0.42, -0.32);
        const tail1 = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.34, 0.18), hairMat);
        tail1.position.set(0, -0.14, -0.06);
        const tail2 = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.26, 0.14), hairMat);
        tail2.position.set(0, -0.38, -0.1);
        hairPendulum.add(tail1, tail2);
        headGroup.add(hairPendulum);
      } else if (prof.hairStyle === "bun") {
        const bun = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.24, 0.24), hairMat);
        bun.position.set(0, 0.62, -0.24);
        headGroup.add(bun);
      } else if (prof.hairStyle === "bob") {
        const sL = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.38, 0.24), hairMat); sL.position.set(-0.3, 0.22, -0.06);
        const sR = sL.clone(); sR.position.x = 0.3;
        headGroup.add(sL, sR);
      } else if (prof.hairStyle === "messy") {
        const tuft = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.16, 0.16), hairMat);
        tuft.position.set(0.12, 0.66, 0.08);
        tuft.rotation.z = -0.3;
        headGroup.add(tuft);
      }
    }

    // 小书包（童年）
    const backpack = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.46, 0.2), new THREE.MeshLambertMaterial({ color: 0xe3b23c }));
    backpack.position.set(0, 0.36, -0.26);
    backpack.visible = false;
    upperBody.add(backpack);

    // 仙气金环
    const auraRing = new THREE.Mesh(
      new THREE.RingGeometry(0.55, 0.72, 24),
      new THREE.MeshBasicMaterial({ color: 0xf4c44e, side: THREE.DoubleSide, transparent: true, opacity: 0.78, depthWrite: false })
    );
    auraRing.rotation.x = -Math.PI / 2;
    auraRing.position.y = 0.06;
    auraRing.visible = false;
    root.add(auraRing);

    // 3D 自行车 / 小电驴 + 3D 轿车
    const bikeGroup = new THREE.Group();
    const wheelGeo = new THREE.CylinderGeometry(0.28, 0.28, 0.12, 12);
    wheelGeo.rotateZ(Math.PI / 2);
    const wheelMat = new THREE.MeshLambertMaterial({ color: 0x222222 });
    const wF = new THREE.Mesh(wheelGeo, wheelMat); wF.position.set(0, 0.28, 0.56);
    const wB = new THREE.Mesh(wheelGeo, wheelMat); wB.position.set(0, 0.28, -0.52);
    const frameMat = new THREE.MeshLambertMaterial({ color: 0x3b82a6 });
    const frame = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.34, 1.1), frameMat);
    frame.position.set(0, 0.45, 0); frame.castShadow = true;
    const handle = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.08, 0.08), new THREE.MeshLambertMaterial({ color: 0x444444 }));
    handle.position.set(0, 0.95, 0.44);
    bikeGroup.add(wF, wB, frame, handle);
    bikeGroup.visible = false;
    root.add(bikeGroup);

    const carGroup = new THREE.Group();
    const carBodyMat = new THREE.MeshLambertMaterial({ color: cfg.shirt || "#bf3b2b" });
    const carBase = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.56, 2.65), carBodyMat); carBase.position.y = 0.48; carBase.castShadow = true;
    const carTop = new THREE.Mesh(new THREE.BoxGeometry(1.24, 0.48, 1.38), new THREE.MeshLambertMaterial({ color: 0xd6ebf5 })); carTop.position.set(0, 0.96, -0.08); carTop.castShadow = true;
    const carRoof = new THREE.Mesh(new THREE.BoxGeometry(1.26, 0.1, 1.36), carBodyMat); carRoof.position.set(0, 1.22, -0.08);
    const hlMat = new THREE.MeshBasicMaterial({ color: 0xfff099 });
    const hlL = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.16, 0.08), hlMat); hlL.position.set(-0.46, 0.5, 1.33);
    const hlR = hlL.clone(); hlR.position.x = 0.46;
    [[-0.72, 0.25, 0.78], [0.72, 0.25, 0.78], [-0.72, 0.25, -0.78], [0.72, 0.25, -0.78]].forEach(([cx, cy, cz]) => {
      const cw = new THREE.Mesh(wheelGeo, wheelMat); cw.position.set(cx, cy, cz); carGroup.add(cw);
    });
    carGroup.add(carBase, carTop, carRoof, hlL, hlR);
    carGroup.visible = false;
    root.add(carGroup);

    root.userData = {
      isCat: false,
      profile: prof,
      walker, upperBody, headGroup, legL, legR, armL, armR,
      hairPendulum, clothPendulum, bagPendulum,
      propPhone, propUmbrella,
      faceTextures, faceMat, curExpr: "normal", exprOverride: null, exprTimer: 0,
      blinkTimer: 1.5 + Math.random() * 4,
      breathPhase: Math.random() * 6,
      pendAngle: 0, pendVel: 0,
      stumbleTimer: 0, stumbleDirX: 0, stumbleDirZ: 0,
      phoneTimer: prof.phoneHabit ? (3 + Math.random() * 5) : 0,
      isUsingPhone: false,
      crowdReactTimer: 0, crowdReactType: null,
      weatherParticleCd: 1 + Math.random() * 3,
      prevYaw: 0, leanRoll: 0, leanPitch: 0,
      backpack, auraRing,
      hairMat, origHair: cfg.hair || "#2c241e",
      shirtMat, carBodyMat, frameMat,
      bikeGroup, carGroup
    };
    return root;
  }

  function setExpression(ud, expr, duration = 0) {
    if (!ud || !ud.faceTextures || !ud.faceMat) return;
    if (duration > 0) {
      ud.exprOverride = expr;
      ud.exprTimer = duration;
    }
    const target = ud.exprOverride || expr;
    if (ud.curExpr !== target && ud.faceTextures[target]) {
      ud.faceMat.map = ud.faceTextures[target];
      ud.faceMat.needsUpdate = true;
      ud.curExpr = target;
    }
  }

  function triggerStumble(root, pushX, pushZ) {
    if (!root || !root.userData || root.userData.isCat) return;
    const ud = root.userData;
    ud.stumbleTimer = 0.85;
    ud.stumbleDirX = pushX;
    ud.stumbleDirZ = pushZ;
    setExpression(ud, "surprised", 1.8);
  }

  // 每帧驱动真实微习惯、自然眨眼、弹簧头发/布料物理、雨天撑伞、刷手机与群体微反应
  function updateLivingCharacter(root, dt, ctx) {
    if (!root || !root.userData || root.userData.isCat) return;
    const ud = root.userData;
    const prof = ud.profile || {};
    const {
      isMoving = false,
      isSprinting = false,
      walkPhase = 0,
      yaw = 0,
      weather = "clear",
      seasonIndex = 0,
      isRiding = false,
      isDriving = false,
      lookTargetYaw = null,
      spawnFx = null
    } = ctx || {};

    // 1. 自然眨眼与微表情恢复
    if (ud.exprTimer > 0) {
      ud.exprTimer -= dt;
      if (ud.exprTimer <= 0) {
        ud.exprOverride = null;
        setExpression(ud, "normal");
      }
    } else {
      ud.blinkTimer -= dt;
      if (ud.blinkTimer <= 0) {
        if (ud.curExpr === "blink") {
          setExpression(ud, "normal");
          ud.blinkTimer = 2.6 + Math.random() * 4.2;
        } else {
          setExpression(ud, "blink");
          ud.blinkTimer = 0.13;
        }
      }
    }

    if (isDriving) {
      if (ud.propUmbrella) ud.propUmbrella.visible = false;
      if (ud.propPhone) ud.propPhone.visible = false;
      return;
    }

    // 2. 转弯离心侧倾 + 加速前倾 + 呼吸起伏
    let dYaw = yaw - (ud.prevYaw || 0);
    while (dYaw > Math.PI) dYaw -= Math.PI * 2;
    while (dYaw < -Math.PI) dYaw += Math.PI * 2;
    ud.prevYaw = yaw;
    const yawSpeed = Math.max(-6, Math.min(6, dYaw / Math.max(0.008, dt)));
    const wantRoll = isMoving ? -yawSpeed * 0.055 : 0;
    const basePitch = (prof.torsoPitch || 0) + (isSprinting ? 0.14 : isMoving ? 0.05 : 0);
    ud.leanRoll += (wantRoll - ud.leanRoll) * Math.min(1, dt * 8);
    ud.leanPitch += (basePitch - ud.leanPitch) * Math.min(1, dt * 8);

    ud.breathPhase += dt * (isSprinting ? 5.0 : 2.3);
    const breathY = Math.sin(ud.breathPhase) * 0.015;

    // 3. 碰撞踉跄护头本能反应（Euphoria 物理恢复）
    if (ud.stumbleTimer > 0) {
      ud.stumbleTimer -= dt;
      const f = Math.sin((ud.stumbleTimer / 0.85) * Math.PI);
      ud.upperBody.rotation.x = -0.35 * f;
      ud.upperBody.rotation.z = 0.18 * Math.sin(ud.stumbleTimer * 18) * f;
      ud.armL.rotation.x = -1.65 * f;
      ud.armL.rotation.z = -0.55 * f;
      ud.armR.rotation.x = -1.65 * f;
      ud.armR.rotation.z = 0.55 * f;
      return;
    }

    ud.upperBody.rotation.x = ud.leanPitch;
    ud.upperBody.rotation.z = ud.leanRoll;
    ud.upperBody.position.y = 0.58 + breathY;

    // 4. 群体突发事件反应（烟花：举手机拍 / 欢呼起哄 / 吓一跳 / 仰望吐槽）
    if (ud.crowdReactTimer > 0) {
      ud.crowdReactTimer -= dt;
      if (ud.crowdReactType === "film") {
        if (ud.propPhone) ud.propPhone.visible = true;
        ud.armR.rotation.x = -2.25;
        ud.armR.rotation.z = 0.12;
        ud.headGroup.rotation.x = -0.45;
        ud.headGroup.rotation.y = 0;
      } else if (ud.crowdReactType === "cheer") {
        ud.armL.rotation.x = -2.4 + Math.sin(ud.breathPhase * 3) * 0.25;
        ud.armR.rotation.x = -2.4 - Math.sin(ud.breathPhase * 3) * 0.25;
        ud.headGroup.rotation.x = -0.4;
      } else if (ud.crowdReactType === "flinch") {
        ud.armL.rotation.x = -1.8;
        ud.armR.rotation.x = -1.8;
        ud.upperBody.rotation.x = 0.24;
      } else {
        ud.headGroup.rotation.x = -0.38;
      }
      if (ud.crowdReactTimer <= 0) {
        ud.crowdReactType = null;
        if (ud.propPhone) ud.propPhone.visible = false;
      }
    } else {
      // 5. 当代微习惯：低头刷发光手机（阿哲 / 林小鹿 / 张姐）
      if (prof.phoneHabit && !isRiding) {
        ud.phoneTimer -= dt;
        if (ud.phoneTimer <= 0) {
          ud.isUsingPhone = !ud.isUsingPhone;
          ud.phoneTimer = ud.isUsingPhone ? (3.5 + Math.random() * 4) : (6 + Math.random() * 8);
        }
      }

      // 6. 差异化步态摆臂 + 雨天撑伞/抬手挡雨 + 刷手机姿态叠加
      const swingMult = prof.gait === "shuffle" ? 0.38 : prof.gait === "bouncy" ? 0.78 : prof.gait === "brisk" ? 0.72 : 0.6;
      const swing = (isMoving && !isRiding) ? Math.sin(walkPhase) * (isSprinting ? 0.9 : swingMult) : 0;

      ud.legL.rotation.x = swing;
      ud.legR.rotation.x = -swing;

      // 头部独立转头看玩家或低头看手机
      let wantHeadY = 0;
      let wantHeadX = 0;
      if (lookTargetYaw != null) {
        let rel = lookTargetYaw - yaw;
        while (rel > Math.PI) rel -= Math.PI * 2;
        while (rel < -Math.PI) rel += Math.PI * 2;
        wantHeadY = Math.max(-0.65, Math.min(0.65, rel));
      } else if (ud.isUsingPhone) {
        wantHeadX = 0.34;
      } else if (!isMoving) {
        wantHeadY = Math.sin(ud.breathPhase * 0.45) * 0.22;
      }
      ud.headGroup.rotation.y += (wantHeadY - ud.headGroup.rotation.y) * Math.min(1, dt * 7);
      ud.headGroup.rotation.x += (wantHeadX - ud.headGroup.rotation.x) * Math.min(1, dt * 7);

      const isRaining = weather === "rain" && !isRiding;
      if (ud.propUmbrella) ud.propUmbrella.visible = isRaining;
      if (ud.propPhone) ud.propPhone.visible = !isRaining && ud.isUsingPhone;

      if (prof.gait === "scholar" && !isRaining && !ud.isUsingPhone) {
        // 陈老师背手踱步
        ud.armL.rotation.x = 0.38;
        ud.armR.rotation.x = 0.38;
        ud.armL.rotation.z = 0.12;
        ud.armR.rotation.z = -0.12;
      } else {
        ud.armL.rotation.z = 0;
        ud.armR.rotation.z = 0;
        ud.armL.rotation.x = -swing * 0.75;
        if (isRaining && ud.propUmbrella) {
          ud.armR.rotation.x = -1.05;
        } else if (isRaining && !ud.propUmbrella) {
          // 没带伞：抬起右手挡头小跑！
          ud.armR.rotation.x = -2.35;
          ud.armR.rotation.z = -0.35;
        } else if (ud.isUsingPhone) {
          ud.armR.rotation.x = -0.95;
          ud.armR.rotation.z = -0.25;
        } else {
          ud.armR.rotation.x = swing * 0.75;
        }
      }
    }

    // 7. 头发（马尾辫）/ 布料下摆 / 挎包独立弹簧次级物理
    const targetPend = (isSprinting ? 0.55 : isMoving ? 0.28 : 0.04) + Math.sin(ud.breathPhase * 1.1) * 0.05;
    const springAcc = (targetPend - ud.pendAngle) * 28 - ud.pendVel * 5.2;
    ud.pendVel += springAcc * dt;
    ud.pendAngle += ud.pendVel * dt;
    if (ud.hairPendulum) {
      ud.hairPendulum.rotation.x = ud.pendAngle;
      ud.hairPendulum.rotation.z = -ud.leanRoll * 1.4;
    }
    if (ud.clothPendulum) {
      ud.clothPendulum.rotation.x = ud.pendAngle * 0.55;
    }
    if (ud.bagPendulum) {
      ud.bagPendulum.rotation.x = -ud.pendAngle * 0.75;
      ud.bagPendulum.rotation.z = ud.leanRoll * 1.2;
    }

    // 8. 生理环境微粒：冬日口吐白气 / 夏日或冲刺飘落像素汗珠
    if (spawnFx) {
      ud.weatherParticleCd -= dt;
      if (ud.weatherParticleCd <= 0) {
        if (seasonIndex === 3) {
          ud.weatherParticleCd = 2.4 + Math.random() * 2.8;
          spawnFx("breath", root.position.x, root.position.y + 1.48 * prof.height, root.position.z, yaw);
        } else if (isSprinting || (seasonIndex === 1 && isMoving)) {
          ud.weatherParticleCd = isSprinting ? 0.75 : 2.6 + Math.random() * 2.5;
          spawnFx("sweat", root.position.x, root.position.y + 1.62 * prof.height, root.position.z, yaw);
        } else {
          ud.weatherParticleCd = 1.5;
        }
      }
    }
  }

  // 突发事件（放烟花等）触发全镇附近 NPC 差异化群体微反应
  function reactCrowdToEvent(npcs, eventType, ex, ey, showBubbleFn) {
    const lines = {
      filmer:   ["快拍下来发朋友圈！", "这烟花绝了，先录个视频！", "咔嚓！今晚朋友圈稳了！"],
      cheer:    ["放得好！！再来一发！", "哇塞真漂亮！", "过年啦过年啦哈哈！"],
      calm:     ["哟，谁家放烟花，挺讲究。", "今晚夜色配烟花不错。", "嗯，挺热闹的。"],
      skittish: ["卧槽吓我一跳！！", "哎呀好响！差点把车震歪！", "喵！！吓猫一跳！"]
    };
    for (const npc of npcs) {
      const d = Math.hypot(npc.x - ex, npc.y - ey);
      if (d > 380) continue;
      const ud = npc.mesh && npc.mesh.userData;
      if (!ud) continue;
      npc.yaw = Math.atan2(ex - npc.x, ey - npc.y);
      if (ud.isCat) {
        if (showBubbleFn) showBubbleFn(npc, "喵！！（炸毛跳起）", 3.2);
        continue;
      }
      const p = (ud.profile && ud.profile.personality) || "cheer";
      ud.crowdReactTimer = 3.8;
      ud.crowdReactType = p === "filmer" ? "film" : p === "skittish" ? "flinch" : p === "cheer" ? "cheer" : "calm";
      setExpression(ud, p === "skittish" ? "surprised" : "happy", 3.8);
      const pool = lines[p] || lines.cheer;
      if (showBubbleFn) showBubbleFn(npc, pool[Math.floor(Math.random() * pool.length)], 3.8);
    }
  }

  window.LivingNpc3D = {
    getProfile,
    buildLivingCharacter3D,
    setExpression,
    triggerStumble,
    updateLivingCharacter,
    reactCrowdToEvent
  };
})();
