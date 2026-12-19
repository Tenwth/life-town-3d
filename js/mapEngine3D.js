/**
 * 人生小镇 3D 引擎 (TownMap3DEngine · 基于 Three.js)
 * 特性：
 * - ACESFilmic 电影色调映射 + PCFSoftShadowMap 2048 实时阴影（跟随玩家动态聚焦）
 * - 12 座差异化 3D 微缩建筑（含自家买房 3 阶 3D 外观变形、夜市发光红灯笼、卫生院红十字、证券所大屏）
 * - 顶点波动 3D 清溪河 + 河底游鱼 + 双座 3D 石拱桥 + 木头钓鱼栈道 + 斑马线柏油公路
 * - 穿梭全镇的 3D 出租车/公交车/私家车（夜晚自动亮车灯）
 * - 12 位可对话 3D 小人（含大橘 3D 猫模型、昼夜日程、头顶旋转 !/? 任务标与聊天气泡）
 * - 3D 实装座驾（步行 / 骑自行车 / 骑小电驴 / 开代步小轿车）+ 脚底 3D 扬尘 + 四季花瓣/萤火虫/秋叶/雨雪
 * - 右键拖拽 / Q R 键 360° 旋转视角、滚轮缩放、左键射线点选寻路与交互
 */
(function () {
  const WORLD_W = 2400;
  const WORLD_H = 1650;
  const S = 0.05; // 100px = 5 个 3D 单位（小镇 120 x 82.5）

  const RIVER_TOP = 815;
  const RIVER_BOT = 925;
  const BRIDGES = [
    { x1: 580, x2: 710 },
    { x1: 1650, x2: 1780 }
  ];

  const SEASONS = [
    { name: "春", grass: 0x7ec868, tree: 0x52a848, blossom: 0xffa8c5, water: 0x3eb0e0 },
    { name: "夏", grass: 0x62b84e, tree: 0x35913c, blossom: 0x58ba54, water: 0x269cd4 },
    { name: "秋", grass: 0xd4ad5b, tree: 0xe67a35, blossom: 0xf5b041, water: 0x4595b8 },
    { name: "冬", grass: 0xe0eceb, tree: 0x6b8e8c, blossom: 0xf5faf9, water: 0x66a3c4 }
  ];

  // 新海诚 / 吉卜力日漫四时段电影调色板
  const TIMES = [
    { name: "清晨", sky: 0xf7d8e4, fog: 0xfce6ee, fogD: 0.0016, sunCol: 0xffe8cc, sunInt: 1.38, hemiSky: 0xffeef4, hemiGnd: 0x67855c, hemiInt: 0.78, sunPos: [28, 26, 18], night: 0 },
    { name: "正午", sky: 0x6bc2ff, fog: 0xbce3ff, fogD: 0.0013, sunCol: 0xfffcf2, sunInt: 1.52, hemiSky: 0xdcf4ff, hemiGnd: 0x5d8850, hemiInt: 0.82, sunPos: [16, 46, 22], night: 0 },
    { name: "黄昏", sky: 0xf27d65, fog: 0xf59d7a, fogD: 0.0020, sunCol: 0xff9e4f, sunInt: 1.45, hemiSky: 0xffb8a0, hemiGnd: 0x5c4752, hemiInt: 0.70, sunPos: [-34, 15, 18], night: 0.45 },
    { name: "夜晚", sky: 0x162247, fog: 0x1c2b54, fogD: 0.0025, sunCol: 0x9ec0f5, sunInt: 0.58, hemiSky: 0x3a5896, hemiGnd: 0x1c2233, hemiInt: 0.56, sunPos: [-18, 28, -20], night: 1.0 }
  ];

  // 生成文字贴图 Sprite（用于招牌、名字、气泡、!/? 任务标、飘字）
  function makeTextSprite(text, opts = {}) {
    const {
      bg = "rgba(250, 246, 236, 0.94)",
      border = "#4d4234",
      color = "#221f1a",
      fontSize = 26,
      padX = 16,
      padY = 10,
      scale = 0.016,
      circle = false
    } = opts;

    const c = document.createElement("canvas");
    const ctx = c.getContext("2d");
    ctx.font = `700 ${fontSize}px "Microsoft YaHei", "PingFang SC", sans-serif`;

    if (circle) {
      c.width = 64;
      c.height = 64;
      ctx.fillStyle = bg;
      ctx.beginPath();
      ctx.arc(32, 32, 26, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = border;
      ctx.lineWidth = 4;
      ctx.stroke();
      ctx.fillStyle = color;
      ctx.font = `800 34px "Microsoft YaHei", sans-serif`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(text, 32, 34);
    } else {
      const tw = Math.ceil(ctx.measureText(text).width);
      c.width = Math.max(64, tw + padX * 2);
      c.height = fontSize + padY * 2;
      ctx.font = `700 ${fontSize}px "Microsoft YaHei", "PingFang SC", sans-serif`;
      if (bg) {
        ctx.fillStyle = bg;
        ctx.fillRect(2, 2, c.width - 4, c.height - 4);
      }
      if (border) {
        ctx.strokeStyle = border;
        ctx.lineWidth = 3;
        ctx.strokeRect(2, 2, c.width - 4, c.height - 4);
      }
      ctx.fillStyle = color;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(text, c.width / 2, c.height / 2 + 1);
    }

    const tex = new THREE.CanvasTexture(c);
    tex.minFilter = THREE.LinearFilter;
    const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false });
    const sp = new THREE.Sprite(mat);
    sp.scale.set(c.width * scale, c.height * scale, 1);
    sp.renderOrder = 20;
    sp.layers.set(1); // 置于高清文字层，像素风下中文依然绝对锐利清晰
    return sp;
  }

  // 构建可爱的 3D 低多边形人物 / 大橘猫模型（人类角色优先使用 LivingNpc3D 差异化活人物理引擎）
  function create3DCharacter(cfg) {
    if (!cfg.isCat && window.LivingNpc3D && window.LivingNpc3D.buildLivingCharacter3D) {
      return window.LivingNpc3D.buildLivingCharacter3D(cfg);
    }
    const root = new THREE.Group();
    const isCat = Boolean(cfg.isCat);

    if (isCat) {
      const bodyMat = new THREE.MeshLambertMaterial({ color: cfg.shirt || "#de8a38" });
      const bellyMat = new THREE.MeshLambertMaterial({ color: 0xfff2dc });
      const darkMat = new THREE.MeshLambertMaterial({ color: 0x221e1a });

      const body = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.42, 0.92), bodyMat);
      body.position.y = 0.34;
      body.castShadow = true;
      root.add(body);

      const belly = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.16, 0.72), bellyMat);
      belly.position.set(0, 0.18, 0);
      root.add(belly);

      const catHeadMats = window.TownPixelArt3D
        ? [
            bodyMat, bodyMat, bodyMat, bodyMat,
            new THREE.MeshLambertMaterial({ map: window.TownPixelArt3D.createPixelCharFace(cfg.shirt || "#de8a38", null, true) }),
            bodyMat
          ]
        : bodyMat;
      const head = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.48, 0.52), catHeadMats);
      head.position.set(0, 0.64, 0.42);
      head.castShadow = true;
      root.add(head);

      const earGeo = new THREE.ConeGeometry(0.11, 0.22, 4);
      const earL = new THREE.Mesh(earGeo, bodyMat);
      earL.position.set(-0.18, 0.96, 0.42);
      const earR = new THREE.Mesh(earGeo, bodyMat);
      earR.position.set(0.18, 0.96, 0.42);
      root.add(earL, earR);

      if (!window.TownPixelArt3D) {
        const eyeGeo = new THREE.BoxGeometry(0.08, 0.08, 0.05);
        const eyeL = new THREE.Mesh(eyeGeo, darkMat);
        eyeL.position.set(-0.13, 0.68, 0.68);
        const eyeR = new THREE.Mesh(eyeGeo, darkMat);
        eyeR.position.set(0.13, 0.68, 0.68);
        root.add(eyeL, eyeR);
      }

      const tail = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 0.65, 6), bodyMat);
      tail.position.set(0, 0.56, -0.52);
      tail.rotation.x = -0.6;
      root.add(tail);

      root.userData = { isCat: true, tail, animBody: root };
      return root;
    }

    const shirtMat = new THREE.MeshLambertMaterial({ color: cfg.shirt || "#bf3b2b" });
    const skinMat = new THREE.MeshLambertMaterial({ color: cfg.skin || "#f3cfb3" });
    const hairMat = new THREE.MeshLambertMaterial({ color: cfg.hair || "#2c241e" });
    const pantsMat = new THREE.MeshLambertMaterial({ color: 0x3b3d46 });
    const eyeMat = new THREE.MeshLambertMaterial({ color: 0x1c1816 });

    const walker = new THREE.Group();
    root.add(walker);

    // 腿部（以髋关节为轴方便摆动）
    const legGeo = new THREE.BoxGeometry(0.24, 0.58, 0.26);
    const legL = new THREE.Mesh(legGeo, pantsMat);
    legL.position.set(-0.16, 0.29, 0);
    legL.castShadow = true;
    const legR = new THREE.Mesh(legGeo, pantsMat);
    legR.position.set(0.16, 0.29, 0);
    legR.castShadow = true;
    walker.add(legL, legR);

    // 躯干
    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.72, 0.36), shirtMat);
    torso.position.y = 0.94;
    torso.castShadow = true;
    walker.add(torso);

    // 手臂
    const armGeo = new THREE.BoxGeometry(0.2, 0.58, 0.22);
    const armL = new THREE.Mesh(armGeo, shirtMat);
    armL.position.set(-0.42, 0.94, 0);
    armL.castShadow = true;
    const armR = new THREE.Mesh(armGeo, shirtMat);
    armR.position.set(0.42, 0.94, 0);
    armR.castShadow = true;
    walker.add(armL, armR);

    // 头部（正面贴 16x16 精致像素小脸：刘海 + 高光大眼 + 腮红 + 微笑）
    const headMats = window.TownPixelArt3D
      ? [
          skinMat, skinMat, skinMat, skinMat,
          new THREE.MeshLambertMaterial({ map: window.TownPixelArt3D.createPixelCharFace(cfg.skin, cfg.hair, false) }),
          skinMat
        ]
      : skinMat;
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.54, 0.54), headMats);
    head.position.y = 1.6;
    head.castShadow = true;
    walker.add(head);

    // 头发盖
    const hairTop = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.24, 0.6), hairMat);
    hairTop.position.set(0, 1.84, -0.02);
    hairTop.castShadow = true;
    const hairBack = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.36, 0.16), hairMat);
    hairBack.position.set(0, 1.62, -0.25);
    walker.add(hairTop, hairBack);

    if (!window.TownPixelArt3D) {
      const eyeGeo = new THREE.BoxGeometry(0.08, 0.1, 0.04);
      const eyeL = new THREE.Mesh(eyeGeo, eyeMat);
      eyeL.position.set(-0.13, 1.6, 0.27);
      const eyeR = new THREE.Mesh(eyeGeo, eyeMat);
      eyeR.position.set(0.13, 1.6, 0.27);
      walker.add(eyeL, eyeR);
    }

    // 小书包（小孩阶段显示）
    const backpack = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.46, 0.2), new THREE.MeshLambertMaterial({ color: 0xe3b23c }));
    backpack.position.set(0, 0.94, -0.26);
    backpack.visible = false;
    walker.add(backpack);

    // 仙气金环（修仙/开盒子后显示）
    const auraRing = new THREE.Mesh(
      new THREE.RingGeometry(0.55, 0.72, 24),
      new THREE.MeshBasicMaterial({ color: 0xf4c44e, side: THREE.DoubleSide, transparent: true, opacity: 0.78, depthWrite: false })
    );
    auraRing.rotation.x = -Math.PI / 2;
    auraRing.position.y = 0.06;
    auraRing.visible = false;
    root.add(auraRing);

    // 3D 自行车 / 小电驴 挂件
    const bikeGroup = new THREE.Group();
    const wheelGeo = new THREE.CylinderGeometry(0.28, 0.28, 0.12, 12);
    wheelGeo.rotateZ(Math.PI / 2);
    const wheelMat = new THREE.MeshLambertMaterial({ color: 0x222222 });
    const wF = new THREE.Mesh(wheelGeo, wheelMat);
    wF.position.set(0, 0.28, 0.56);
    const wB = new THREE.Mesh(wheelGeo, wheelMat);
    wB.position.set(0, 0.28, -0.52);
    const frameMat = new THREE.MeshLambertMaterial({ color: 0x3b82a6 });
    const frame = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.34, 1.1), frameMat);
    frame.position.set(0, 0.45, 0);
    frame.castShadow = true;
    const handle = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.08, 0.08), new THREE.MeshLambertMaterial({ color: 0x444444 }));
    handle.position.set(0, 0.95, 0.44);
    bikeGroup.add(wF, wB, frame, handle);
    bikeGroup.visible = false;
    root.add(bikeGroup);

    // 3D 代步小轿车模型
    const carGroup = new THREE.Group();
    const carBodyMat = new THREE.MeshLambertMaterial({ color: cfg.shirt || "#bf3b2b" });
    const carBase = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.56, 2.65), carBodyMat);
    carBase.position.y = 0.48;
    carBase.castShadow = true;
    const carTop = new THREE.Mesh(new THREE.BoxGeometry(1.24, 0.48, 1.38), new THREE.MeshLambertMaterial({ color: 0xd6ebf5 }));
    carTop.position.set(0, 0.96, -0.08);
    carTop.castShadow = true;
    const carRoof = new THREE.Mesh(new THREE.BoxGeometry(1.26, 0.1, 1.36), carBodyMat);
    carRoof.position.set(0, 1.22, -0.08);
    const hlMat = new THREE.MeshBasicMaterial({ color: 0xfff099 });
    const hlL = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.16, 0.08), hlMat);
    hlL.position.set(-0.46, 0.5, 1.33);
    const hlR = hlL.clone();
    hlR.position.x = 0.46;
    const cwOffsets = [[-0.72, 0.25, 0.78], [0.72, 0.25, 0.78], [-0.72, 0.25, -0.78], [0.72, 0.25, -0.78]];
    cwOffsets.forEach(([cx, cy, cz]) => {
      const cw = new THREE.Mesh(wheelGeo, wheelMat);
      cw.position.set(cx, cy, cz);
      carGroup.add(cw);
    });
    carGroup.add(carBase, carTop, carRoof, hlL, hlR);
    carGroup.visible = false;
    root.add(carGroup);

    root.userData = {
      isCat: false,
      walker, legL, legR, armL, armR, backpack, auraRing,
      hairMat, origHair: cfg.hair || "#2c241e",
      shirtMat, carBodyMat, frameMat,
      bikeGroup, carGroup
    };
    return root;
  }

  class TownMap3DEngine {
    constructor(canvas, callbacks) {
      this.canvas = canvas;
      this.cb = callbacks || {};

      this.keys = new Set();
      this.touchDir = null;
      this.running = false;
      this.paused = false;
      this.lastTs = 0;

      this.player = {
        x: 230,
        y: 355,
        speed: 175,
        facing: "down",
        yaw: 0,
        walkPhase: 0,
        shirt: "#bf3b2b",
        vehicle: "walk",
        targetX: null,
        targetY: null,
        pathQueue: [],
        pendingInteract: null,
        walkedSinceEncounter: 0,
        jumpY: 0,
        jumpVy: 0,
        squashY: 1,
        stepSoundCooldown: 0
      };

      this.camYaw = 0;         // 自由 360° 水平旋转角（弧度）
      this.camDist = 23;       // 摄像机距离（滚轮缩放）
      this.camPitch = 0.76;    // 俯仰角
      this.isRightDragging = false;
      this.dragStartX = 0;
      this.dragStartYaw = 0;

      this.buildings = window.TOWN_DATA.BUILDINGS;
      this.npcs = [];
      this.pickups = [];
      this.dustParticles = [];
      this.smokePuffs = [];
      this.clouds = [];
      this.birds = [];
      this.mountainMats = [];
      this.smokeTimer = 0;
      this.socialCheckTimer = 1.5;
      this.floaters = [];
      this.dustCooldown = 0;
      this.nearestTarget = null;
      this.seasonIndex = 0;
      this.timeIndex = 0;
      this.weather = "clear";
      this.timeTick = 0;
      this.lastDistrict = "";
      this.lastHouseStyle = "rent";

      // Three.js 核心初始化（关闭抗锯齿以获得极致硬朗像素边缘，preserveDrawingBuffer 支持导出明信片）
      this.renderer = new THREE.WebGLRenderer({ canvas, antialias: false, preserveDrawingBuffer: true, powerPreference: "high-performance" });
      this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      this.renderer.setSize(canvas.clientWidth || 960, canvas.clientHeight || 580, false);
      this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
      this.renderer.toneMappingExposure = 1.1;
      this.renderer.shadowMap.enabled = true;
      this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

      this.scene = new THREE.Scene();
      this.camera = new THREE.PerspectiveCamera(44, (canvas.clientWidth || 960) / (canvas.clientHeight || 580), 0.5, 290);
      this.raycaster = new THREE.Raycaster();
      this.mouseNDC = new THREE.Vector2();

      // 像素贴图库 + 双通道像素风渲染管线（世界像素描边+抖动 / 中文招牌原生高清）
      this.pxTex = window.TownPixelArt3D ? window.TownPixelArt3D.createPixelTextures() : null;
      this.pixelRenderer = window.TownPixelArt3D
        ? new window.TownPixelArt3D.PixelRenderer3D(this.renderer, this.scene, this.camera)
        : null;

      this.clickableMeshes = [];
      this.occludableBuildings = [];
      this.windowMats = [];
      this.lanternMats = [];
      this.lampBulbMats = [];
      this.treeCrownMats = [];
      this.buildingGroups = {};
      this.cameraMode = "overview"; // "overview" 俯视盆景 | "stroll" 近景街拍漫步
      this.lightningTimer = 10;
      this.lightningFlash = 0;

      // 3D 自由建造、自家菜园、萌宠伴游状态
      this.buildMode = false;
      this.selectedDecorId = "sakura";
      this.decorGroup = new THREE.Group();
      this.scene.add(this.decorGroup);
      this.decorMeshes = [];
      this.decorNightGlows = [];
      this.decorAnimated = [];
      this.buildGhost = null;
      this.gardenPlots = [];
      this.pet = { active: false, x: 195, y: 365, yaw: 0, phase: 0, mesh: null };
      this.fireworks = [];
      this.fireworkSparks = [];
      this._desiredCam = new THREE.Vector3();
      this._geoFireworkSpark = new THREE.BoxGeometry(0.24, 0.24, 0.24);
      this.camTrauma = 0;
      this.playerSquash = 0;
      this.wasInAir = false;
      this.interior = window.HomeInterior3D
        ? new window.HomeInterior3D(this.renderer, this.pxTex, (act) => this.cb.onInteriorAction && this.cb.onInteriorAction(act))
        : null;

      this.setupLights();
      this.livingEnv = window.LivingEnv3D ? new window.LivingEnv3D(this.scene, this.pxTex) : null;
      this.playerMovedThisFrame = false;
      this.buildWorld();
      this.initDioramaExtras();
      this.initHomeGarden();
      this.initBuildSystem();
      this.initNavGrid();
      this.initPathVisuals();
      this.initPlayerMesh();
      this.initPet();
      this.initNpcs();
      this.initTraffic();
      this.initParticles();
      this.initMiniMap();
      // 小地图点击自动寻路（借鉴开放世界可交互小地图）
      if (this.miniCanvas) {
        this.miniCanvas.style.cursor = "pointer";
        this.miniCanvas.title = "点击小地图任意位置自动寻路前往";
        this.miniCanvas.addEventListener("click", (ev) => {
          if (this.isInInterior()) return;
          const rect = this.miniCanvas.getBoundingClientRect();
          const rx = Math.max(0, Math.min(1, (ev.clientX - rect.left) / Math.max(1, rect.width)));
          const ry = Math.max(0, Math.min(1, (ev.clientY - rect.top) / Math.max(1, rect.height)));
          const wx = Math.max(40, Math.min(WORLD_W - 40, rx * WORLD_W));
          const wy = Math.max(50, Math.min(WORLD_H - 40, ry * WORLD_H));
          this.navigateTo(wx, wy, null);
          if (window.TownSound && window.TownSound.click) window.TownSound.click();
        });
      }
      // 日漫赛璐璐着色 + 新海诚/吉卜力场景元素（鸟居/电线杆/贩卖机/樱花/积雨云/丁达尔光束）
      if (window.AnimeUpgrade3D) {
        this.animeScenery = window.AnimeUpgrade3D.buildAnimeScenery(this.scene);
        const keepMats = new Set([
          this.groundMat, this.treeMainMat, this.treeAccentMat, this.waterMat,
          ...(this.windowMats || []), ...(this.lampBulbMats || []),
          ...(this.lanternMats || []), ...(this.mountainMats || []),
          ...((this.livingEnv && this.livingEnv.roadMats) || [])
        ]);
        window.AnimeUpgrade3D.applyAnimeToonScene(this.scene, keepMats);
      }
      this.bindInput();
      this.applyEnvironmentVisuals();
      if (window.AnimeUpgrade3D) window.AnimeUpgrade3D.updateNpcSchedules(this, this.timeIndex);
    }

    // ==================== 1. 自家院旁 3D 可视化像素菜园（Stardew 灵感） ====================
    initHomeGarden() {
      const EX = window.TownExtras3D;
      if (!EX) return;
      const coords = [
        [72, 245], [116, 245],
        [72, 286], [116, 286]
      ];
      const sign = makeTextSprite("自家菜园", { scale: 0.016, color: "#2b6e3c", border: "#4d8a55" });
      sign.position.set(94 * S, 1.9, 224 * S);
      this.scene.add(sign);

      this.gardenPlots = coords.map(([wx, wy], idx) => {
        const mesh = EX.createGardenPlotMesh(idx, S, this.pxTex);
        mesh.position.set(wx * S, 0, wy * S);
        this.scene.add(mesh);
        const plotObj = { index: idx, x: wx, y: wy, mesh, state: null };
        mesh.userData.hitBox.userData = { clickType: "garden", target: plotObj };
        this.clickableMeshes.push(mesh.userData.hitBox);
        return plotObj;
      });
    }

    syncGardenPlots(plotStates) {
      const EX = window.TownExtras3D;
      if (!EX || !this.gardenPlots.length) return;
      this.gardenPlots.forEach((p, idx) => {
        p.state = (plotStates && plotStates[idx]) || null;
        EX.rebuildGardenCropVisual(p.mesh, p.state);
      });
    }

    // ==================== 2. 3D 自由建造与装饰模式（CozyStreetBuilder 灵感） ====================
    initBuildSystem() {
      this.buildGhost = new THREE.Group();
      const ring = new THREE.Mesh(
        new THREE.BoxGeometry(1.9, 0.12, 1.9),
        new THREE.MeshBasicMaterial({ color: 0x3eb872, transparent: true, opacity: 0.48, depthWrite: false })
      );
      ring.position.y = 0.08;
      this.buildGhostBaseMat = ring.material;
      this.buildGhost.add(ring);
      this.buildGhost.visible = false;
      this.scene.add(this.buildGhost);
    }

    toggleBuildMode(forceState) {
      this.buildMode = typeof forceState === "boolean" ? forceState : !this.buildMode;
      if (this.buildGhost) this.buildGhost.visible = false;
      if (this.buildMode) this.clearAutoPath();
      return this.buildMode;
    }

    setBuildItem(decorId) {
      this.selectedDecorId = decorId || "sakura";
      if (this.buildGhostBaseMat) {
        this.buildGhostBaseMat.color.setHex(this.selectedDecorId === "demolish" ? 0xd93829 : 0x3eb872);
      }
    }

    syncPlacedDecors(list) {
      const EX = window.TownExtras3D;
      if (!EX) return;
      while (this.decorGroup.children.length > 0) {
        this.decorGroup.remove(this.decorGroup.children[0]);
      }
      this.decorMeshes = [];
      this.decorNightGlows = [];
      this.decorAnimated = [];
      const isNight = TIMES[this.timeIndex].night >= 0.45;
      (list || []).forEach((item) => {
        const mesh = EX.buildDecorMesh(item.type, this.pxTex, this.decorNightGlows, this.decorAnimated);
        mesh.position.set(item.x * S, 0, item.y * S);
        this.decorGroup.add(mesh);
        this.decorMeshes.push({ item, mesh });
      });
      this.decorNightGlows.forEach((g) => g.mat.emissive.setHex(isNight ? g.night : g.day));
    }

    // ==================== 3. 3D 体素萌宠小柴犬「阿柴」 ====================
    initPet() {
      const EX = window.TownExtras3D;
      if (!EX) return;
      const mesh = EX.createPetShiba3D(this.pxTex);
      mesh.visible = false;
      const tag = makeTextSprite("阿柴", { scale: 0.012, color: "#9c561a" });
      tag.position.set(0, 1.38, 0);
      mesh.add(tag);
      this.scene.add(mesh);
      this.pet.mesh = mesh;
    }

    setPetActive(active) {
      const want = Boolean(active);
      if (want && !this.pet.active) {
        this.pet.x = this.player.x - 36;
        this.pet.y = this.player.y + 18;
      }
      this.pet.active = want;
      if (this.pet.mesh) this.pet.mesh.visible = want;
    }

    updatePet(dt) {
      if (!this.pet.active || !this.pet.mesh) return;
      const targetX = this.player.x - Math.sin(this.player.yaw) * 42;
      const targetY = this.player.y - Math.cos(this.player.yaw) * 42;
      const dx = targetX - this.pet.x;
      const dy = targetY - this.pet.y;
      const dist = Math.hypot(dx, dy);
      const ud = this.pet.mesh.userData;

      if (dist > 340) {
        // 坐车太快时顺滑瞬移跟上主人
        this.pet.x = targetX;
        this.pet.y = targetY;
      } else if (dist > 14) {
        const spd = Math.min(this.player.speed * 1.15, Math.max(95, dist * 3.2));
        this.pet.x += (dx / dist) * spd * dt;
        this.pet.y += (dy / dist) * spd * dt;
        this.pet.yaw = Math.atan2(dx, dy);
        this.pet.phase += dt * 15;
        const sw = Math.sin(this.pet.phase) * 0.6;
        if (ud.legs) {
          ud.legs[0].rotation.x = sw; ud.legs[1].rotation.x = -sw;
          ud.legs[2].rotation.x = -sw; ud.legs[3].rotation.x = sw;
        }
      } else {
        if (ud.legs) ud.legs.forEach((l) => { l.rotation.x *= 0.8; });
      }
      if (ud.tail) ud.tail.rotation.z = Math.sin(this.timeTick * 9) * 0.36;
      const hop = this.player.jumpY > 0.05 ? this.player.jumpY * 0.75 : (dist > 16 ? Math.abs(Math.sin(this.pet.phase)) * 0.1 : 0);
      this.pet.mesh.position.set(this.pet.x * S, hop, this.pet.y * S);
      this.pet.mesh.rotation.y = this.pet.yaw;
    }

    // ==================== 4. 建筑遮挡自动透视（Vesper Street 灵感） ====================
    updateBuildingOcclusion() {
      if (!this.occludableBuildings || !this.occludableBuildings.length) return;
      const camPos = this.camera.position;
      const pTarget = new THREE.Vector3(this.player.x * S, 1.25, this.player.y * S);
      const dir = pTarget.clone().sub(camPos);
      const maxDist = dir.length();
      if (maxDist < 0.5) return;
      dir.normalize();

      this.raycaster.set(camPos, dir);
      this.raycaster.far = maxDist - 0.8;
      const hitMeshes = [];
      for (const rec of this.occludableBuildings) {
        rec.occluded = false;
        hitMeshes.push(rec.body, rec.roof);
      }
      const hits = this.raycaster.intersectObjects(hitMeshes, false);
      for (const h of hits) {
        const rec = h.object.userData && h.object.userData.occludeRec;
        if (rec) rec.occluded = true;
      }
      for (const rec of this.occludableBuildings) {
        const wantOp = rec.occluded ? 0.34 : 1.0;
        [rec.wallMat, rec.roofMat].forEach((m) => {
          if (Math.abs(m.opacity - wantOp) > 0.02) {
            m.transparent = wantOp < 0.99;
            m.opacity += (wantOp - m.opacity) * 0.25;
            if (Math.abs(m.opacity - 1) < 0.03 && wantOp === 1) {
              m.opacity = 1;
              m.transparent = false;
            }
            m.needsUpdate = true;
          }
        });
      }
      this.raycaster.far = Infinity;
    }

    toggleCameraMode() {
      this.cameraMode = this.cameraMode === "overview" ? "stroll" : "overview";
      return this.cameraMode;
    }

    // ==================== 5. 3D 室内小屋切换 / 表情互动 / 3D 像素烟花 ====================
    enterHomeInterior(houseTier, hasPet, achCount) {
      if (!this.interior) return false;
      this.clearAutoPath();
      this.toggleBuildMode(false);
      this.interior.enter(houseTier, this.timeIndex, hasPet, achCount);
      return true;
    }

    exitHomeInterior() {
      if (this.interior) this.interior.exit();
    }

    isInInterior() {
      return Boolean(this.interior && this.interior.active);
    }

    triggerEmote(type) {
      const map = {
        wave:   { text: "嗨！大家好~", color: "#2a628f", replies: ["嗨！今天气色不错！", "早啊，去哪儿溜达？", "哈哈，招手啦！"] },
        heart:  { text: "♥ 心情超棒！", color: "#bf3b2b", replies: ["被你感染开心啦！", "今天天气真配好心情！", "比心回去~"] },
        coffee: { text: "☕ 续命时刻！", color: "#7a4e2b", replies: ["打工人懂的都懂！", "给我也来一杯！", "慢点喝别呛着！"] }
      };
      const def = map[type] || map.wave;
      if (window.TownSound && window.TownSound.emote) window.TownSound.emote();
      if (window.LivingNpc3D && this.playerMesh) window.LivingNpc3D.setExpression(this.playerMesh.userData, "happy", 2.0);
      this.addFloater(def.text, def.color, this.player.x, this.player.y);
      this.triggerJump();

      let repliedCount = 0;
      for (const npc of this.npcs) {
        const d = Math.hypot(npc.x - this.player.x, npc.y - this.player.y);
        if (d < 150) {
          npc.yaw = Math.atan2(this.player.x - npc.x, this.player.y - npc.y);
          if (window.LivingNpc3D && !npc.cfg.isCat) window.LivingNpc3D.setExpression(npc.mesh.userData, "happy", 2.6);
          const reply = npc.cfg.isCat ? "喵呜~（竖起尾巴）" : def.replies[Math.floor(Math.random() * def.replies.length)];
          this.showNpcBubble(npc, reply, 3.4);
          repliedCount++;
          if (this.cb.onEmoteReply) this.cb.onEmoteReply(npc);
        }
      }
      return repliedCount;
    }

    spawnBodyFx(kind, x3d, y3d, z3d, yaw) {
      const fx = Math.sin(yaw);
      const fz = Math.cos(yaw);
      if (kind === "breath") {
        // 冬日口吐白气（柔和上升消散的像素小白气）
        const m = new THREE.Mesh(
          new THREE.BoxGeometry(0.16, 0.16, 0.16),
          new THREE.MeshBasicMaterial({ color: 0xf2f9ff, transparent: true, opacity: 0.55, depthWrite: false })
        );
        m.position.set(x3d + fx * 0.34, y3d, z3d + fz * 0.34);
        this.scene.add(m);
        this.dustParticles.push({ mesh: m, life: 0.55 });
      } else if (kind === "sweat") {
        // 夏日/冲刺像素汗珠
        const m = new THREE.Mesh(
          new THREE.BoxGeometry(0.11, 0.14, 0.11),
          new THREE.MeshBasicMaterial({ color: 0x99e6ff, transparent: true, opacity: 0.85, depthWrite: false })
        );
        m.position.set(x3d + (Math.random() - 0.5) * 0.32, y3d, z3d + (Math.random() - 0.5) * 0.32);
        this.scene.add(m);
        this.dustParticles.push({ mesh: m, life: 0.32 });
      }
    }

    launchFirework() {
      if (window.TownSound && window.TownSound.firework) window.TownSound.firework();
      const palette = [0xff595e, 0xffca3a, 0x8ac926, 0x1982c4, 0xf78fb3, 0xff9f1c];
      const col = palette[Math.floor(Math.random() * palette.length)];
      const rocket = new THREE.Mesh(
        new THREE.BoxGeometry(0.28, 0.45, 0.28),
        new THREE.MeshBasicMaterial({ color: col })
      );
      const sx = this.player.x * S + (Math.random() - 0.5) * 2.5;
      const sz = this.player.y * S + (Math.random() - 0.5) * 2.5;
      rocket.position.set(sx, 1.4, sz);
      this.scene.add(rocket);
      this.fireworks.push({ mesh: rocket, vy: 14.5, targetY: 11.5 + Math.random() * 3.5, col });

      // GTA 6 灵魂群体反应：附近镇民按性格分别「举发光手机拍摄 / 欢呼起哄 / 吓一跳 / 淡定吐槽」！
      if (window.LivingNpc3D && window.LivingNpc3D.reactCrowdToEvent) {
        window.LivingNpc3D.reactCrowdToEvent(this.npcs, "firework", this.player.x, this.player.y, (npc, txt, dur) => {
          this.showNpcBubble(npc, txt, dur);
        });
      }
      if (this.livingEnv && this.livingEnv.spawnFireworkResidue) {
        this.livingEnv.spawnFireworkResidue(this.player.x, this.player.y);
      }
    }

    addTrauma(amount) {
      this.camTrauma = Math.min(1, (this.camTrauma || 0) + amount);
    }

    updateFireworks(dt) {
      for (let i = this.fireworks.length - 1; i >= 0; i--) {
        const fw = this.fireworks[i];
        fw.mesh.position.y += fw.vy * dt;
        if (fw.mesh.position.y >= fw.targetY) {
          const pos = fw.mesh.position.clone();
          this.scene.remove(fw.mesh);
          if (fw.mesh.geometry) fw.mesh.geometry.dispose();
          if (fw.mesh.material) fw.mesh.material.dispose();
          this.fireworks.splice(i, 1);
          this.addTrauma(0.22);
          const palette = [fw.col, 0xfff3b0, 0xff8fab, 0x64dfdf];
          for (let k = 0; k < 24; k++) {
            const theta = Math.random() * Math.PI * 2;
            const phi = Math.random() * Math.PI;
            const spd = 4.2 + Math.random() * 4.5;
            const sp = new THREE.Mesh(
              this._geoFireworkSpark,
              new THREE.MeshBasicMaterial({ color: palette[k % palette.length], transparent: true, opacity: 1, depthWrite: false })
            );
            sp.position.copy(pos);
            this.scene.add(sp);
            this.fireworkSparks.push({
              mesh: sp,
              vx: Math.sin(phi) * Math.cos(theta) * spd,
              vy: Math.cos(phi) * spd + 1.5,
              vz: Math.sin(phi) * Math.sin(theta) * spd,
              life: 1.15 + Math.random() * 0.45
            });
          }
        }
      }
      for (let i = this.fireworkSparks.length - 1; i >= 0; i--) {
        const s = this.fireworkSparks[i];
        s.life -= dt;
        s.vy -= 7.2 * dt;
        s.mesh.position.x += s.vx * dt;
        s.mesh.position.y += s.vy * dt;
        s.mesh.position.z += s.vz * dt;
        s.mesh.material.opacity = Math.max(0, s.life);
        if (s.life <= 0) {
          this.scene.remove(s.mesh);
          if (s.mesh.material) s.mesh.material.dispose();
          this.fireworkSparks.splice(i, 1);
        }
      }
    }

    // ==================== 微缩盆景氛围细节（远山/白云/飞鸟/烟囱炊烟/河畔木船） ====================
    initDioramaExtras() {
      // 1. 低多边形远山群峦（严格环绕在小镇矩形边界外围 +28 单位以外，绝不穿模任何角落建筑！）
      const mtMat = new THREE.MeshLambertMaterial({ color: 0x799c72, flatShading: true });
      const snowMat = new THREE.MeshLambertMaterial({ color: 0xf4f7f8, flatShading: true });
      this.mountainMats.push(mtMat);
      this.mountainSnowCapMeshes = [];
      const W3 = WORLD_W * S;
      const H3 = WORLD_H * S;
      const mtPositions = [];
      // 北侧 & 南侧远山（距离地图边界外 26~38 单位）
      for (let x = -18; x <= W3 + 18; x += 22) {
        mtPositions.push([x + (Math.abs(x) % 7), -28 - (Math.abs(x) % 10)]);
        mtPositions.push([x + (Math.abs(x) % 5), H3 + 28 + (Math.abs(x) % 10)]);
      }
      // 西侧 & 东侧远山（距离地图边界外 28~38 单位）
      for (let z = 0; z <= H3; z += 22) {
        mtPositions.push([-30 - (z % 9), z]);
        mtPositions.push([W3 + 30 + (z % 9), z]);
      }
      mtPositions.forEach(([mx, mz], i) => {
        const h = 11 + (i % 5) * 3.8;
        const rad = 9.5 + (i % 4) * 2.4;
        const peak = new THREE.Group();
        const cone = new THREE.Mesh(new THREE.ConeGeometry(rad, h, 5), mtMat);
        cone.position.y = h / 2 - 0.5;
        peak.add(cone);

        const cap = new THREE.Mesh(new THREE.ConeGeometry(rad * 0.34, h * 0.34, 5), snowMat);
        cap.position.y = h * 0.82;
        cap.visible = false;
        peak.add(cap);
        this.mountainSnowCapMeshes.push(cap);

        peak.position.set(mx, 0, mz);
        peak.rotation.y = i * 0.7;
        this.scene.add(peak);
      });

      // 2. 低多边形蓬松白云（关闭 depthWrite，避免半透明云产生异常描边）
      const cloudMat = new THREE.MeshLambertMaterial({ color: 0xffffff, transparent: true, opacity: 0.85, depthWrite: false, flatShading: true });
      this.cloudMat = cloudMat;
      for (let i = 0; i < 10; i++) {
        const cg = new THREE.Group();
        const blobs = [
          [0, 0, 0, 2.2], [-1.9, -0.3, 0.2, 1.6], [1.9, -0.2, -0.1, 1.7], [0.4, 0.7, 0.3, 1.5]
        ];
        blobs.forEach(([bx, by, bz, br]) => {
          const m = new THREE.Mesh(new THREE.IcosahedronGeometry(br, 0), cloudMat);
          m.position.set(bx, by, bz);
          m.scale.set(1.2, 0.68, 0.9);
          cg.add(m);
        });
        cg.position.set((i * 14) % (WORLD_W * S + 30) - 15, 24 + (i % 3) * 3.5, 8 + ((i * 19) % 72));
        this.scene.add(cg);
        this.clouds.push({ group: cg, spd: 0.45 + (i % 4) * 0.18 });
      }

      // 3. 空中盘旋的低多边形小飞鸟
      const birdMat = new THREE.MeshLambertMaterial({ color: 0xfaf7f0, side: THREE.DoubleSide });
      const wingGeo = new THREE.PlaneGeometry(0.45, 0.2);
      for (let i = 0; i < 6; i++) {
        const bg = new THREE.Group();
        const wL = new THREE.Mesh(wingGeo, birdMat);
        wL.position.x = -0.22;
        wL.rotation.x = Math.PI / 2;
        const wR = new THREE.Mesh(wingGeo, birdMat);
        wR.position.x = 0.22;
        wR.rotation.x = Math.PI / 2;
        bg.add(wL, wR);
        this.scene.add(bg);
        this.birds.push({
          group: bg, wL, wR,
          cx: (450 + i * 310) * S,
          cz: (520 + (i % 2) * 420) * S,
          rx: 7 + (i % 3) * 3.5,
          rz: 5 + (i % 2) * 3,
          y: 11.5 + (i % 3) * 2.2,
          angle: i * 1.1,
          spd: 0.38 + (i % 3) * 0.1
        });
      }

      // 4. 停泊在清溪河畔的小木船（随水波轻轻摇晃）
      const boat = new THREE.Group();
      const hullMat = new THREE.MeshLambertMaterial({ color: 0x8f5b34 });
      const hull = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.38, 0.96), hullMat);
      hull.position.y = 0.2;
      hull.castShadow = true;
      const seat = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.1, 0.88), new THREE.MeshLambertMaterial({ color: 0xc28f5c }));
      seat.position.set(0, 0.4, 0);
      const bow = new THREE.Mesh(new THREE.ConeGeometry(0.5, 0.72, 4), hullMat);
      bow.rotation.z = -Math.PI / 2;
      bow.rotation.x = Math.PI / 4;
      bow.position.set(1.36, 0.24, 0);
      boat.add(hull, seat, bow);
      boat.position.set(1120 * S, 0.08, 868 * S);
      this.scene.add(boat);
      this.riverBoat = boat;

      // 5. 炊烟起点（自家屋顶、老周小卖部、阿梅大排档）
      this.chimneySpots = [
        [220 * S, 5.2, 225 * S],
        [455 * S, 4.8, 530 * S],
        [295 * S, 4.4, 1175 * S]
      ];
    }

    // ==================== 网格 A* 智能绕障寻路（自动绕房子、走石拱桥过河） ====================
    initNavGrid() {
      this.navCell = 30;
      this.navCols = Math.ceil(WORLD_W / this.navCell);
      this.navRows = Math.ceil(WORLD_H / this.navCell);
      this.navGrid = new Uint8Array(this.navCols * this.navRows);
      for (let r = 0; r < this.navRows; r++) {
        for (let c = 0; c < this.navCols; c++) {
          const wx = c * this.navCell + this.navCell * 0.5;
          const wy = r * this.navCell + this.navCell * 0.5;
          this.navGrid[r * this.navCols + c] = this.isBlocked(wx, wy) ? 1 : 0;
        }
      }
    }

    findNearestWalkableCell(c, r) {
      const cols = this.navCols;
      const rows = this.navRows;
      c = Math.max(0, Math.min(cols - 1, c));
      r = Math.max(0, Math.min(rows - 1, r));
      if (this.navGrid[r * cols + c] === 0) return [c, r];
      for (let rad = 1; rad <= 8; rad++) {
        for (let dr = -rad; dr <= rad; dr++) {
          for (let dc = -rad; dc <= rad; dc++) {
            const nc = c + dc;
            const nr = r + dr;
            if (nc >= 0 && nc < cols && nr >= 0 && nr < rows && this.navGrid[nr * cols + nc] === 0) {
              return [nc, nr];
            }
          }
        }
      }
      return [c, r];
    }

    findPath(sx, sy, tx, ty) {
      const cell = this.navCell;
      const cols = this.navCols;
      const rows = this.navRows;
      const [sc, sr] = this.findNearestWalkableCell(Math.floor(sx / cell), Math.floor(sy / cell));
      const [tc, tr] = this.findNearestWalkableCell(Math.floor(tx / cell), Math.floor(ty / cell));
      if (sc === tc && sr === tr) return [{ x: tx, y: ty }];

      const total = cols * rows;
      const gScore = new Float32Array(total);
      gScore.fill(1e9);
      const cameFrom = new Int32Array(total);
      cameFrom.fill(-1);
      const closed = new Uint8Array(total);
      const inOpen = new Uint8Array(total);

      const startIdx = sr * cols + sc;
      const goalIdx = tr * cols + tc;
      gScore[startIdx] = 0;

      // 小规模网格（4400 格）用紧凑数组优先队列，单次寻路 < 1.5ms
      const open = [startIdx];
      const fScore = new Float32Array(total);
      fScore[startIdx] = Math.hypot(tc - sc, tr - sr);
      inOpen[startIdx] = 1;

      const dirs = [
        [1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1],
        [1, 1, 1.414], [1, -1, 1.414], [-1, 1, 1.414], [-1, -1, 1.414]
      ];

      let found = false;
      let iter = 0;
      while (open.length > 0 && iter++ < 4200) {
        let bestPos = 0;
        let bestF = fScore[open[0]];
        for (let i = 1; i < open.length; i++) {
          const fi = fScore[open[i]];
          if (fi < bestF) { bestF = fi; bestPos = i; }
        }
        const curr = open[bestPos];
        open[bestPos] = open[open.length - 1];
        open.pop();
        inOpen[curr] = 0;

        if (curr === goalIdx) { found = true; break; }
        closed[curr] = 1;

        const cc = curr % cols;
        const cr = (curr - cc) / cols;

        for (let d = 0; d < dirs.length; d++) {
          const dc = dirs[d][0];
          const dr = dirs[d][1];
          const nc = cc + dc;
          const nr = cr + dr;
          if (nc < 0 || nc >= cols || nr < 0 || nr >= rows) continue;
          const nIdx = nr * cols + nc;
          if (closed[nIdx] || this.navGrid[nIdx]) continue;
          // 防止斜向穿墙角
          if (dc !== 0 && dr !== 0) {
            if (this.navGrid[cr * cols + nc] || this.navGrid[nr * cols + cc]) continue;
          }
          const tentG = gScore[curr] + dirs[d][2];
          if (tentG < gScore[nIdx]) {
            cameFrom[nIdx] = curr;
            gScore[nIdx] = tentG;
            fScore[nIdx] = tentG + Math.hypot(tc - nc, tr - nr);
            if (!inOpen[nIdx]) {
              open.push(nIdx);
              inOpen[nIdx] = 1;
            }
          }
        }
      }

      if (!found) return [{ x: tx, y: ty }];

      const raw = [];
      let cur = goalIdx;
      while (cur !== -1 && cur !== startIdx) {
        const c = cur % cols;
        const r = (cur - c) / cols;
        raw.push({ x: c * cell + cell * 0.5, y: r * cell + cell * 0.5 });
        cur = cameFrom[cur];
      }
      raw.reverse();
      if (raw.length > 0) {
        raw[raw.length - 1] = { x: tx, y: ty };
      } else {
        raw.push({ x: tx, y: ty });
      }
      return raw;
    }

    initPathVisuals() {
      this.pathVisualGroup = new THREE.Group();
      this.scene.add(this.pathVisualGroup);
      this.pathDotGeo = new THREE.BoxGeometry(0.22, 0.14, 0.22);
      this.pathDotMat = new THREE.MeshBasicMaterial({ color: 0xf4c44e, transparent: true, opacity: 0.88, depthWrite: false });

      this.beaconGroup = new THREE.Group();
      const ring = new THREE.Mesh(
        new THREE.RingGeometry(0.55, 0.78, 20),
        new THREE.MeshBasicMaterial({ color: 0xbf3b2b, side: THREE.DoubleSide, transparent: true, opacity: 0.8, depthWrite: false })
      );
      ring.rotation.x = -Math.PI / 2;
      ring.position.y = 0.14;
      const pin = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.32, 0),
        new THREE.MeshLambertMaterial({ color: 0xe3b23c, emissive: 0x5c420c })
      );
      pin.position.y = 1.65;
      this.beaconPin = pin;
      this.beaconGroup.add(ring, pin);
      this.beaconGroup.visible = false;
      this.scene.add(this.beaconGroup);
    }

    rebuildPathVisuals() {
      while (this.pathVisualGroup.children.length > 0) {
        this.pathVisualGroup.remove(this.pathVisualGroup.children[0]);
      }
      const q = this.player.pathQueue;
      if (!q || !q.length) {
        this.beaconGroup.visible = false;
        return;
      }
      const step = Math.max(1, Math.floor(q.length / 24));
      for (let i = 0; i < q.length; i += step) {
        const dot = new THREE.Mesh(this.pathDotGeo, this.pathDotMat);
        dot.position.set(q[i].x * S, 0.24, q[i].y * S);
        this.pathVisualGroup.add(dot);
      }
      const last = q[q.length - 1];
      this.beaconGroup.position.set(last.x * S, 0, last.y * S);
      this.beaconGroup.visible = true;
    }

    clearAutoPath() {
      this.player.pathQueue = [];
      this.player.targetX = null;
      this.player.targetY = null;
      this.player.pendingInteract = null;
      this.rebuildPathVisuals();
    }

    navigateTo(wx, wy, pendingInteract = null) {
      const clampedX = Math.max(30, Math.min(WORLD_W - 30, wx));
      const clampedY = Math.max(40, Math.min(WORLD_H - 30, wy));
      const path = this.findPath(this.player.x, this.player.y, clampedX, clampedY);
      this.player.pathQueue = path;
      this.player.targetX = path[0].x;
      this.player.targetY = path[0].y;
      this.player.pendingInteract = pendingInteract;
      this.showRipple(clampedX, clampedY);
      this.rebuildPathVisuals();
      return path.length;
    }

    triggerJump() {
      if (this.player.vehicle === "car" || this.player.jumpY > 0.02) return;
      this.player.jumpVy = 7.2;
      this.player.squashY = 1.24;
      if (window.TownSound && window.TownSound.jump) window.TownSound.jump();
    }

    capturePostcardDataUrl(meta = {}) {
      if (this.pixelRenderer) this.pixelRenderer.render();
      else this.renderer.render(this.scene, this.camera);
      const src = this.canvas;
      const pad = 28;
      const footerH = 82;
      const w = Math.max(640, src.width || 960);
      const h = Math.max(400, src.height || 580);
      const c = document.createElement("canvas");
      c.width = w + pad * 2;
      c.height = h + pad * 2 + footerH;
      const ctx = c.getContext("2d");

      ctx.fillStyle = "#faf6ec";
      ctx.fillRect(0, 0, c.width, c.height);
      ctx.strokeStyle = "#c9bfa9";
      ctx.lineWidth = 3;
      ctx.strokeRect(10, 10, c.width - 20, c.height - 20);
      ctx.drawImage(src, pad, pad, w, h);

      const fy = pad + h + 36;
      ctx.fillStyle = "#bf3b2b";
      ctx.fillRect(pad, fy - 24, 34, 34);
      ctx.fillStyle = "#fff8ee";
      ctx.font = '700 20px "Songti SC", "SimSun", serif';
      ctx.textAlign = "center";
      ctx.fillText("镇", pad + 17, fy - 1);

      ctx.textAlign = "left";
      ctx.fillStyle = "#221f1a";
      ctx.font = '700 22px "Songti SC", "SimSun", serif';
      ctx.fillText(`人生小镇 3D · ${meta.district || this.getDistrict(this.player.x, this.player.y)}`, pad + 46, fy - 2);
      ctx.fillStyle = "#686153";
      ctx.font = '500 15px "Microsoft YaHei", sans-serif';
      const info = this.getEnvironmentInfo();
      ctx.fillText(`${meta.name || "镇民"} · ${meta.age || 18}岁 · ${info.season} · ${info.time} · ${info.weather}`, pad + 46, fy + 24);

      ctx.textAlign = "right";
      ctx.fillStyle = "#8a7f6d";
      ctx.font = '500 14px "Microsoft YaHei", sans-serif';
      ctx.fillText("LIFE TOWN 3D POSTCARD", c.width - pad, fy + 16);

      return c.toDataURL("image/png");
    }

    setupLights() {
      this.hemiLight = new THREE.HemisphereLight(0xfff0dc, 0x5d6e53, 0.75);
      this.scene.add(this.hemiLight);

      this.sunLight = new THREE.DirectionalLight(0xfff4dc, 1.45);
      this.sunLight.castShadow = true;
      this.sunLight.shadow.mapSize.width = 2048;
      this.sunLight.shadow.mapSize.height = 2048;
      this.sunLight.shadow.camera.near = 2;
      this.sunLight.shadow.camera.far = 140;
      const d = 34;
      this.sunLight.shadow.camera.left = -d;
      this.sunLight.shadow.camera.right = d;
      this.sunLight.shadow.camera.top = d;
      this.sunLight.shadow.camera.bottom = -d;
      this.sunLight.shadow.bias = -0.0005;
      this.scene.add(this.sunLight);
      this.scene.add(this.sunLight.target);

      // 夜间玩家身边的柔和暖光 & 南门夜市暖灯光源
      this.playerLight = new THREE.PointLight(0xffd28a, 0, 18, 1.6);
      this.scene.add(this.playerLight);

      this.marketLight = new THREE.PointLight(0xff7e47, 0, 26, 1.4);
      this.marketLight.position.set(295 * S, 4.2, 1180 * S);
      this.scene.add(this.marketLight);
    }

    buildWorld() {
      const px = this.pxTex;
      // 1. 地面像素草坪（16x16 像素草簇与小花 + 随四季自动染色）
      this.groundMat = new THREE.MeshLambertMaterial({ color: SEASONS[0].grass, map: px ? px.grass : null });
      const ground = new THREE.Mesh(new THREE.PlaneGeometry(WORLD_W * S + 80, WORLD_H * S + 80), this.groundMat);
      ground.rotation.x = -Math.PI / 2;
      ground.position.set((WORLD_W * S) / 2, 0, (WORLD_H * S) / 2);
      ground.receiveShadow = true;
      ground.userData = { clickType: "ground" };
      this.scene.add(ground);
      this.groundMesh = ground;

      // 2. 柏油主干道 + 人行道 + 黄虚线 + 斑马线
      this.addRoad3D(0, 314, WORLD_W, 84, true);
      this.addRoad3D(0, 1280, WORLD_W, 84, true);
      this.addRoad3D(605, 100, 80, 1460, false);
      this.addRoad3D(1675, 100, 80, 1460, false);

      // 像素青石板社区支路
      const pathMat = new THREE.MeshLambertMaterial({ color: 0xe8decb, map: px ? px.path : null });
      const paths = [
        [195, 255, 70, 370], [1000, 260, 75, 480], [1000, 1020, 75, 270],
        [1990, 270, 72, 360], [255, 1220, 75, 70], [1460, 1220, 75, 70], [1990, 1220, 75, 70]
      ];
      paths.forEach(([x, y, w, h]) => {
        const m = new THREE.Mesh(new THREE.BoxGeometry(w * S, 0.08, h * S), pathMat);
        m.position.set((x + w / 2) * S, 0.04, (y + h / 2) * S);
        m.receiveShadow = true;
        this.scene.add(m);
      });

      // 斑马线
      const zebraMat = new THREE.MeshBasicMaterial({ color: 0xf7f2e8 });
      const crossings = [
        [585, 326, 14, 60], [691, 326, 14, 60], [1655, 326, 14, 60], [1761, 326, 14, 60],
        [585, 1292, 14, 60], [691, 1292, 14, 60], [1655, 1292, 14, 60], [1761, 1292, 14, 60]
      ];
      crossings.forEach(([cx, cy, cw, ch]) => {
        for (let sy = cy; sy < cy + ch; sy += 11) {
          const z = new THREE.Mesh(new THREE.PlaneGeometry(cw * S, 5 * S), zebraMat);
          z.rotation.x = -Math.PI / 2;
          z.position.set((cx + cw / 2) * S, 0.14, (sy + 2.5) * S);
          this.scene.add(z);
        }
      });

      // 3. 3D 清溪河（河床 + 石堤 + 顶点波动水面 + 河底游鱼 + 双座 3D 石拱桥）
      const riverLen = WORLD_W * S + 40;
      const riverW = (RIVER_BOT - RIVER_TOP) * S;
      const riverZ = ((RIVER_TOP + RIVER_BOT) / 2) * S;

      const bankMat = new THREE.MeshLambertMaterial({ color: 0xc2b69e });
      const bankN = new THREE.Mesh(new THREE.BoxGeometry(riverLen, 0.35, 0.8), bankMat);
      bankN.position.set((WORLD_W * S) / 2, 0.16, RIVER_TOP * S - 0.3);
      bankN.receiveShadow = true;
      const bankS = bankN.clone();
      bankS.position.z = RIVER_BOT * S + 0.3;
      this.scene.add(bankN, bankS);

      const bed = new THREE.Mesh(new THREE.PlaneGeometry(riverLen, riverW), new THREE.MeshLambertMaterial({ color: 0x2a5466 }));
      bed.rotation.x = -Math.PI / 2;
      bed.position.set((WORLD_W * S) / 2, 0.02, riverZ);
      this.scene.add(bed);

      this.waterGeo = new THREE.PlaneGeometry(riverLen, riverW, 64, 6);
      this.waterGeo.rotateX(-Math.PI / 2);
      this.waterMat = new THREE.MeshPhongMaterial({
        color: SEASONS[0].water,
        map: px ? px.water : null,
        shininess: 65,
        transparent: true,
        opacity: 0.9,
        depthWrite: false,
        flatShading: true
      });
      this.waterMesh = new THREE.Mesh(this.waterGeo, this.waterMat);
      this.waterMesh.position.set((WORLD_W * S) / 2, 0.15, riverZ);
      this.waterMesh.receiveShadow = true;
      this.scene.add(this.waterMesh);

      // 河中 3D 游鱼
      this.riverFish = [];
      const fishMat = new THREE.MeshLambertMaterial({ color: 0xd9753b });
      [[960, 860, 1], [1120, 888, -1], [780, 850, 1], [1460, 875, -1], [1050, 845, 1]].forEach(([fx, fy, dir]) => {
        const fg = new THREE.Group();
        const fb = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.52, 5), fishMat);
        fb.rotation.z = -Math.PI / 2;
        fg.add(fb);
        fg.position.set(fx * S, 0.09, fy * S);
        this.scene.add(fg);
        this.riverFish.push({ mesh: fg, x: fx, y: fy, dir, spd: 20 + Math.random() * 10 });
      });

      // 两座 3D 像素石拱桥
      const bridgeStoneMat = new THREE.MeshLambertMaterial({ color: 0xe3d8c3, map: px ? px.path : null });
      const pillarMat = new THREE.MeshLambertMaterial({ color: 0x9c907b });
      BRIDGES.forEach((br) => {
        const bw = (br.x2 - br.x1) * S;
        const bcx = ((br.x1 + br.x2) / 2) * S;
        const deck = new THREE.Mesh(new THREE.BoxGeometry(bw, 0.42, riverW + 1.6), bridgeStoneMat);
        deck.position.set(bcx, 0.24, riverZ);
        deck.castShadow = true;
        deck.receiveShadow = true;
        this.scene.add(deck);

        // 左右石护栏 + 桥柱
        [-bw / 2 + 0.25, bw / 2 - 0.25].forEach((ox) => {
          const rail = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.65, riverW + 1.5), pillarMat);
          rail.position.set(bcx + ox, 0.62, riverZ);
          rail.castShadow = true;
          this.scene.add(rail);
          for (let pz = -riverW / 2; pz <= riverW / 2 + 0.1; pz += riverW / 2) {
            const post = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.92, 0.46), pillarMat);
            post.position.set(bcx + ox, 0.72, riverZ + pz);
            post.castShadow = true;
            this.scene.add(post);
          }
        });
      });

      // 4. 12 座 3D 微缩建筑
      this.buildings.forEach((b) => this.createBuilding3D(b));

      // 5. 低多边形 3D 树木
      this.treeMeshes = [];
      const treePts = [
        [75, 95], [365, 110], [640, 110], [820, 120], [1250, 110], [1740, 110], [2260, 130],
        [75, 430], [430, 500], [820, 480], [1310, 500], [1560, 520], [2260, 500],
        [160, 745], [460, 745], [820, 745], [1340, 745], [1900, 745], [2200, 745],
        [140, 995], [460, 995], [820, 995], [1300, 995], [1860, 995], [2220, 995],
        [95, 1460], [540, 1480], [1040, 1460], [1580, 1480], [2180, 1460],
        [2320, 320], [2320, 720], [2320, 1180], [60, 1180]
      ];
      const trunkMat = new THREE.MeshLambertMaterial({ color: 0x6e4e35, map: px ? px.wood : null });
      this.treeMainMat = new THREE.MeshLambertMaterial({ color: SEASONS[0].tree, map: px ? px.foliage : null, flatShading: true });
      this.treeAccentMat = new THREE.MeshLambertMaterial({ color: SEASONS[0].blossom, map: px ? px.foliage : null, flatShading: true });
      treePts.forEach(([tx, ty], i) => {
        const tg = new THREE.Group();
        const scale = 0.85 + (i % 3) * 0.2;
        const trunk = new THREE.Mesh(new THREE.BoxGeometry(0.42, 1.55, 0.42), trunkMat);
        trunk.position.y = 0.78;
        trunk.castShadow = true;
        const mat = i % 5 === 0 ? this.treeAccentMat : this.treeMainMat;
        // 经典 MagicaVoxel / Minecraft 阶梯体素像素树冠（告别怪异多面体球！）
        const tier1 = new THREE.Mesh(new THREE.BoxGeometry(1.85, 0.85, 1.85), mat);
        tier1.position.set(0, 1.75, 0);
        tier1.castShadow = true;
        tier1.receiveShadow = true;
        const tier2 = new THREE.Mesh(new THREE.BoxGeometry(1.38, 0.78, 1.38), mat);
        tier2.position.set(0.08, 2.45, 0.05);
        tier2.castShadow = true;
        const tier3 = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.56, 0.84), mat);
        tier3.position.set(0, 3.0, 0);
        tier3.castShadow = true;
        tg.add(trunk, tier1, tier2, tier3);
        tg.scale.setScalar(scale);
        tg.position.set(tx * S, 0, ty * S);
        this.scene.add(tg);
        this.treeMeshes.push({ group: tg, phase: i * 0.7 });
      });

      // 6. 3D 路灯与河畔木长椅
      const poleMat = new THREE.MeshLambertMaterial({ color: 0x3f3c37 });
      for (let x = 220; x <= 2180; x += 320) {
        this.addLamp3D(x, 306, poleMat);
        this.addLamp3D(x, 1272, poleMat);
      }
      this.addLamp3D(645, 805, poleMat);
      this.addLamp3D(1715, 805, poleMat);

      const benchMat = new THREE.MeshLambertMaterial({ color: 0x8a5f3b });
      [[420, 782], [840, 782], [1320, 782], [1880, 782], [830, 956], [1360, 956]].forEach(([bx, by]) => {
        const seat = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.22, 0.55), benchMat);
        seat.position.set(bx * S, 0.38, by * S);
        seat.castShadow = true;
        const back = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.35, 0.12), benchMat);
        back.position.set(bx * S, 0.62, by * S - 0.24);
        back.castShadow = true;
        this.scene.add(seat, back);
      });

      // 点击目的地 3D 光环
      this.rippleMesh = new THREE.Mesh(
        new THREE.RingGeometry(0.3, 0.5, 24),
        new THREE.MeshBasicMaterial({ color: 0xbf3b2b, side: THREE.DoubleSide, transparent: true, opacity: 0, depthWrite: false })
      );
      this.rippleMesh.rotation.x = -Math.PI / 2;
      this.rippleMesh.position.y = 0.16;
      this.scene.add(this.rippleMesh);
      this.rippleLife = 0;
    }

    addRoad3D(x, y, w, h, horizontal) {
      const px = this.pxTex;
      const curbMat = new THREE.MeshLambertMaterial({ color: 0xd4cab5, map: px ? px.path : null });
      const aspMat = new THREE.MeshPhongMaterial({ color: 0xc2c5cc, specular: 0x99b8cc, shininess: 10, map: px ? px.road : null });
      if (this.livingEnv) this.livingEnv.registerRoadMaterial(aspMat);
      const dashMat = new THREE.MeshBasicMaterial({ color: 0xebd996 });

      const curb = new THREE.Mesh(new THREE.BoxGeometry(w * S, 0.1, h * S), curbMat);
      curb.position.set((x + w / 2) * S, 0.05, (y + h / 2) * S);
      curb.receiveShadow = true;
      this.scene.add(curb);

      const aw = horizontal ? w * S : (w - 16) * S;
      const ah = horizontal ? (h - 16) * S : h * S;
      const asp = new THREE.Mesh(new THREE.BoxGeometry(aw, 0.12, ah), aspMat);
      asp.position.set((x + w / 2) * S, 0.065, (y + h / 2) * S);
      asp.receiveShadow = true;
      this.scene.add(asp);

      const step = 42;
      if (horizontal) {
        for (let rx = x + 20; rx < x + w - 20; rx += step) {
          const d = new THREE.Mesh(new THREE.PlaneGeometry(18 * S, 3 * S), dashMat);
          d.rotation.x = -Math.PI / 2;
          d.position.set(rx * S, 0.135, (y + h / 2) * S);
          this.scene.add(d);
        }
      } else {
        for (let ry = y + 20; ry < y + h - 20; ry += step) {
          if (ry > RIVER_TOP - 15 && ry < RIVER_BOT + 15) continue;
          const d = new THREE.Mesh(new THREE.PlaneGeometry(3 * S, 18 * S), dashMat);
          d.rotation.x = -Math.PI / 2;
          d.position.set((x + w / 2) * S, 0.135, ry * S);
          this.scene.add(d);
        }
      }
    }

    addLamp3D(wx, wy, poleMat) {
      const g = new THREE.Group();
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.11, 2.8, 6), poleMat);
      pole.position.y = 1.4;
      pole.castShadow = true;
      const bulbMat = new THREE.MeshLambertMaterial({ color: 0xddd6c2, emissive: 0x000000 });
      this.lampBulbMats.push(bulbMat);
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.24, 8, 8), bulbMat);
      bulb.position.y = 2.9;
      g.add(pole, bulb);
      g.position.set(wx * S, 0, wy * S);
      this.scene.add(g);
    }

    createBuilding3D(b) {
      const group = new THREE.Group();
      const bw = b.w * S;
      const bd = b.h * S;
      const cx = (b.x + b.w / 2) * S;
      const cz = (b.y + b.h / 2) * S;

      if (b.isDock) {
        // 3D 清溪像素钓鱼栈道
        const woodMat = new THREE.MeshLambertMaterial({ color: 0xb5885c, map: this.pxTex ? this.pxTex.wood : null });
        const deck = new THREE.Mesh(new THREE.BoxGeometry(bw, 0.32, bd), woodMat);
        deck.position.set(cx, 0.2, cz);
        deck.castShadow = true;
        deck.receiveShadow = true;
        deck.userData = { clickType: "building", target: b };
        const pier = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.28, 3.0), woodMat);
        pier.position.set(b.doorX * S, 0.22, (b.y + b.h + 24) * S);
        pier.castShadow = true;
        pier.userData = { clickType: "building", target: b };
        group.add(deck, pier);

        const label = makeTextSprite(b.name, { scale: 0.022 });
        label.position.set(cx, 2.4, cz);
        group.add(label);

        this.scene.add(group);
        this.clickableMeshes.push(deck, pier);
        this.buildingGroups[b.id] = group;
        return;
      }

      // 判断楼层高度（写字楼/证券所/房产中介更高更气派）
      const isTall = b.id === "office" || b.id === "bank";
      const wallH = isTall ? 5.6 : 3.6;

      // 石台阶地基
      const plinth = new THREE.Mesh(
        new THREE.BoxGeometry(bw + 0.5, 0.3, bd + 0.5),
        new THREE.MeshLambertMaterial({ color: 0xaba18f })
      );
      plinth.position.set(cx, 0.15, cz);
      plinth.receiveShadow = true;
      group.add(plinth);

      // 主墙体（像素砖纹叠加各自暖色调）
      const wallMat = new THREE.MeshLambertMaterial({ color: b.wall || "#f0e8da", map: this.pxTex ? this.pxTex.wall : null });
      const body = new THREE.Mesh(new THREE.BoxGeometry(bw, wallH, bd), wallMat);
      body.position.set(cx, 0.3 + wallH / 2, cz);
      body.castShadow = true;
      body.receiveShadow = true;
      body.userData = { clickType: "building", target: b };
      group.add(body);
      this.clickableMeshes.push(body);

      // 屋顶（商业楼平顶女儿墙，民居/书院/夜市像素瓦片四坡顶）
      const roofMat = new THREE.MeshLambertMaterial({ color: b.roof || "#b84a39", map: this.pxTex ? this.pxTex.roof : null, flatShading: true });
      let roofMesh;
      if (isTall) {
        roofMesh = new THREE.Mesh(new THREE.BoxGeometry(bw + 0.4, 0.55, bd + 0.4), roofMat);
        roofMesh.position.set(cx, 0.3 + wallH + 0.25, cz);
      } else {
        const rRad = Math.max(bw, bd) * 0.72;
        roofMesh = new THREE.Mesh(new THREE.ConeGeometry(rRad, 2.3, 4), roofMat);
        roofMesh.rotation.y = Math.PI / 4;
        roofMesh.scale.set(bw / Math.max(bw, bd), 1, bd / Math.max(bw, bd));
        roofMesh.position.set(cx, 0.3 + wallH + 1.12, cz);
      }
      roofMesh.castShadow = true;
      roofMesh.userData = { clickType: "building", target: b };
      group.add(roofMesh);
      this.clickableMeshes.push(roofMesh);

      const occludeRec = { body, roof: roofMesh, wallMat, roofMat, occluded: false };
      body.userData.occludeRec = occludeRec;
      roofMesh.userData.occludeRec = occludeRec;
      this.occludableBuildings.push(occludeRec);

      // 大门 + 门口互动踏垫
      const door = new THREE.Mesh(new THREE.BoxGeometry(1.5, 2.1, 0.2), new THREE.MeshLambertMaterial({ color: 0x6b452a }));
      door.position.set(b.doorX * S, 1.35, (b.y + b.h) * S + 0.05);
      const matPad = new THREE.Mesh(
        new THREE.PlaneGeometry(2.1, 1.1),
        new THREE.MeshBasicMaterial({ color: 0xbf3b2b, transparent: true, opacity: 0.35, depthWrite: false })
      );
      matPad.rotation.x = -Math.PI / 2;
      matPad.position.set(b.doorX * S, 0.14, (b.y + b.h) * S + 0.65);
      group.add(door, matPad);

      // 发亮像素玻璃窗（带像素十字窗框，夜晚自动暖黄自发光！）
      const winMat = new THREE.MeshLambertMaterial({ color: 0xe6f2f8, map: this.pxTex ? this.pxTex.winPane : null, emissive: 0x000000 });
      this.windowMats.push(winMat);
      const rows = isTall ? [2.1, 4.1] : [2.0];
      rows.forEach((wy) => {
        [-bw * 0.3, bw * 0.3].forEach((wx) => {
          const wMesh = new THREE.Mesh(new THREE.BoxGeometry(1.45, 1.15, 0.14), winMat);
          wMesh.position.set(cx + wx, wy, (b.y + b.h) * S + 0.05);
          group.add(wMesh);
        });
      });

      // 特色建筑细节
      if (b.id === "hospital") {
        const redMat = new THREE.MeshBasicMaterial({ color: 0xd93829 });
        const vBar = new THREE.Mesh(new THREE.BoxGeometry(0.32, 1.1, 0.16), redMat);
        vBar.position.set(cx, 3.2, (b.y + b.h) * S + 0.14);
        const hBar = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.32, 0.16), redMat);
        hBar.position.set(cx, 3.2, (b.y + b.h) * S + 0.14);
        group.add(vBar, hBar);
      } else if (b.id === "market") {
        // 南门大排档一串 3D 发光红灯笼
        const lMat = new THREE.MeshLambertMaterial({ color: 0xd93829, emissive: 0x521208 });
        this.lanternMats.push(lMat);
        for (let lx = -bw * 0.42; lx <= bw * 0.42; lx += bw * 0.21) {
          const lan = new THREE.Mesh(new THREE.SphereGeometry(0.3, 8, 8), lMat);
          lan.position.set(cx + lx, 3.2, (b.y + b.h) * S + 0.45);
          group.add(lan);
        }
      } else if (b.id === "bank") {
        // 证券所红色电子行情横条
        const ticker = new THREE.Mesh(new THREE.BoxGeometry(bw * 0.85, 0.55, 0.18), new THREE.MeshBasicMaterial({ color: 0xb82e24 }));
        ticker.position.set(cx, 5.2, (b.y + b.h) * S + 0.12);
        group.add(ticker);
      }

      // 悬浮中文招牌
      const sign = makeTextSprite(b.name, { scale: 0.022 });
      sign.position.set(cx, wallH + (isTall ? 2.1 : 3.2), cz);
      group.add(sign);

      // 如果是自家住处，保存材质与结构引用以便买房时 3D 升级外观！
      if (b.id === "home") {
        this.homeUpgradeRefs = { body, roofMesh, wallMat, roofMat, sign, group, cx, cz, bw, bd };
      }

      this.scene.add(group);
      this.buildingGroups[b.id] = group;
    }

    syncHomeVisual(houseStyle) {
      if (!this.homeUpgradeRefs || houseStyle === this.lastHouseStyle) return;
      this.lastHouseStyle = houseStyle;
      const r = this.homeUpgradeRefs;
      if (houseStyle === "apt") {
        r.roofMat.color.setHex(0x2f6b56);
        r.wallMat.color.setHex(0xfaf5eb);
        r.body.scale.y = 1.45;
        r.body.position.y = 0.3 + (3.6 * 1.45) / 2;
        r.roofMesh.position.y = 0.3 + 3.6 * 1.45 + 1.12;
        r.sign.position.y = 3.6 * 1.45 + 3.2;
      } else if (houseStyle === "villa") {
        r.roofMat.color.setHex(0xb88124);
        r.wallMat.color.setHex(0xfffaf0);
        r.body.scale.set(1.15, 1.7, 1.15);
        r.body.position.y = 0.3 + (3.6 * 1.7) / 2;
        r.roofMesh.scale.set(1.2, 1.1, 1.1);
        r.roofMesh.position.y = 0.3 + 3.6 * 1.7 + 1.25;
        r.sign.position.y = 3.6 * 1.7 + 3.5;
      } else {
        r.roofMat.color.setHex(0xb84a39);
        r.wallMat.color.setHex(0xf2e7d3);
        r.body.scale.set(1, 1, 1);
        r.body.position.y = 0.3 + 3.6 / 2;
        r.roofMesh.position.y = 0.3 + 3.6 + 1.12;
        r.sign.position.y = 3.6 + 3.2;
      }
    }

    initPlayerMesh() {
      this.playerMesh = create3DCharacter({ shirt: this.player.shirt });
      this.playerMesh.position.set(this.player.x * S, 0, this.player.y * S);
      this.scene.add(this.playerMesh);
      this.playerNameSprite = makeTextSprite("我", { color: "#bf3b2b", scale: 0.015 });
      this.playerNameSprite.position.set(0, 2.55, 0);
      this.playerMesh.add(this.playerNameSprite);
      this.lastPlayerName = "我";
    }

    initNpcs() {
      this.npcs.forEach((n) => this.scene.remove(n.mesh));
      this.npcs = window.TOWN_DATA.NPCS.map((cfg) => {
        const mesh = create3DCharacter({
          shirt: cfg.shirt,
          hair: cfg.id === "npc_wang" || cfg.id === "npc_mo" ? "#d9d6cf" : cfg.hair,
          skin: cfg.skin,
          isCat: Boolean(cfg.isCat)
        });
        if (cfg.id === "npc_rider") {
          mesh.userData.bikeGroup.visible = true;
          mesh.userData.walker.position.y = 0.32;
        }
        mesh.position.set(cfg.homeX * S, 0, cfg.homeY * S);
        this.scene.add(mesh);

        // 点击碰撞盒（方便射线点选 NPC）
        const hitBox = new THREE.Mesh(
          new THREE.BoxGeometry(1.5, 2.4, 1.5),
          new THREE.MeshBasicMaterial({ visible: false })
        );
        hitBox.position.y = 1.2;
        mesh.add(hitBox);

        const nameSp = makeTextSprite(cfg.name, { scale: 0.014 });
        nameSp.position.set(0, cfg.isCat ? 1.5 : 2.45, 0);
        mesh.add(nameSp);

        const npcObj = {
          cfg, id: cfg.id, mesh, hitBox,
          x: cfg.homeX, y: cfg.homeY,
          tx: cfg.homeX, ty: cfg.homeY,
          anchorX: cfg.homeX, anchorY: cfg.homeY,
          yaw: 0, walkPhase: Math.random() * 6,
          waitTimer: 1 + Math.random() * 3,
          barkText: "", barkTimer: 2 + Math.random() * 6,
          barkSprite: null,
          markerType: null, markerSprite: null
        };
        hitBox.userData = { clickType: "npc", target: npcObj };
        this.clickableMeshes.push(hitBox);
        return npcObj;
      });
    }

    initTraffic() {
      const specs = [
        { x: 200, y: 342, dir: 1, speed: 120, color: 0xd9a42e, len: 2.3 },
        { x: 1400, y: 374, dir: -1, speed: 95, color: 0x4e8a73, len: 3.4 },
        { x: 900, y: 342, dir: 1, speed: 135, color: 0xc94c3d, len: 2.2 },
        { x: 400, y: 1308, dir: 1, speed: 115, color: 0x4b7499, len: 2.3 },
        { x: 1850, y: 1340, dir: -1, speed: 130, color: 0xd9a42e, len: 2.3 }
      ];
      this.cars = specs.map((sp) => {
        const g = new THREE.Group();
        const bMat = new THREE.MeshLambertMaterial({ color: sp.color });
        const base = new THREE.Mesh(new THREE.BoxGeometry(sp.len, 0.58, 1.25), bMat);
        base.position.y = 0.44;
        base.castShadow = true;
        const top = new THREE.Mesh(new THREE.BoxGeometry(sp.len * 0.62, 0.46, 1.06), new THREE.MeshLambertMaterial({ color: 0xd6ebf5 }));
        top.position.y = 0.92;
        top.castShadow = true;
        const hl = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.18, 0.9), new THREE.MeshBasicMaterial({ color: 0xfff099 }));
        hl.position.set(sp.dir * (sp.len / 2 + 0.04), 0.48, 0);
        g.add(base, top, hl);
        g.position.set(sp.x * S, 0, sp.y * S);
        this.scene.add(g);
        return Object.assign({ mesh: g }, sp);
      });
    }

    initParticles() {
      // 四季生态 / 雨雪 3D 像素微粒（使用像素花瓣贴图并关闭 depthWrite，绝不产生灰框！）
      const count = 110;
      const geo = new THREE.BufferGeometry();
      const pos = new Float32Array(count * 3);
      for (let i = 0; i < count; i++) {
        pos[i * 3] = (Math.random() - 0.5) * 60;
        pos[i * 3 + 1] = Math.random() * 18;
        pos[i * 3 + 2] = (Math.random() - 0.5) * 60;
      }
      geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
      this.particleMat = new THREE.PointsMaterial({
        color: 0xf8b9c8,
        map: this.pxTex ? this.pxTex.petal : null,
        size: 0.26,
        transparent: true,
        opacity: 0.9,
        alphaTest: 0.35,
        depthWrite: false
      });
      this.particles = new THREE.Points(geo, this.particleMat);
      this.scene.add(this.particles);
    }

    initMiniMap() {
      this.miniCanvas = document.getElementById("minimap-canvas");
      this.miniCtx = this.miniCanvas ? this.miniCanvas.getContext("2d") : null;
      if (this.miniCanvas) {
        this.miniCanvas.style.cursor = "pointer";
        this.miniCanvas.title = "点击迷你地图任意位置，自动 A* 绕障过桥前往";
        this.miniCanvas.addEventListener("click", (e) => {
          if (!this.running || this.paused) return;
          const rect = this.miniCanvas.getBoundingClientRect();
          const wx = ((e.clientX - rect.left) / rect.width) * WORLD_W;
          const wy = ((e.clientY - rect.top) / rect.height) * WORLD_H;
          this.navigateTo(wx, wy, null);
        });
      }
    }

    // ==================== 外部兼容 API ====================
    resetPlayer(shirtColor) {
      this.player.x = 230;
      this.player.y = 355;
      this.player.facing = "down";
      this.player.yaw = 0;
      this.player.shirt = shirtColor || "#bf3b2b";
      this.player.vehicle = "walk";
      this.player.speed = 175;
      this.player.targetX = null;
      this.player.targetY = null;
      this.player.pathQueue = [];
      this.player.pendingInteract = null;
      this.player.walkedSinceEncounter = 0;
      this.player.jumpY = 0;
      this.player.jumpVy = 0;
      this.player.squashY = 1;
      if (this.rebuildPathVisuals) this.rebuildPathVisuals();

      const ud = this.playerMesh.userData;
      ud.shirtMat.color.set(this.player.shirt);
      ud.carBodyMat.color.set(this.player.shirt);
      this.setVehicle("walk");
      this.syncHomeVisual("rent");

      this.seasonIndex = 0;
      this.timeIndex = 0;
      this.weather = "clear";
      this.applyNpcSchedules();
      this.spawnYearlyPickups();
      if (this.livingEnv) this.livingEnv.resetPropsForNewYear();
      this.applyEnvironmentVisuals();
    }

    setVehicle(vehicleId) {
      const v = window.TOWN_DATA.VEHICLES.find((x) => x.id === vehicleId) || window.TOWN_DATA.VEHICLES[0];
      this.player.vehicle = v.id;
      this.player.speed = v.speed;
      const ud = this.playerMesh.userData;
      ud.bikeGroup.visible = v.id === "bike" || v.id === "ebike";
      ud.carGroup.visible = v.id === "car";
      ud.walker.visible = v.id !== "car";
      ud.walker.position.y = (v.id === "bike" || v.id === "ebike") ? 0.34 : 0;
      if (v.id === "bike") ud.frameMat.color.setHex(0x555555);
      if (v.id === "ebike") ud.frameMat.color.setHex(0x3b82a6);
    }

    setSeasonAndWeather(age) {
      this.seasonIndex = Math.max(0, age) % 4;
      this.timeIndex = 0;
      const r = Math.random();
      if (this.seasonIndex === 3 && r < 0.45) this.weather = "snow";
      else if (r < 0.25) this.weather = "rain";
      else this.weather = "clear";
      this.applyNpcSchedules();
      this.spawnYearlyPickups();
      if (this.livingEnv) this.livingEnv.resetPropsForNewYear();
      this.applyEnvironmentVisuals();
      return { season: SEASONS[this.seasonIndex], time: TIMES[this.timeIndex], weather: this.weather };
    }

    advanceTimeOfDay() {
      this.timeIndex = (this.timeIndex + 1) % TIMES.length;
      this.applyNpcSchedules();
      if (window.AnimeUpgrade3D) window.AnimeUpgrade3D.updateNpcSchedules(this, this.timeIndex);
      this.applyEnvironmentVisuals();
      return TIMES[this.timeIndex];
    }

    setTimeAndWeather(timeIdx, weatherKey) {
      if (typeof timeIdx === "number" && timeIdx >= 0 && timeIdx < TIMES.length) {
        this.timeIndex = timeIdx;
        this.applyNpcSchedules();
        if (window.AnimeUpgrade3D) window.AnimeUpgrade3D.updateNpcSchedules(this, this.timeIndex);
      }
      if (weatherKey === "clear" || weatherKey === "rain" || weatherKey === "snow") {
        this.weather = weatherKey;
      }
      this.applyEnvironmentVisuals();
      return { season: SEASONS[this.seasonIndex], time: TIMES[this.timeIndex], weather: this.weather };
    }

    syncShopUpgrades(shopLevels) {
      if (window.AnimeUpgrade3D) window.AnimeUpgrade3D.syncShopUpgrades(this, shopLevels);
    }

    applyEnvironmentVisuals() {
      const sea = SEASONS[this.seasonIndex];
      const tm = TIMES[this.timeIndex];
      if (window.TownSound && window.TownSound.setMusicMood) {
        window.TownSound.setMusicMood(this.timeIndex);
      }

      this.groundMat.color.setHex(sea.grass);
      this.treeMainMat.color.setHex(sea.tree);
      this.treeAccentMat.color.setHex(sea.blossom);
      this.waterMat.color.setHex(sea.water);

      this.scene.background = new THREE.Color(tm.sky);
      this.scene.fog = new THREE.FogExp2(tm.fog, tm.fogD);
      this.sunLight.color.setHex(tm.sunCol);
      this.sunLight.intensity = tm.sunInt;
      this.hemiLight.color.setHex(tm.hemiSky);
      this.hemiLight.groundColor.setHex(tm.hemiGnd);
      this.hemiLight.intensity = tm.hemiInt;

      const isNight = tm.night >= 0.45;
      this.playerLight.intensity = tm.night >= 0.8 ? 1.5 : tm.night >= 0.4 ? 0.6 : 0;
      this.marketLight.intensity = isNight ? 2.2 : 0;

      const winEmissive = isNight ? 0xffd166 : 0x000000;
      this.windowMats.forEach((m) => m.emissive.setHex(winEmissive));
      const bulbEmissive = isNight ? 0xffe07d : 0x000000;
      this.lampBulbMats.forEach((m) => m.emissive.setHex(bulbEmissive));
      this.lanternMats.forEach((m) => m.emissive.setHex(isNight ? 0xff4526 : 0x401008));
      if (this.decorNightGlows) {
        this.decorNightGlows.forEach((g) => g.mat.emissive.setHex(isNight ? g.night : g.day));
      }

      // 远山与白云配色随季节和昼夜同步
      const mtCols = [0x799c72, 0x5c8a5e, 0xa18857, 0x8ea1a3];
      this.mountainMats.forEach((m) => m.color.setHex(mtCols[this.seasonIndex] || 0x799c72));
      if (this.mountainSnowCapMeshes) {
        this.mountainSnowCapMeshes.forEach((cap) => { cap.visible = this.seasonIndex === 3; });
      }
      if (this.cloudMat) {
        this.cloudMat.color.setHex(tm.night >= 0.8 ? 0x3b4d70 : tm.night >= 0.4 ? 0xffcca3 : 0xffffff);
        this.cloudMat.opacity = tm.night >= 0.8 ? 0.55 : 0.88;
      }

      // 粒子配色随天气与季节切换
      if (this.weather === "rain") {
        this.particleMat.color.setHex(0xcce6ff);
        this.particleMat.size = 0.22;
      } else if (this.weather === "snow") {
        this.particleMat.color.setHex(0xffffff);
        this.particleMat.size = 0.34;
      } else if (this.seasonIndex === 0) {
        this.particleMat.color.setHex(0xf8b5c8);
        this.particleMat.size = 0.28;
      } else if (this.seasonIndex === 1 && isNight) {
        this.particleMat.color.setHex(0xd8ff78);
        this.particleMat.size = 0.32;
      } else if (this.seasonIndex === 2) {
        this.particleMat.color.setHex(0xe3a036);
        this.particleMat.size = 0.3;
      } else {
        this.particleMat.size = 0.0;
      }
    }

    getEnvironmentInfo() {
      return {
        season: SEASONS[this.seasonIndex].name,
        time: TIMES[this.timeIndex].name,
        weather: this.weather === "rain" ? "小雨" : this.weather === "snow" ? "飘雪" : "晴",
        district: this.getDistrict(this.player.x, this.player.y)
      };
    }

    getDistrict(x, y) {
      if (y >= 700 && y <= 1020) return "清溪河畔";
      if (y < 815) return x < 840 ? "老城生活区" : "科教商区";
      return x < 840 ? "南门夜市" : "南城商业街";
    }

    spawnYearlyPickups() {
      this.pickups.forEach((p) => this.scene.remove(p.mesh));
      this.pickups = [];
      const pool = (window.TOWN_EXT && window.TOWN_EXT.GROUND_SPAWNS) || [];
      if (!pool.length) return;
      const spots = [
        [360, 420], [820, 750], [1220, 760], [1480, 755], [1860, 755],
        [480, 1020], [860, 1010], [1340, 1020], [1840, 1015], [760, 260],
        [1760, 390], [2180, 980]
      ];
      spots.sort(() => Math.random() - 0.5).slice(0, 7).forEach(([x, y]) => {
        const def = pool[Math.floor(Math.random() * pool.length)];
        const mesh = new THREE.Mesh(
          new THREE.OctahedronGeometry(0.42, 0),
          new THREE.MeshLambertMaterial({ color: def.color || "#e3b23c", emissive: 0x3a2b08 })
        );
        const px = x + (Math.random() - 0.5) * 30;
        const py = y + (Math.random() - 0.5) * 20;
        mesh.position.set(px * S, 0.7, py * S);
        mesh.castShadow = true;
        this.scene.add(mesh);
        this.pickups.push({ x: px, y: py, def, mesh, phase: Math.random() * 6 });
      });
    }

    applyNpcSchedules() {
      const scheds = (window.TOWN_EXT && window.TOWN_EXT.NPC_SCHEDULES) || {};
      for (const npc of this.npcs) {
        const list = scheds[npc.id];
        if (list && list[this.timeIndex]) {
          npc.anchorX = list[this.timeIndex].x;
          npc.anchorY = list[this.timeIndex].y;
          npc.tx = npc.anchorX;
          npc.ty = npc.anchorY;
        } else {
          npc.anchorX = npc.cfg.homeX;
          npc.anchorY = npc.cfg.homeY;
        }
      }
    }

    addFloater(text, color = "#1f7a49", worldX, worldY) {
      const sp = makeTextSprite(text, { color, bg: "rgba(250,246,236,0.92)", border: color, fontSize: 22, scale: 0.014 });
      const fx = (worldX != null ? worldX : this.player.x) * S;
      const fz = (worldY != null ? worldY : this.player.y) * S;
      sp.position.set(fx, 3.0, fz);
      this.scene.add(sp);
      this.floaters.push({ sprite: sp, life: 1.5 });
    }

    // ==================== 输入与 3D 镜头交互 ====================
    bindInput() {
      this._onKeyDown = (e) => {
        if (!this.running) return;
        const tag = e.target && e.target.tagName;
        if (tag === "INPUT" || tag === "TEXTAREA") return;
        if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "KeyW", "KeyA", "KeyS", "KeyD", "KeyQ", "KeyR", "ShiftLeft", "ShiftRight"].includes(e.code)) {
          this.keys.add(e.code);
          if (!["KeyQ", "KeyR", "ShiftLeft", "ShiftRight"].includes(e.code)) {
            this.clearAutoPath();
          }
          if (!this.paused && !["ShiftLeft", "ShiftRight"].includes(e.code)) e.preventDefault();
        }
        if (e.code === "KeyJ" && !this.paused) {
          e.preventDefault();
          this.triggerJump();
        }
        if ((e.code === "KeyE" || e.code === "Space") && !this.paused) {
          e.preventDefault();
          if (this.nearestTarget) this.triggerNearestInteraction();
          else if (e.code === "Space") this.triggerJump();
        }
      };
      this._onKeyUp = (e) => { this.keys.delete(e.code); };
      window.addEventListener("keydown", this._onKeyDown);
      window.addEventListener("keyup", this._onKeyUp);

      // 右键拖拽旋转 3D 镜头
      this.canvas.addEventListener("contextmenu", (e) => e.preventDefault());
      this.canvas.addEventListener("mousedown", (e) => {
        if (e.button === 2) {
          this.isRightDragging = true;
          this.dragStartX = e.clientX;
          this.dragStartYaw = this.isInInterior() ? this.interior.orbitYaw : this.camYaw;
        }
      });
      this._onMouseMove = (e) => {
        if (this.isRightDragging) {
          const nextYaw = this.dragStartYaw - (e.clientX - this.dragStartX) * 0.008;
          if (this.isInInterior()) this.interior.orbitYaw = nextYaw;
          else this.camYaw = nextYaw;
          return;
        }
        if (this.buildMode && this.running && !this.paused && this.buildGhost) {
          const rect = this.canvas.getBoundingClientRect();
          this.mouseNDC.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
          this.mouseNDC.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
          this.raycaster.setFromCamera(this.mouseNDC, this.camera);
          const gHits = this.raycaster.intersectObject(this.groundMesh, false);
          if (gHits.length > 0) {
            const gx = Math.round((gHits[0].point.x / S) / 40) * 40;
            const gy = Math.round((gHits[0].point.z / S) / 40) * 40;
            const ok = gx > 40 && gx < WORLD_W - 40 && gy > 50 && gy < WORLD_H - 40 && !this.isBlocked(gx, gy);
            this.buildGhost.visible = true;
            this.buildGhost.position.set(gx * S, 0, gy * S);
            if (this.buildGhostBaseMat) {
              this.buildGhostBaseMat.color.setHex(this.selectedDecorId === "demolish" ? 0xd93829 : (ok ? 0x3eb872 : 0xd96b29));
            }
          } else {
            this.buildGhost.visible = false;
          }
        }
      };
      this._onMouseUp = (e) => {
        if (e.button === 2) this.isRightDragging = false;
      };
      window.addEventListener("mousemove", this._onMouseMove);
      window.addEventListener("mouseup", this._onMouseUp);

      // 鼠标滚轮丝滑缩放视角
      this.canvas.addEventListener("wheel", (e) => {
        if (!this.running || this.paused) return;
        e.preventDefault();
        this.camDist = Math.max(13, Math.min(44, this.camDist + e.deltaY * 0.015));
      }, { passive: false });

      // 左键 3D 射线点击寻路与交互
      this.canvas.addEventListener("click", (e) => {
        if (!this.running || this.paused || e.button !== 0) return;
        if (this.isInInterior()) {
          this.interior.handleClick(e.clientX, e.clientY);
          return;
        }
        const rect = this.canvas.getBoundingClientRect();
        this.mouseNDC.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
        this.mouseNDC.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;

        this.raycaster.setFromCamera(this.mouseNDC, this.camera);

        // 建造模式：左键直接网格放置或拆除 3D 像素装饰
        if (this.buildMode) {
          const gHits = this.raycaster.intersectObject(this.groundMesh, false);
          if (gHits.length > 0) {
            const gx = Math.round((gHits[0].point.x / S) / 40) * 40;
            const gy = Math.round((gHits[0].point.z / S) / 40) * 40;
            if (this.selectedDecorId === "demolish") {
              this.cb.onDemolishDecor && this.cb.onDemolishDecor(gx, gy);
            } else if (!this.isBlocked(gx, gy)) {
              this.cb.onPlaceDecor && this.cb.onPlaceDecor(this.selectedDecorId, gx, gy);
              this.showRipple(gx, gy);
            } else if (this.cb.onBuildBlocked) {
              this.cb.onBuildBlocked();
            }
          }
          return;
        }

        // 先检测 NPC、建筑与自家菜园
        const hits = this.raycaster.intersectObjects(this.clickableMeshes, false);
        if (hits.length > 0) {
          const ud = hits[0].object.userData;
          if (ud.clickType === "garden") {
            const plot = ud.target;
            if (Math.hypot(this.player.x - plot.x, this.player.y - plot.y) <= 95) {
              this.cb.onInteract && this.cb.onInteract({ type: "garden", target: plot });
            } else {
              this.navigateTo(plot.x, plot.y + 34, { type: "garden", target: plot });
            }
            return;
          }
          if (ud.clickType === "npc") {
            const npc = ud.target;
            if (Math.hypot(this.player.x - npc.x, this.player.y - npc.y) <= 84) {
              this.cb.onInteract && this.cb.onInteract({ type: "npc", target: npc });
            } else {
              this.navigateTo(npc.x, npc.y + 34, { type: "npc", target: npc });
            }
            return;
          }
          if (ud.clickType === "building") {
            const b = ud.target;
            if (Math.hypot(this.player.x - b.doorX, this.player.y - b.doorY) <= 92) {
              this.cb.onInteract && this.cb.onInteract({ type: "building", target: b });
            } else {
              this.navigateTo(b.doorX, b.doorY + 12, { type: "building", target: b });
            }
            return;
          }
        }

        // 再检测地面点击 A* 绕障寻路
        const gHits = this.raycaster.intersectObject(this.groundMesh, false);
        if (gHits.length > 0) {
          const pt = gHits[0].point;
          this.navigateTo(pt.x / S, pt.z / S, null);
        }
      });

      this._onResize = () => {
        if (!this.running) return;
        const w = this.canvas.clientWidth || 960;
        const h = this.canvas.clientHeight || 580;
        this.renderer.setSize(w, h, false);
        this.camera.aspect = w / h;
        this.camera.updateProjectionMatrix();
        if (this.pixelRenderer) this.pixelRenderer.resize(w, h);
        if (this.interior) this.interior.resize(w, h);
      };
      window.addEventListener("resize", this._onResize);
    }

    showRipple(wx, wy) {
      this.rippleMesh.position.set(wx * S, 0.17, wy * S);
      this.rippleLife = 0.45;
    }

    setTouchDir(dir) {
      this.touchDir = dir;
      if (dir) { this.player.targetX = null; this.player.targetY = null; }
    }

    triggerNearestInteraction() {
      if (this.nearestTarget && this.cb.onInteract) this.cb.onInteract(this.nearestTarget);
    }

    start() {
      if (this.running) return;
      this.running = true;
      this._onResize();
      this.lastTs = performance.now();
      const loop = (ts) => {
        if (!this.running) return;
        const dt = Math.min(0.05, Math.max(0, (ts - this.lastTs) / 1000));
        this.lastTs = ts;
        if (!document.hidden) {
          this.update(dt);
          this.render();
        }
        requestAnimationFrame(loop);
      };
      requestAnimationFrame(loop);
    }

    stop() {
      this.running = false;
    }

    isBlocked(nx, ny) {
      const r = 13;
      if (ny + r > RIVER_TOP && ny - r < RIVER_BOT) {
        const onBridge = BRIDGES.some((br) => nx > br.x1 + 10 && nx < br.x2 - 10);
        if (!onBridge) return true;
      }
      for (const b of this.buildings) {
        if (b.isDock) continue;
        if (nx + r > b.x + 2 && nx - r < b.x + b.w - 2 && ny + r > b.y + 2 && ny - r < b.y + b.h - 2) return true;
      }
      return false;
    }

    // ==================== 帧更新 ====================
    update(dt) {
      this.timeTick += dt;

      // 若正在 3D 室内小屋，仅更新室内场景与 Q/R 旋转视角
      if (this.isInInterior()) {
        if (!this.paused) {
          if (this.keys.has("KeyQ")) this.interior.orbitYaw -= dt * 1.6;
          if (this.keys.has("KeyR")) this.interior.orbitYaw += dt * 1.6;
        }
        this.interior.update(dt);
        return;
      }

      // Q / R 键旋转镜头
      if (!this.paused) {
        if (this.keys.has("KeyQ")) this.camYaw -= dt * 1.8;
        if (this.keys.has("KeyR")) this.camYaw += dt * 1.8;
      }

      this.updateFireworks(dt);

      // 顶点波动清溪河水 + 像素水波纹理缓缓流淌
      if (this.pxTex && this.pxTex.water) {
        this.pxTex.water.offset.x += dt * 0.14;
      }
      const wPos = this.waterGeo.attributes.position;
      for (let i = 0; i < wPos.count; i++) {
        const vx = wPos.getX(i);
        const vz = wPos.getZ(i);
        wPos.setY(i, Math.sin(vx * 0.45 + this.timeTick * 2.2) * 0.06 + Math.cos(vz * 0.9 + this.timeTick * 1.6) * 0.04);
      }
      wPos.needsUpdate = true;

      // 河中游鱼
      for (const f of this.riverFish) {
        f.x += f.dir * f.spd * dt;
        if (f.x > WORLD_W - 100) f.dir = -1;
        if (f.x < 100) f.dir = 1;
        f.mesh.position.x = f.x * S;
        f.mesh.rotation.y = f.dir > 0 ? 0 : Math.PI;
      }

      // 树木微风摇曳
      for (const t of this.treeMeshes) {
        t.group.rotation.z = Math.sin(this.timeTick * 1.4 + t.phase) * 0.025;
      }

      // 3D 车流（GTA 真实交通反应：遇红灯停车、前方遇到行人立即急刹点头并按双音喇叭！）
      for (const car of this.cars) {
        if (car.hornCd > 0) car.hornCd -= dt;
        const dxAhead = (this.player.x - car.x) * car.dir;
        const dyLane = Math.abs(this.player.y - car.y);
        const blockedByPlayer = dxAhead > 16 && dxAhead < 105 && dyLane < 34;
        let blockedByNpc = false;
        for (const npc of this.npcs) {
          const ndx = (npc.x - car.x) * car.dir;
          if (ndx > 14 && ndx < 92 && Math.abs(npc.y - car.y) < 30) {
            blockedByNpc = true;
            break;
          }
        }
        const blockedByRed = this.livingEnv ? this.livingEnv.isRedLightForHorizontalCar(car.x, car.y, car.dir) : false;
        const mustStop = blockedByPlayer || blockedByNpc || blockedByRed;

        const targetSpd = mustStop ? 0 : car.speed;
        car.curSpeed = (car.curSpeed == null ? car.speed : car.curSpeed);
        car.curSpeed += (targetSpd - car.curSpeed) * Math.min(1, dt * (mustStop ? 11 : 4));

        if (blockedByPlayer && (car.hornCd || 0) <= 0) {
          car.hornCd = 2.6;
          if (window.TownSound && window.TownSound.horn) window.TownSound.horn();
          this.addFloater("嘀嘀——！", "#d96b29", car.x, car.y - 26);
        }

        // 急刹车头前倾物理点头反馈
        const brakeTilt = mustStop && car.curSpeed > 8 ? -car.dir * 0.09 : 0;
        car.mesh.rotation.z += (brakeTilt - car.mesh.rotation.z) * Math.min(1, dt * 10);

        car.x += car.dir * car.curSpeed * dt;
        if (car.dir > 0 && car.x > WORLD_W + 90) car.x = -90;
        if (car.dir < 0 && car.x < -90) car.x = WORLD_W + 90;
        car.mesh.position.x = car.x * S;
      }

      // 高空低多边形白云飘动
      for (const cl of this.clouds) {
        cl.group.position.x += cl.spd * dt;
        if (cl.group.position.x > WORLD_W * S + 30) cl.group.position.x = -25;
      }

      // 空中盘旋小飞鸟
      for (const b of this.birds) {
        b.angle += b.spd * dt;
        const bx = b.cx + Math.cos(b.angle) * b.rx;
        const bz = b.cz + Math.sin(b.angle) * b.rz;
        b.group.position.set(bx, b.y + Math.sin(this.timeTick * 2 + b.angle) * 0.4, bz);
        b.group.rotation.y = -b.angle;
        const flap = Math.sin(this.timeTick * 10 + b.angle * 3) * 0.55;
        b.wL.rotation.z = flap;
        b.wR.rotation.z = -flap;
      }

      // 河畔小木船随水波微晃
      if (this.riverBoat) {
        this.riverBoat.position.y = 0.08 + Math.sin(this.timeTick * 2.1) * 0.06;
        this.riverBoat.rotation.z = Math.sin(this.timeTick * 1.5) * 0.05;
        this.riverBoat.rotation.x = Math.cos(this.timeTick * 1.3) * 0.04;
      }

      // 屋顶烟囱袅袅像素炊烟（关闭 depthWrite 避免透明体产生描边空心圈）
      this.smokeTimer -= dt;
      if (this.smokeTimer <= 0 && this.chimneySpots) {
        this.smokeTimer = 0.65;
        const sp = this.chimneySpots[Math.floor(Math.random() * this.chimneySpots.length)];
        const puff = new THREE.Mesh(
          new THREE.BoxGeometry(0.32, 0.32, 0.32),
          new THREE.MeshLambertMaterial({ color: 0xf8f6f2, transparent: true, opacity: 0.52, depthWrite: false })
        );
        puff.position.set(sp[0] + (Math.random() - 0.5) * 0.2, sp[1], sp[2] + (Math.random() - 0.5) * 0.2);
        this.scene.add(puff);
        this.smokePuffs.push({ mesh: puff, life: 2.2 });
      }
      for (let i = this.smokePuffs.length - 1; i >= 0; i--) {
        const sf = this.smokePuffs[i];
        sf.life -= dt;
        sf.mesh.position.y += 1.05 * dt;
        sf.mesh.position.x += 0.35 * dt;
        const sc = 1 + (2.2 - sf.life) * 0.65;
        sf.mesh.scale.setScalar(sc);
        sf.mesh.material.opacity = Math.max(0, (sf.life / 2.2) * 0.58);
        if (sf.life <= 0) {
          this.scene.remove(sf.mesh);
          this.smokePuffs.splice(i, 1);
        }
      }

      // 导航终点光标轻旋
      if (this.beaconGroup && this.beaconGroup.visible && this.beaconPin) {
        this.beaconPin.rotation.y += dt * 3.0;
        this.beaconPin.position.y = 1.65 + Math.sin(this.timeTick * 5) * 0.22;
      }

      // 空间环境音（靠近清溪河听到轻柔流水，雨天听到细雨沙沙声）
      if (window.TownSound && window.TownSound.updateAmbient) {
        const distToRiver = Math.abs(this.player.y - (RIVER_TOP + RIVER_BOT) * 0.5);
        const riverProx = Math.max(0, 1 - distToRiver / 380);
        window.TownSound.updateAmbient(riverProx, this.weather === "rain");
      }

      // 地面可拾取物悬浮旋转
      for (const pk of this.pickups) {
        pk.mesh.rotation.y += dt * 2.2;
        pk.mesh.position.y = 0.65 + Math.sin(this.timeTick * 3.5 + pk.phase) * 0.16;
      }

      // 生态/雨雪粒子围绕主角飘落
      const pAttr = this.particles.geometry.attributes.position;
      const px0 = this.player.x * S;
      const pz0 = this.player.y * S;
      const fallSpd = this.weather === "rain" ? 22 : this.weather === "snow" ? 3.5 : 2.2;
      for (let i = 0; i < pAttr.count; i++) {
        let x = pAttr.getX(i);
        let y = pAttr.getY(i) - fallSpd * dt;
        let z = pAttr.getZ(i);
        if (this.weather === "clear") x += Math.sin(this.timeTick + i) * 0.6 * dt;
        if (y < 0.2 || Math.abs(x - px0) > 34 || Math.abs(z - pz0) > 34) {
          x = px0 + (Math.random() - 0.5) * 62;
          y = 14 + Math.random() * 6;
          z = pz0 + (Math.random() - 0.5) * 62;
        }
        pAttr.setXYZ(i, x, y, z);
      }
      pAttr.needsUpdate = true;

      if (!this.paused) {
        this.playerMovedThisFrame = false;
        this.updatePlayer(dt);
        this.updatePet(dt);
        this.updateNpcs(dt);
        this.findNearestTarget();
      }

      // GTA 6 级动态环境引擎（雨天渐变积水/蒸发、脚印车辙、生态动物、可撞道具与连锁反应）
      if (this.livingEnv) {
        const tmNow = TIMES[this.timeIndex];
        const isSpr = this.player.vehicle === "walk" && (this.keys.has("ShiftLeft") || this.keys.has("ShiftRight"));
        this.livingEnv.update(dt, {
          weather: this.weather,
          seasonIndex: this.seasonIndex,
          timeIndex: this.timeIndex,
          nightFactor: tmNow.night,
          skyHex: tmNow.sky,
          player: this.player,
          playerMoved: this.playerMovedThisFrame,
          isSprinting: isSpr,
          onChainReact: (kind, rx, ry, type) => {
            this.addTrauma(kind === "hydrant" ? 0.2 : 0.14);
            const msgMap = {
              hydrant: ["哇！消防栓喷水啦，正好降温！", "快看！路边喷出大水柱啦！"],
              cone:    ["哎哟路障都被撞飞了！", "慢点慢点，刚摆好的锥桶！"],
              crate:   ["哐当！是谁把木箱撞翻啦？", "小心点，箱子里装的货呢！"],
              bin:     ["哇垃圾桶飞出去了！", "哈哈好大的劲儿！"]
            };
            const pool = msgMap[kind === "hydrant" ? "hydrant" : type] || msgMap.cone;
            for (const npc of this.npcs) {
              if (Math.hypot(npc.x - rx, npc.y - ry) < 260) {
                npc.yaw = Math.atan2(rx - npc.x, ry - npc.y);
                if (window.LivingNpc3D && !npc.cfg.isCat) {
                  window.LivingNpc3D.setExpression(npc.mesh.userData, kind === "hydrant" ? "happy" : "surprised", 2.4);
                }
                this.showNpcBubble(npc, npc.cfg.isCat ? "喵？！（吓一跳）" : pool[Math.floor(Math.random() * pool.length)], 3.0);
              }
            }
          }
        });
      }

      // 动态装饰喷泉水柱跳动
      if (this.decorAnimated && this.decorAnimated.length) {
        for (const da of this.decorAnimated) {
          if (da.type === "fountain") {
            da.mesh.position.y = da.baseY + Math.sin(this.timeTick * 6) * 0.14;
            da.mesh.scale.y = 0.85 + Math.abs(Math.sin(this.timeTick * 6)) * 0.4;
          }
        }
      }

      if (this.animeScenery) {
        this.animeScenery.update(dt, this.timeIndex, this.weather, this.timeTick);
      }

      // 飘字 & 尘土 & 点击光环
      for (let i = this.floaters.length - 1; i >= 0; i--) {
        const fl = this.floaters[i];
        fl.sprite.position.y += 1.4 * dt;
        fl.life -= dt;
        fl.sprite.material.opacity = Math.min(1, fl.life);
        if (fl.life <= 0) {
          this.scene.remove(fl.sprite);
          if (fl.sprite.material) {
            if (fl.sprite.material.map) fl.sprite.material.map.dispose();
            fl.sprite.material.dispose();
          }
          this.floaters.splice(i, 1);
        }
      }
      for (let i = this.dustParticles.length - 1; i >= 0; i--) {
        const d = this.dustParticles[i];
        d.life -= dt;
        d.mesh.position.y += 0.6 * dt;
        d.mesh.scale.setScalar(Math.max(0.01, d.life * 2.2));
        if (d.life <= 0) {
          this.scene.remove(d.mesh);
          if (d.mesh.geometry) d.mesh.geometry.dispose();
          if (d.mesh.material) d.mesh.material.dispose();
          this.dustParticles.splice(i, 1);
        }
      }
      if (this.rippleLife > 0) {
        this.rippleLife -= dt;
        const s = 1 + (0.45 - this.rippleLife) * 3.5;
        this.rippleMesh.scale.set(s, s, 1);
        this.rippleMesh.material.opacity = Math.max(0, this.rippleLife * 1.8);
      }

      // 同步玩家状态外观（年龄/书包/白发/金环/买房变形/名字）
      const pState = this.cb.getPlayerState ? this.cb.getPlayerState() : { age: 18, name: "我", aura: false, house: "rent" };
      const ud = this.playerMesh.userData;
      ud.backpack.visible = pState.age < 12;
      const baseAgeY = pState.age < 12 ? 0.82 : 1;
      const sq = this.player.squashY || 1;
      const invSq = 1 / Math.sqrt(Math.max(0.6, sq));
      ud.walker.scale.set(invSq, baseAgeY * sq, invSq);
      ud.hairMat.color.set(pState.age >= 58 ? "#d9d6cf" : ud.origHair);
      ud.auraRing.visible = Boolean(pState.aura);
      if (pState.aura) ud.auraRing.rotation.z += dt * 1.8;
      this.syncHomeVisual(pState.house);

      if (pState.name && pState.name !== this.lastPlayerName) {
        this.lastPlayerName = pState.name;
        this.playerMesh.remove(this.playerNameSprite);
        this.playerNameSprite = makeTextSprite(pState.name, { color: "#bf3b2b", scale: 0.015 });
        this.playerNameSprite.position.set(0, 2.55, 0);
        this.playerMesh.add(this.playerNameSprite);
      }

      // 平滑第三人称镜头（帧率无关指数平滑 + 近景贴墙防穿模拉近 + 地图边界钳制 + 轻量创伤震动）
      const px = this.player.x * S;
      const pz = this.player.y * S;
      const isStroll = this.cameraMode === "stroll";
      const pitch = isStroll ? 0.36 : this.camPitch;
      let dist = isStroll ? Math.min(this.camDist, 12.5) : this.camDist;
      const dirX = Math.sin(this.camYaw) * Math.cos(pitch);
      const dirZ = Math.cos(this.camYaw) * Math.cos(pitch);

      // 近景漫步时检测镜头落点是否碰建筑墙，若碰到则平滑拉近避免穿进室内
      if (isStroll) {
        for (let f = 1.0; f >= 0.42; f -= 0.14) {
          const testWx = (px + dirX * dist * f) / S;
          const testWz = (pz + dirZ * dist * f) / S;
          if (!this.isBlocked(testWx, testWz)) {
            dist *= f;
            break;
          }
        }
      }

      const targetX = Math.max(-8, Math.min(WORLD_W * S + 8, px + dirX * dist));
      const targetY = Math.max(2.4, Math.sin(pitch) * dist + (isStroll ? 0.8 : 0));
      const targetZ = Math.max(-8, Math.min(WORLD_H * S + 12, pz + dirZ * dist));
      this._desiredCam.set(targetX, targetY, targetZ);

      const camSmooth = 1 - Math.exp(-7.5 * dt);
      this.camera.position.lerp(this._desiredCam, camSmooth);

      // 极克制的创伤型微震（烟花/撞击触发，平方衰减，绝不头晕）
      let shakeX = 0;
      let shakeY = 0;
      if (this.camTrauma > 0.001) {
        const sq = this.camTrauma * this.camTrauma * 0.28;
        shakeX = Math.sin(this.timeTick * 58) * sq;
        shakeY = Math.cos(this.timeTick * 67) * sq * 0.7;
        this.camTrauma = Math.max(0, this.camTrauma - dt * 1.9);
      }
      this.camera.lookAt(px + shakeX, (isStroll ? 1.65 : 1.1) + shakeY, pz);

      // 跳跃落地微弹性挤压拉伸手感（Squash & Stretch）
      const inAir = (this.player.jumpH || 0) > 0.05;
      if (this.wasInAir && !inAir) this.playerSquash = 0.16;
      this.wasInAir = inAir;
      if (this.playerSquash > 0.001 && this.playerMesh) {
        this.playerSquash = Math.max(0, this.playerSquash - dt * 1.4);
        const sq = this.playerSquash;
        this.playerMesh.scale.set(1 + sq * 0.65, 1 - sq * 0.85, 1 + sq * 0.65);
      } else if (this.playerMesh && (this.playerMesh.scale.x !== 1 || this.playerMesh.scale.y !== 1)) {
        this.playerMesh.scale.set(1, 1, 1);
      }
      this.updateBuildingOcclusion();

      const tm = TIMES[this.timeIndex];
      this.sunLight.position.set(px + tm.sunPos[0], tm.sunPos[1], pz + tm.sunPos[2]);
      this.sunLight.target.position.set(px, 0, pz);
      this.playerLight.position.set(px, 2.6, pz);

      if (this.weather === "rain") {
        this.lightningTimer -= dt;
        if (this.lightningTimer <= 0) {
          this.lightningFlash = 0.16;
          this.lightningTimer = 11 + Math.random() * 9;
        }
      }
      if (this.lightningFlash > 0) {
        this.lightningFlash = Math.max(0, this.lightningFlash - dt);
        this.sunLight.intensity = tm.sunInt + (this.lightningFlash / 0.16) * 0.9;
      } else {
        this.sunLight.intensity = tm.sunInt;
      }
    }

    updatePlayer(dt) {
      let ix = 0;
      let iz = 0;
      if (this.keys.has("KeyW") || this.keys.has("ArrowUp") || this.touchDir === "up") iz -= 1;
      if (this.keys.has("KeyS") || this.keys.has("ArrowDown") || this.touchDir === "down") iz += 1;
      if (this.keys.has("KeyA") || this.keys.has("ArrowLeft") || this.touchDir === "left") ix -= 1;
      if (this.keys.has("KeyD") || this.keys.has("ArrowRight") || this.touchDir === "right") ix += 1;

      let dx = 0;
      let dy = 0;

      if (ix !== 0 || iz !== 0) {
        // 相对当前 3D 镜头朝向移动！无论怎么旋转视角，W 永远朝正前方走
        const cos = Math.cos(this.camYaw);
        const sin = Math.sin(this.camYaw);
        dx = ix * cos + iz * sin;
        dy = -ix * sin + iz * cos;
      } else if (this.player.pathQueue && this.player.pathQueue.length > 0) {
        const wp = this.player.pathQueue[0];
        const vx = wp.x - this.player.x;
        const vy = wp.y - this.player.y;
        const dist = Math.hypot(vx, vy);
        const reach = this.player.pathQueue.length === 1 ? 14 : 20;
        if (dist < reach) {
          this.player.pathQueue.shift();
          this.rebuildPathVisuals();
          if (this.player.pathQueue.length === 0) {
            this.player.targetX = null;
            this.player.targetY = null;
            if (this.player.pendingInteract && this.cb.onInteract) {
              const act = this.player.pendingInteract;
              this.player.pendingInteract = null;
              this.cb.onInteract(act);
            }
          } else {
            this.player.targetX = this.player.pathQueue[0].x;
            this.player.targetY = this.player.pathQueue[0].y;
          }
        } else {
          dx = vx / dist;
          dy = vy / dist;
        }
      } else if (this.player.targetX != null) {
        const vx = this.player.targetX - this.player.x;
        const vy = this.player.targetY - this.player.y;
        const dist = Math.hypot(vx, vy);
        if (dist < 12) {
          this.clearAutoPath();
        } else {
          dx = vx / dist;
          dy = vy / dist;
        }
      }

      // 跳跃物理与落地弹性形变（Squash & Stretch）
      if (this.player.jumpY > 0 || this.player.jumpVy !== 0) {
        this.player.jumpY += this.player.jumpVy * dt;
        this.player.jumpVy -= 21 * dt;
        if (this.player.jumpY <= 0) {
          this.player.jumpY = 0;
          this.player.jumpVy = 0;
          this.player.squashY = 0.78;
          // 落地小尘环
          for (let k = 0; k < 4; k++) {
            const ang = (k / 4) * Math.PI * 2;
            const dm = new THREE.Mesh(
              new THREE.BoxGeometry(0.22, 0.22, 0.22),
              new THREE.MeshBasicMaterial({ color: 0xe6dbc4, transparent: true, opacity: 0.65, depthWrite: false })
            );
            dm.position.set(this.player.x * S + Math.cos(ang) * 0.35, 0.16, this.player.y * S + Math.sin(ang) * 0.35);
            this.scene.add(dm);
            this.dustParticles.push({ mesh: dm, life: 0.32 });
          }
        }
      }
      this.player.squashY += (1 - this.player.squashY) * Math.min(1, dt * 11);

      const ud = this.playerMesh.userData;
      const isSprinting = this.player.vehicle === "walk" && (this.keys.has("ShiftLeft") || this.keys.has("ShiftRight"));
      if (dx !== 0 || dy !== 0) {
        const len = Math.hypot(dx, dy);
        dx /= len;
        dy /= len;

        const spd = isSprinting ? this.player.speed * 1.38 : this.player.speed;
        const stepDist = spd * dt;
        const nx = Math.max(28, Math.min(WORLD_W - 28, this.player.x + dx * stepDist));
        const ny = Math.max(36, Math.min(WORLD_H - 28, this.player.y + dy * stepDist));

        let moved = 0;
        if (!this.isBlocked(nx, this.player.y)) { moved += Math.abs(nx - this.player.x); this.player.x = nx; }
        if (!this.isBlocked(this.player.x, ny)) { moved += Math.abs(ny - this.player.y); this.player.y = ny; }
        if (moved > 0.1) this.playerMovedThisFrame = true;

        if (moved < 0.2 && this.player.pathQueue && this.player.pathQueue.length > 0) {
          // 偶尔卡边时跳过当前拐点避免停滞
          this.player.pathQueue.shift();
          this.rebuildPathVisuals();
          if (this.player.pathQueue.length === 0) this.clearAutoPath();
        }

        // 平滑转身
        const targetYaw = Math.atan2(dx, dy);
        let diff = targetYaw - this.player.yaw;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        this.player.yaw += diff * Math.min(1, dt * 14);

        this.player.walkPhase += dt * (isSprinting ? 15 : 11);
        this.player.walkedSinceEncounter += moved;

        // 轻快脚步声与走路微起伏
        this.player.stepSoundCooldown -= dt;
        if (this.player.vehicle === "walk" && this.player.jumpY <= 0.01 && moved > 0.2 && this.player.stepSoundCooldown <= 0) {
          this.player.stepSoundCooldown = isSprinting ? 0.24 : 0.34;
          if (window.TownSound && window.TownSound.step) window.TownSound.step();
        }

        // 摆腿摆臂 + Euphoria 碰撞踉跄检测（快跑/骑车/开车撞到镇民会触发真实踉跄护头与个性吐槽！）
        if (isSprinting || this.player.vehicle !== "walk") {
          const bumpLines = {
            cheer:    ["哎哟喂！走路带风啊兄弟！", "差点把我撞飞哈哈！"],
            filmer:   ["哇吓我一跳！手机差点摔了！", "喂慢点慢点，看着路呀！"],
            calm:     ["小心点，别摔着了。", "这位朋友挺着急呀。"],
            skittish: ["卧槽看路啊！！", "哎哟妈呀吓死我了！"]
          };
          for (const npc of this.npcs) {
            if ((npc.bumpCd || 0) > 0) continue;
            const dNpc = Math.hypot(this.player.x - npc.x, this.player.y - npc.y);
            if (dNpc < 28 && dNpc > 0.1) {
              npc.bumpCd = 2.4;
              const px = (npc.x - this.player.x) / dNpc;
              const py = (npc.y - this.player.y) / dNpc;
              const knx = npc.x + px * 22;
              const kny = npc.y + py * 22;
              if (!this.isBlocked(knx, kny)) { npc.x = knx; npc.y = kny; }
              if (window.TownSound && window.TownSound.bump) window.TownSound.bump();
              if (window.LivingNpc3D && !npc.cfg.isCat) {
                window.LivingNpc3D.triggerStumble(npc.mesh, px, py);
                const pers = (npc.mesh.userData.profile && npc.mesh.userData.profile.personality) || "calm";
                const pool = bumpLines[pers] || bumpLines.calm;
                this.showNpcBubble(npc, pool[Math.floor(Math.random() * pool.length)], 2.6);
              } else if (npc.cfg.isCat) {
                this.showNpcBubble(npc, "喵！！（炸毛躲开）", 2.4);
              }
            }
          }
        }

        if (!window.LivingNpc3D) {
          const swing = this.player.vehicle === "walk" ? Math.sin(this.player.walkPhase) * (isSprinting ? 0.85 : 0.65) : 0;
          ud.legL.rotation.x = swing;
          ud.legR.rotation.x = -swing;
          ud.armL.rotation.x = -swing * 0.8;
          ud.armR.rotation.x = swing * 0.8;
        }

        // 3D 脚底扬尘小球
        this.dustCooldown -= dt;
        if (moved > 0.3 && this.player.jumpY <= 0.01 && this.dustCooldown <= 0) {
          this.dustCooldown = this.player.vehicle === "walk" ? (isSprinting ? 0.12 : 0.2) : 0.09;
          const dm = new THREE.Mesh(
            new THREE.BoxGeometry(0.22, 0.22, 0.22),
            new THREE.MeshBasicMaterial({ color: 0xe6dbc4, transparent: true, opacity: 0.6, depthWrite: false })
          );
          dm.position.set(this.player.x * S + (Math.random() - 0.5) * 0.3, 0.2, this.player.y * S + (Math.random() - 0.5) * 0.3);
          this.scene.add(dm);
          this.dustParticles.push({ mesh: dm, life: 0.4 });
        }

        // 地面拾取检测
        for (let i = this.pickups.length - 1; i >= 0; i--) {
          const pk = this.pickups[i];
          if (Math.hypot(this.player.x - pk.x, this.player.y - pk.y) < 34) {
            this.scene.remove(pk.mesh);
            this.pickups.splice(i, 1);
            if (this.cb.onPickup) this.cb.onPickup(pk.def);
          }
        }

        const distNow = this.getDistrict(this.player.x, this.player.y);
        if (distNow !== this.lastDistrict) {
          this.lastDistrict = distNow;
          this.cb.onDistrictChange && this.cb.onDistrictChange(distNow);
        }

        if (this.player.walkedSinceEncounter > 1700 && !this.player.pendingInteract) {
          this.player.walkedSinceEncounter = 0;
          if (this.cb.onStreetEncounter) this.cb.onStreetEncounter();
        }
      } else if (!window.LivingNpc3D) {
        ud.legL.rotation.x *= 0.8;
        ud.legR.rotation.x *= 0.8;
        ud.armL.rotation.x *= 0.8;
        ud.armR.rotation.x *= 0.8;
      }

      if (window.LivingNpc3D && window.LivingNpc3D.updateLivingCharacter) {
        window.LivingNpc3D.updateLivingCharacter(this.playerMesh, dt, {
          isMoving: (dx !== 0 || dy !== 0),
          isSprinting,
          walkPhase: this.player.walkPhase,
          yaw: this.player.yaw,
          weather: this.weather,
          seasonIndex: this.seasonIndex,
          isRiding: this.player.vehicle === "bike" || this.player.vehicle === "ebike",
          isDriving: this.player.vehicle === "car",
          spawnFx: (k, x3, y3, z3, yw) => this.spawnBodyFx(k, x3, y3, z3, yw)
        });
      }

      const walkBounce = (dx !== 0 || dy !== 0) && this.player.vehicle === "walk" && this.player.jumpY <= 0.01
        ? Math.abs(Math.sin(this.player.walkPhase)) * (isSprinting ? 0.14 : 0.08)
        : 0;
      this.playerMesh.position.set(this.player.x * S, this.player.jumpY + walkBounce, this.player.y * S);
      this.playerMesh.rotation.y = this.player.yaw;
    }

    showNpcBubble(npc, txt, duration = 3.5) {
      if (npc.barkSprite) {
        npc.mesh.remove(npc.barkSprite);
        npc.barkSprite = null;
      }
      if (!txt) return;
      npc.barkText = txt;
      npc.barkSprite = makeTextSprite(txt, { fontSize: 20, scale: 0.013 });
      npc.barkSprite.position.set(0, npc.cfg.isCat ? 2.15 : 3.25, 0);
      npc.mesh.add(npc.barkSprite);
      npc.barkTimer = duration;
    }

    updateNpcs(dt) {
      // 镇民偶遇互聊检测（tiny-world 风格生态社交）
      this.socialCheckTimer -= dt;
      if (this.socialCheckTimer <= 0) {
        this.socialCheckTimer = 1.4;
        const banters = (window.TOWN_EXT && window.TOWN_EXT.NPC_BANTERS) || [];
        if (banters.length) {
          for (let i = 0; i < this.npcs.length; i++) {
            const a = this.npcs[i];
            if ((a.socialCd || 0) > 0 || (a.socialTimer || 0) > 0) continue;
            for (let j = i + 1; j < this.npcs.length; j++) {
              const b = this.npcs[j];
              if ((b.socialCd || 0) > 0 || (b.socialTimer || 0) > 0) continue;
              const d = Math.hypot(a.x - b.x, a.y - b.y);
              if (d > 22 && d < 78) {
                const pair = banters[Math.floor(Math.random() * banters.length)];
                a.socialTimer = 3.6; b.socialTimer = 3.6;
                a.socialCd = 22; b.socialCd = 22;
                a.yaw = Math.atan2(b.x - a.x, b.y - a.y);
                b.yaw = Math.atan2(a.x - b.x, a.y - b.y);
                this.showNpcBubble(a, a.cfg.isCat ? "喵呜~（蹭蹭）" : pair[0], 3.6);
                this.showNpcBubble(b, b.cfg.isCat ? "呼噜呼噜~" : pair[1], 3.6);
                break;
              }
            }
          }
        }
      }

      for (const npc of this.npcs) {
        if (npc.socialCd > 0) npc.socialCd -= dt;
        if (npc.bumpCd > 0) npc.bumpCd -= dt;
        // 头顶随机气泡
        npc.barkTimer -= dt;
        if (npc.barkTimer <= 0) {
          if (npc.barkSprite) {
            npc.mesh.remove(npc.barkSprite);
            npc.barkSprite = null;
            npc.barkText = "";
            npc.barkTimer = 4.5 + Math.random() * 6;
          } else {
            const barks = npc.cfg.barks || [];
            const txt = barks[Math.floor(Math.random() * barks.length)] || "";
            if (txt) {
              this.showNpcBubble(npc, txt, 3.2);
            } else {
              npc.barkTimer = 3.2;
            }
          }
        }

        // 任务 !/? 浮动标记同步
        const wantMarker = this.cb.getNpcMarker ? this.cb.getNpcMarker(npc.id) : null;
        if (wantMarker !== npc.markerType) {
          if (npc.markerSprite) { npc.mesh.remove(npc.markerSprite); npc.markerSprite = null; }
          npc.markerType = wantMarker;
          if (wantMarker) {
            npc.markerSprite = makeTextSprite(wantMarker, {
              circle: true,
              bg: wantMarker === "?" ? "#257a4c" : "#d9822b",
              border: "#ffffff",
              color: "#ffffff",
              scale: 0.016
            });
            npc.mesh.add(npc.markerSprite);
          }
        }
        if (npc.markerSprite) {
          npc.markerSprite.position.set(0, (npc.cfg.isCat ? 2.2 : 3.15) + Math.sin(this.timeTick * 5) * 0.16, 0);
        }

        const ud = npc.mesh.userData;
        if (ud.isCat && ud.tail) {
          ud.tail.rotation.z = Math.sin(this.timeTick * 4 + npc.walkPhase) * 0.25;
        }

        // 正在和街坊聊天时驻足面对彼此
        if (npc.socialTimer > 0) {
          npc.socialTimer -= dt;
          npc.mesh.rotation.y = npc.yaw;
          if (!ud.isCat && window.LivingNpc3D) {
            window.LivingNpc3D.updateLivingCharacter(npc.mesh, dt, {
              isMoving: false, yaw: npc.yaw, weather: this.weather, seasonIndex: this.seasonIndex,
              isRiding: npc.cfg.id === "npc_rider", spawnFx: (k, x3, y3, z3, yw) => this.spawnBodyFx(k, x3, y3, z3, yw)
            });
          } else if (!ud.isCat) { ud.legL.rotation.x = 0; ud.legR.rotation.x = 0; }
          continue;
        }

        const dPlayer = Math.hypot(this.player.x - npc.x, this.player.y - npc.y);
        const angleToPlayer = Math.atan2(this.player.x - npc.x, this.player.y - npc.y);
        if (dPlayer < 72) {
          npc.yaw = angleToPlayer;
          npc.mesh.rotation.y = npc.yaw;
          if (!ud.isCat && window.LivingNpc3D) {
            window.LivingNpc3D.updateLivingCharacter(npc.mesh, dt, {
              isMoving: false, yaw: npc.yaw, weather: this.weather, seasonIndex: this.seasonIndex,
              isRiding: npc.cfg.id === "npc_rider", lookTargetYaw: angleToPlayer,
              spawnFx: (k, x3, y3, z3, yw) => this.spawnBodyFx(k, x3, y3, z3, yw)
            });
          } else if (!ud.isCat) { ud.legL.rotation.x = 0; ud.legR.rotation.x = 0; }
          continue;
        }

        let npcMoving = false;
        const dist = Math.hypot(npc.tx - npc.x, npc.ty - npc.y);
        if (dist < 6) {
          if (!ud.isCat && !window.LivingNpc3D) { ud.legL.rotation.x = 0; ud.legR.rotation.x = 0; }
          npc.waitTimer -= dt;
          if (npc.waitTimer <= 0) {
            const angle = Math.random() * Math.PI * 2;
            const rad = Math.random() * npc.cfg.patrolR;
            const candX = Math.max(50, Math.min(WORLD_W - 50, npc.anchorX + Math.cos(angle) * rad));
            const candY = Math.max(60, Math.min(WORLD_H - 50, npc.anchorY + Math.sin(angle) * rad));
            if (!this.isBlocked(candX, candY)) { npc.tx = candX; npc.ty = candY; }
            npc.waitTimer = 1.6 + Math.random() * 3.2;
          }
        } else {
          // 雨天没带伞的镇民会加快脚步小跑躲雨！
          const noUmbRain = this.weather === "rain" && ud.profile && !ud.profile.umbrella;
          const baseSpd = npc.cfg.id === "npc_rider" ? 95 : npc.cfg.isCat ? 60 : (ud.profile && ud.profile.gait === "shuffle" ? 36 : 52);
          const spd = noUmbRain ? baseSpd * 1.45 : baseSpd;
          const vx = (npc.tx - npc.x) / dist;
          const vy = (npc.ty - npc.y) / dist;
          const nx = npc.x + vx * spd * dt;
          const ny = npc.y + vy * spd * dt;
          if (!this.isBlocked(nx, ny)) {
            npc.x = nx;
            npc.y = ny;
            npc.walkPhase += dt * (noUmbRain ? 11 : 7.5);
            npc.yaw = Math.atan2(vx, vy);
            npcMoving = true;
            if (!ud.isCat && !window.LivingNpc3D) {
              const sw = Math.sin(npc.walkPhase) * 0.55;
              ud.legL.rotation.x = sw;
              ud.legR.rotation.x = -sw;
              ud.armL.rotation.x = -sw * 0.7;
              ud.armR.rotation.x = sw * 0.7;
            }
          } else {
            npc.tx = npc.x;
            npc.ty = npc.y;
          }
        }

        if (!ud.isCat && window.LivingNpc3D) {
          window.LivingNpc3D.updateLivingCharacter(npc.mesh, dt, {
            isMoving: npcMoving,
            isSprinting: this.weather === "rain" && ud.profile && !ud.profile.umbrella && npcMoving,
            walkPhase: npc.walkPhase,
            yaw: npc.yaw,
            weather: this.weather,
            seasonIndex: this.seasonIndex,
            isRiding: npc.cfg.id === "npc_rider",
            lookTargetYaw: dPlayer < 175 ? angleToPlayer : null,
            spawnFx: (k, x3, y3, z3, yw) => this.spawnBodyFx(k, x3, y3, z3, yw)
          });
        }

        npc.mesh.position.set(npc.x * S, 0, npc.y * S);
        npc.mesh.rotation.y = npc.yaw;
      }
    }

    findNearestTarget() {
      let best = null;
      let bestDist = 78;
      for (const npc of this.npcs) {
        const d = Math.hypot(this.player.x - npc.x, this.player.y - npc.y);
        if (d < bestDist) {
          bestDist = d;
          best = { type: "npc", target: npc, label: `和 ${npc.cfg.name}（${npc.cfg.role}）对话` };
        }
      }
      for (const b of this.buildings) {
        const d = Math.hypot(this.player.x - b.doorX, this.player.y - b.doorY);
        if (d < bestDist + 16) {
          bestDist = d;
          best = { type: "building", target: b, label: `进入 ${b.name}（${b.sub}）` };
        }
      }
      for (const plot of this.gardenPlots) {
        const d = Math.hypot(this.player.x - plot.x, this.player.y - plot.y);
        if (d < bestDist) {
          bestDist = d;
          const stLabel = !plot.state || !plot.state.cropId ? "空地块 · 可播种" : (plot.state.stage >= 2 ? "已成熟 · 立即收获！" : "生长中 · 浇水催熟");
          best = { type: "garden", target: plot, label: `打理自家菜园 #${plot.index + 1}（${stLabel}）` };
        }
      }
      const prevKey = this.nearestTarget ? this.nearestTarget.label : "";
      const nextKey = best ? best.label : "";
      this.nearestTarget = best;
      if (prevKey !== nextKey && this.cb.onPromptChange) this.cb.onPromptChange(best);
    }

    cyclePixelMode() {
      if (!this.pixelRenderer) return { key: "voxel", label: "像素: 高清" };
      return this.pixelRenderer.cycleMode();
    }

    render() {
      if (this.isInInterior()) {
        this.interior.render();
        return;
      }
      if (this.pixelRenderer) this.pixelRenderer.render();
      else this.renderer.render(this.scene, this.camera);
      this.drawMiniMapOverlay();
    }

    drawMiniMapOverlay() {
      const ctx = this.miniCtx;
      if (!ctx || !this.miniCanvas) return;
      const mw = this.miniCanvas.width;
      const mh = this.miniCanvas.height;
      const sx = mw / WORLD_W;
      const sy = mh / WORLD_H;

      ctx.fillStyle = "rgba(24, 22, 18, 0.82)";
      ctx.fillRect(0, 0, mw, mh);

      ctx.fillStyle = "#5f9fb8";
      ctx.fillRect(0, RIVER_TOP * sy, mw, (RIVER_BOT - RIVER_TOP) * sy);
      ctx.fillStyle = "#e0d5be";
      for (const br of BRIDGES) {
        ctx.fillRect(br.x1 * sx, (RIVER_TOP - 8) * sy, (br.x2 - br.x1) * sx, (RIVER_BOT - RIVER_TOP + 16) * sy);
      }
      for (const b of this.buildings) {
        ctx.fillStyle = b.id === "home" ? "#e07b6a" : b.isDock ? "#a88356" : "#c7b89c";
        ctx.fillRect(b.x * sx, b.y * sy, Math.max(4, b.w * sx), Math.max(4, b.h * sy));
      }
      ctx.fillStyle = "#f2d36b";
      for (const n of this.npcs) ctx.fillRect(n.x * sx - 1.5, n.y * sy - 1.5, 3, 3);
      if (this.player.pathQueue && this.player.pathQueue.length > 0) {
        ctx.strokeStyle = "#f4c44e";
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(this.player.x * sx, this.player.y * sy);
        for (const pt of this.player.pathQueue) ctx.lineTo(pt.x * sx, pt.y * sy);
        ctx.stroke();
      }
      // 当前委托目标闪烁高亮圈（找人做任务零迷路！）
      if (this.cb.getQuestTargetPos) {
        const qt = this.cb.getQuestTargetPos();
        if (qt && typeof qt.x === "number" && typeof qt.y === "number") {
          const pulse = 5 + Math.sin(this.timeTick * 6) * 2.2;
          ctx.strokeStyle = "#ffe066";
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(qt.x * sx, qt.y * sy, pulse, 0, Math.PI * 2);
          ctx.stroke();
          ctx.fillStyle = "#ff4230";
          ctx.beginPath();
          ctx.arc(qt.x * sx, qt.y * sy, 2.6, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      ctx.fillStyle = "#ff4230";
      ctx.fillRect(this.player.x * sx - 3, this.player.y * sy - 3, 6, 6);
    }
  }

  window.TownMap3DEngine = TownMap3DEngine;
})();
