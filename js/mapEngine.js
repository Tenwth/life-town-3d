/**
 * 人生小镇 2.0 地图引擎 (TownMapEngine)
 * 2400x1650 四大片区 + 穿城清溪河与双石桥 + 动态车流 + 昼夜光影/路灯/灯笼 + 雨雪天气 + 座驾骑行/开车外观
 */
(function () {
  const WORLD_W = 2400;
  const WORLD_H = 1650;

  // 清溪河坐标带（东西横穿全镇）与两座石桥 X 范围
  const RIVER_TOP = 815;
  const RIVER_BOT = 925;
  const BRIDGES = [
    { x1: 580, x2: 710 },
    { x1: 1650, x2: 1780 }
  ];

  const SEASONS = [
    { name: "春", grass: "#94b872", grassAlt: "#89ad67", tree: "#5c9449", water: "#5f9fb8" },
    { name: "夏", grass: "#7ea85e", grassAlt: "#739c54", tree: "#3f7d3a", water: "#4f92b0" },
    { name: "秋", grass: "#b8a668", grassAlt: "#ab995c", tree: "#c47435", water: "#5c8fa3" },
    { name: "冬", grass: "#cad2cc", grassAlt: "#bec7c0", tree: "#6a7d78", water: "#779eb0" }
  ];

  const TIMES = [
    { name: "清晨", overlay: "rgba(255, 236, 200, 0.06)", night: 0 },
    { name: "正午", overlay: "rgba(255, 255, 245, 0.00)", night: 0 },
    { name: "黄昏", overlay: "rgba(235, 130, 55, 0.16)", night: 0.35 },
    { name: "夜晚", overlay: "rgba(18, 28, 52, 0.42)", night: 1 }
  ];

  function drawCharacterSprite(ctx, x, y, opts) {
    const {
      shirt = "#bf3b2b",
      hair = "#2c241e",
      skin = "#f3cfb3",
      age = 20,
      facing = "down",
      walkPhase = 0,
      isCat = false,
      aura = false,
      vehicle = "walk",
      scale = 1
    } = opts;

    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);

    // 如果开着小轿车，绘制代步小轿车！
    if (vehicle === "car" && !isCat) {
      const horiz = facing === "left" || facing === "right";
      ctx.fillStyle = "rgba(0,0,0,0.28)";
      ctx.beginPath();
      ctx.ellipse(0, 12, horiz ? 26 : 16, horiz ? 10 : 18, 0, 0, Math.PI * 2);
      ctx.fill();

      if (horiz) {
        const dir = facing === "right" ? 1 : -1;
        ctx.scale(dir, 1);
        ctx.fillStyle = shirt;
        ctx.fillRect(-24, -10, 48, 20);
        ctx.fillStyle = "#cde5f0";
        ctx.fillRect(-10, -8, 22, 12);
        ctx.fillStyle = "#222";
        ctx.fillRect(-18, 8, 9, 5);
        ctx.fillRect(9, 8, 9, 5);
        ctx.fillStyle = "#ffe580";
        ctx.fillRect(21, -6, 4, 5);
        ctx.fillRect(21, 2, 4, 5);
      } else {
        ctx.fillStyle = shirt;
        ctx.fillRect(-14, -22, 28, 42);
        ctx.fillStyle = "#cde5f0";
        ctx.fillRect(-10, -10, 20, 16);
        ctx.fillStyle = "#222";
        ctx.fillRect(-16, -15, 3, 9);
        ctx.fillRect(13, -15, 3, 9);
        ctx.fillRect(-16, 6, 3, 9);
        ctx.fillRect(13, 6, 3, 9);
        ctx.fillStyle = facing === "down" ? "#ffe580" : "#e34a3b";
        ctx.fillRect(-10, facing === "down" ? 17 : -22, 5, 3);
        ctx.fillRect(5, facing === "down" ? 17 : -22, 5, 3);
      }
      ctx.restore();
      return;
    }

    // 脚底阴影
    ctx.fillStyle = "rgba(0,0,0,0.22)";
    ctx.beginPath();
    ctx.ellipse(0, 14, isCat ? 11 : 13, 5, 0, 0, Math.PI * 2);
    ctx.fill();

    if (aura) {
      ctx.strokeStyle = "rgba(235, 185, 65, 0.72)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(0, 14, 18, 7, 0, 0, Math.PI * 2);
      ctx.stroke();
    }

    // 自行车 / 小电驴底座
    if ((vehicle === "bike" || vehicle === "ebike") && !isCat) {
      ctx.fillStyle = "#2b2b2b";
      ctx.fillRect(-14, 7, 8, 6);
      ctx.fillRect(6, 7, 8, 6);
      ctx.fillStyle = vehicle === "ebike" ? "#3b82a6" : "#555";
      ctx.fillRect(-11, 2, 22, 6);
      if (vehicle === "ebike") {
        ctx.fillStyle = "#ffe580";
        ctx.fillRect(facing === "left" ? -14 : 11, 0, 4, 4);
      }
    }

    const bob = Math.abs(Math.sin(walkPhase)) * (vehicle === "walk" ? 2.4 : 1.0);

    if (isCat) {
      ctx.translate(0, -bob);
      ctx.strokeStyle = "#c97428";
      ctx.lineWidth = 4;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(8, 5);
      ctx.quadraticCurveTo(16, -2 + Math.sin(walkPhase * 0.5) * 3, 13, -7);
      ctx.stroke();
      ctx.fillStyle = shirt;
      ctx.fillRect(-10, -2, 20, 13);
      ctx.fillStyle = "#fff4df";
      ctx.fillRect(-6, 3, 12, 7);
      ctx.fillStyle = shirt;
      ctx.fillRect(-9, -13, 18, 13);
      ctx.fillRect(-9, -17, 5, 5);
      ctx.fillRect(4, -17, 5, 5);
      ctx.fillStyle = "#221e1a";
      ctx.fillRect(-5, -8, 2.5, 2.5);
      ctx.fillRect(2.5, -8, 2.5, 2.5);
      ctx.fillStyle = "#d96a6a";
      ctx.fillRect(-1.5, -5, 3, 2);
      ctx.restore();
      return;
    }

    const isKid = age < 12;
    const isElder = age >= 58;
    const bodyScaleY = isKid ? 0.82 : 1;
    const actualHair = isElder ? "#d9d6cf" : hair;
    const legSwing = vehicle === "walk" ? Math.sin(walkPhase) * 3.2 : 0;

    ctx.translate(0, -bob - (vehicle === "walk" ? 0 : 4));
    ctx.scale(1, bodyScaleY);

    ctx.fillStyle = "#3b3a40";
    ctx.fillRect(-6, 6 + Math.max(0, legSwing), 5, 8);
    ctx.fillRect(1, 6 + Math.max(0, -legSwing), 5, 8);

    ctx.fillStyle = shirt;
    ctx.fillRect(-9, -7, 18, 15);
    ctx.fillStyle = isKid ? "#e8c456" : "rgba(255,255,255,0.28)";
    ctx.fillRect(-5, -7, 10, 3);

    ctx.fillStyle = shirt;
    ctx.fillRect(-12, -5 - legSwing * 0.5, 3.5, 10);
    ctx.fillRect(8.5, -5 + legSwing * 0.5, 3.5, 10);

    ctx.fillStyle = skin;
    ctx.fillRect(-8, -22, 16, 15);

    ctx.fillStyle = actualHair;
    ctx.fillRect(-9, -25, 18, 7);
    if (facing === "up") {
      ctx.fillRect(-9, -22, 18, 12);
    } else {
      ctx.fillRect(-9, -22, 3, 8);
      ctx.fillRect(6, -22, 3, 8);
      const ex = facing === "left" ? -2 : facing === "right" ? 2 : 0;
      ctx.fillStyle = "#1f1b18";
      ctx.fillRect(-5 + ex, -15, 2.5, 3);
      ctx.fillRect(2.5 + ex, -15, 2.5, 3);
      ctx.fillStyle = "rgba(218, 110, 100, 0.35)";
      ctx.fillRect(-7 + ex, -12, 2.5, 1.8);
      ctx.fillRect(4.5 + ex, -12, 2.5, 1.8);
    }

    ctx.restore();
  }

  class TownMapEngine {
    constructor(canvas, callbacks) {
      this.canvas = canvas;
      this.ctx = canvas.getContext("2d");
      this.cb = callbacks || {};

      this.keys = new Set();
      this.touchDir = null;
      this.running = false;
      this.paused = false;
      this.lastTs = 0;

      this.player = {
        x: 230,
        y: 345,
        speed: 175,
        facing: "down",
        walkPhase: 0,
        shirt: "#bf3b2b",
        vehicle: "walk",
        targetX: null,
        targetY: null,
        pendingInteract: null,
        walkedSinceEncounter: 0
      };

      this.cam = { x: 0, y: 0 };
      this.buildings = window.TOWN_DATA.BUILDINGS;
      this.npcs = [];
      this.cars = this.createTraffic();
      this.trees = this.generateTrees();
      this.lamps = this.generateLamps();
      this.benches = [
        { x: 420, y: 782 }, { x: 840, y: 782 }, { x: 1320, y: 782 },
        { x: 1880, y: 782 }, { x: 830, y: 956 }, { x: 1360, y: 956 }
      ];
      this.riverFish = [
        { x: 960, y: 860, dir: 1, spd: 22 },
        { x: 1120, y: 888, dir: -1, spd: 18 },
        { x: 780, y: 848, dir: 1, spd: 26 },
        { x: 1450, y: 874, dir: -1, spd: 20 }
      ];
      this.flowers = this.generateFlowers();
      this.rainDrops = this.generateWeatherParticles();
      this.dustParticles = [];
      this.ambientParticles = this.generateAmbientParticles();
      this.pickups = [];
      this.dustCooldown = 0;

      // 离屏 2D 动态光影图层（黄昏/夜晚用 destination-out 挖出真实温暖灯洞！）
      this.lightCanvas = document.createElement("canvas");
      this.lightCanvas.width = this.canvas.width;
      this.lightCanvas.height = this.canvas.height;
      this.lightCtx = this.lightCanvas.getContext("2d");

      this.floaters = [];
      this.clickRipple = null;
      this.nearestTarget = null;
      this.seasonIndex = 0;
      this.timeIndex = 0; // 0清晨 1正午 2黄昏 3夜晚
      this.weather = "clear"; // clear | rain | snow
      this.timeTick = 0;
      this.lastDistrict = "";

      this.initNpcs();
      this.bindInput();
    }

    initNpcs() {
      this.npcs = window.TOWN_DATA.NPCS.map((cfg) => ({
        cfg,
        id: cfg.id,
        x: cfg.homeX,
        y: cfg.homeY,
        tx: cfg.homeX,
        ty: cfg.homeY,
        facing: "down",
        walkPhase: Math.random() * 6,
        waitTimer: 1 + Math.random() * 3,
        barkText: "",
        barkTimer: 2 + Math.random() * 6
      }));
    }

    createTraffic() {
      // 主干道上流动的小汽车、出租车与公交车
      return [
        { x: 200, y: 342, dir: 1, speed: 120, color: "#d9a42e", w: 46, h: 22, label: "TAXI" },
        { x: 1400, y: 374, dir: -1, speed: 95, color: "#4e8a73", w: 68, h: 24, label: "BUS" },
        { x: 900, y: 342, dir: 1, speed: 135, color: "#c94c3d", w: 44, h: 20, label: "" },
        { x: 400, y: 1308, dir: 1, speed: 115, color: "#4b7499", w: 46, h: 22, label: "" },
        { x: 1850, y: 1340, dir: -1, speed: 130, color: "#d9a42e", w: 46, h: 22, label: "TAXI" }
      ];
    }

    generateTrees() {
      const pts = [
        [75, 95], [365, 110], [640, 110], [820, 120], [1250, 110], [1740, 110], [2260, 130],
        [75, 430], [430, 500], [820, 480], [1310, 500], [1560, 520], [2260, 500],
        [160, 745], [460, 745], [820, 745], [1340, 745], [1900, 745], [2200, 745],
        [140, 995], [460, 995], [820, 995], [1300, 995], [1860, 995], [2220, 995],
        [95, 1460], [540, 1480], [1040, 1460], [1580, 1480], [2180, 1460]
      ];
      return pts.map(([x, y], i) => ({ x, y, r: 22 + (i % 3) * 5 }));
    }

    generateLamps() {
      const list = [];
      for (let x = 220; x <= 2180; x += 320) {
        list.push({ x, y: 306 });
        list.push({ x, y: 1272 });
      }
      list.push({ x: 645, y: 805 }, { x: 1715, y: 805 });
      return list;
    }

    generateFlowers() {
      const list = [];
      const colors = ["#f2d36b", "#e88a8a", "#ffffff", "#a3c6e8"];
      for (let i = 0; i < 110; i++) {
        const x = 60 + ((i * 317) % (WORLD_W - 120));
        const y = 60 + ((i * 223) % (WORLD_H - 120));
        if (y > RIVER_TOP - 20 && y < RIVER_BOT + 20) continue;
        list.push({ x, y, color: colors[i % colors.length] });
      }
      return list;
    }

    generateWeatherParticles() {
      const arr = [];
      for (let i = 0; i < 95; i++) {
        arr.push({
          x: Math.random() * 1100,
          y: Math.random() * 680,
          spd: 240 + Math.random() * 160,
          size: 1.5 + Math.random() * 2
        });
      }
      return arr;
    }

    generateAmbientParticles() {
      const arr = [];
      for (let i = 0; i < 42; i++) {
        arr.push({
          x: Math.random() * WORLD_W,
          y: Math.random() * WORLD_H,
          phase: Math.random() * Math.PI * 2,
          spd: 14 + Math.random() * 18
        });
      }
      return arr;
    }

    spawnYearlyPickups() {
      const pool = (window.TOWN_EXT && window.TOWN_EXT.GROUND_SPAWNS) || [];
      if (!pool.length) return;
      this.pickups = [];
      const spots = [
        [360, 420], [820, 750], [1220, 760], [1480, 755], [1860, 755],
        [480, 1020], [860, 1010], [1340, 1020], [1840, 1015], [760, 260],
        [1760, 390], [2180, 980]
      ];
      const chosenSpots = spots.sort(() => Math.random() - 0.5).slice(0, 7);
      chosenSpots.forEach(([x, y], idx) => {
        const def = pool[Math.floor(Math.random() * pool.length)];
        this.pickups.push({
          id: "pk_" + Date.now() + "_" + idx,
          x: x + (Math.random() - 0.5) * 30,
          y: y + (Math.random() - 0.5) * 20,
          def,
          phase: Math.random() * 6
        });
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

    resetPlayer(shirtColor) {
      this.player.x = 230;
      this.player.y = 355;
      this.player.facing = "down";
      this.player.shirt = shirtColor || "#bf3b2b";
      this.player.vehicle = "walk";
      this.player.speed = 175;
      this.player.targetX = null;
      this.player.targetY = null;
      this.player.pendingInteract = null;
      this.player.walkedSinceEncounter = 0;
      this.floaters = [];
      this.seasonIndex = 0;
      this.timeIndex = 0;
      this.weather = "clear";
      this.dustParticles = [];
      this.initNpcs();
      this.applyNpcSchedules();
      this.spawnYearlyPickups();
    }

    setVehicle(vehicleId) {
      const v = window.TOWN_DATA.VEHICLES.find((x) => x.id === vehicleId) || window.TOWN_DATA.VEHICLES[0];
      this.player.vehicle = v.id;
      this.player.speed = v.speed;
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
      return {
        season: SEASONS[this.seasonIndex],
        time: TIMES[this.timeIndex],
        weather: this.weather
      };
    }

    advanceTimeOfDay() {
      this.timeIndex = (this.timeIndex + 1) % TIMES.length;
      this.applyNpcSchedules();
      return TIMES[this.timeIndex];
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

    addFloater(text, color = "#257a4c", worldX, worldY) {
      this.floaters.push({
        text, color,
        x: worldX != null ? worldX : this.player.x,
        y: (worldY != null ? worldY : this.player.y) - 30,
        life: 1.6
      });
    }

    bindInput() {
      window.addEventListener("keydown", (e) => {
        if (!this.running) return;
        const tag = e.target && e.target.tagName;
        if (tag === "INPUT" || tag === "TEXTAREA") return;

        if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "KeyW", "KeyA", "KeyS", "KeyD"].includes(e.code)) {
          this.keys.add(e.code);
          this.player.targetX = null;
          this.player.targetY = null;
          this.player.pendingInteract = null;
          if (!this.paused) e.preventDefault();
        }
        if ((e.code === "KeyE" || e.code === "Space") && !this.paused) {
          e.preventDefault();
          this.triggerNearestInteraction();
        }
      });

      window.addEventListener("keyup", (e) => {
        this.keys.delete(e.code);
      });

      this.canvas.addEventListener("click", (e) => {
        if (!this.running || this.paused) return;
        const rect = this.canvas.getBoundingClientRect();
        const sx = (e.clientX - rect.left) * (this.canvas.width / rect.width);
        const sy = (e.clientY - rect.top) * (this.canvas.height / rect.height);
        const wx = sx + this.cam.x;
        const wy = sy + this.cam.y;

        // 点 NPC
        for (const npc of this.npcs) {
          if (Math.hypot(wx - npc.x, wy - npc.y) <= 34) {
            if (Math.hypot(this.player.x - npc.x, this.player.y - npc.y) <= 78) {
              this.cb.onInteract && this.cb.onInteract({ type: "npc", target: npc });
            } else {
              this.player.targetX = npc.x;
              this.player.targetY = npc.y + 34;
              this.player.pendingInteract = { type: "npc", target: npc };
              this.clickRipple = { x: npc.x, y: npc.y, life: 0.45 };
            }
            return;
          }
        }

        // 点建筑
        for (const b of this.buildings) {
          if (wx >= b.x && wx <= b.x + b.w && wy >= b.y && wy <= b.y + b.h + 26) {
            if (Math.hypot(this.player.x - b.doorX, this.player.y - b.doorY) <= 84) {
              this.cb.onInteract && this.cb.onInteract({ type: "building", target: b });
            } else {
              this.player.targetX = b.doorX;
              this.player.targetY = b.doorY + 10;
              this.player.pendingInteract = { type: "building", target: b };
              this.clickRipple = { x: b.doorX, y: b.doorY, life: 0.45 };
            }
            return;
          }
        }

        // 点地面寻路
        this.player.targetX = Math.max(30, Math.min(WORLD_W - 30, wx));
        this.player.targetY = Math.max(40, Math.min(WORLD_H - 30, wy));
        this.player.pendingInteract = null;
        this.clickRipple = { x: this.player.targetX, y: this.player.targetY, life: 0.45 };
      });
    }

    setTouchDir(dir) {
      this.touchDir = dir;
      if (dir) {
        this.player.targetX = null;
        this.player.targetY = null;
      }
    }

    triggerNearestInteraction() {
      if (this.nearestTarget && this.cb.onInteract) {
        this.cb.onInteract(this.nearestTarget);
      }
    }

    start() {
      if (this.running) return;
      this.running = true;
      this.lastTs = performance.now();
      const loop = (ts) => {
        if (!this.running) return;
        const dt = Math.min(0.05, (ts - this.lastTs) / 1000);
        this.lastTs = ts;
        this.update(dt);
        this.render();
        requestAnimationFrame(loop);
      };
      requestAnimationFrame(loop);
    }

    stop() {
      this.running = false;
    }

    isBlocked(nx, ny) {
      const r = 13;
      // 1. 清溪河不可涉水（除非在两座石拱桥上）
      if (ny + r > RIVER_TOP && ny - r < RIVER_BOT) {
        const onBridge = BRIDGES.some((br) => nx > br.x1 + 10 && nx < br.x2 - 10);
        if (!onBridge) return true;
      }

      // 2. 建筑物实体碰撞
      for (const b of this.buildings) {
        if (b.isDock) continue;
        if (nx + r > b.x + 6 && nx - r < b.x + b.w - 6 && ny + r > b.y + 34 && ny - r < b.y + b.h - 4) {
          return true;
        }
      }
      return false;
    }

    update(dt) {
      this.timeTick += dt;

      // 车流持续移动
      for (const car of this.cars) {
        car.x += car.dir * car.speed * dt;
        if (car.dir > 0 && car.x > WORLD_W + 90) car.x = -90;
        if (car.dir < 0 && car.x < -90) car.x = WORLD_W + 90;
      }

      // 河中游鱼缓缓巡游
      for (const f of this.riverFish) {
        f.x += f.dir * f.spd * dt;
        if (f.x > WORLD_W - 100) f.dir = -1;
        if (f.x < 100) f.dir = 1;
      }

      // 雨雪粒子
      if (this.weather !== "clear") {
        for (const p of this.rainDrops) {
          const factor = this.weather === "snow" ? 0.22 : 1.0;
          p.y += p.spd * factor * dt;
          p.x -= (this.weather === "snow" ? Math.sin(this.timeTick + p.y * 0.02) * 20 : 55) * dt;
          if (p.y > this.canvas.height) { p.y = -8; p.x = Math.random() * this.canvas.width; }
          if (p.x < 0) p.x = this.canvas.width;
        }
      }

      if (!this.paused) {
        this.updatePlayer(dt);
        this.updateNpcs(dt);
        this.findNearestTarget();
      }

      for (let i = this.floaters.length - 1; i >= 0; i--) {
        this.floaters[i].y -= 28 * dt;
        this.floaters[i].life -= dt;
        if (this.floaters[i].life <= 0) this.floaters.splice(i, 1);
      }
      for (let i = this.dustParticles.length - 1; i >= 0; i--) {
        this.dustParticles[i].life -= dt;
        this.dustParticles[i].r += dt * 3;
        if (this.dustParticles[i].life <= 0) this.dustParticles.splice(i, 1);
      }
      for (const a of this.ambientParticles) {
        a.phase += dt * 2.2;
        if (this.seasonIndex === 0 || this.seasonIndex === 2) {
          a.x += Math.sin(a.phase) * 14 * dt;
          a.y += a.spd * dt;
          if (a.y > WORLD_H) { a.y = -10; a.x = Math.random() * WORLD_W; }
        } else if (this.seasonIndex === 1) {
          a.x += Math.cos(a.phase) * 10 * dt;
          a.y += Math.sin(a.phase * 1.3) * 8 * dt;
        }
      }
      if (this.clickRipple) {
        this.clickRipple.life -= dt;
        if (this.clickRipple.life <= 0) this.clickRipple = null;
      }

      const targetCamX = Math.max(0, Math.min(WORLD_W - this.canvas.width, this.player.x - this.canvas.width / 2));
      const targetCamY = Math.max(0, Math.min(WORLD_H - this.canvas.height, this.player.y - this.canvas.height / 2));
      this.cam.x += (targetCamX - this.cam.x) * Math.min(1, dt * 8);
      this.cam.y += (targetCamY - this.cam.y) * Math.min(1, dt * 8);
    }

    updatePlayer(dt) {
      let dx = 0;
      let dy = 0;
      if (this.keys.has("KeyW") || this.keys.has("ArrowUp") || this.touchDir === "up") dy -= 1;
      if (this.keys.has("KeyS") || this.keys.has("ArrowDown") || this.touchDir === "down") dy += 1;
      if (this.keys.has("KeyA") || this.keys.has("ArrowLeft") || this.touchDir === "left") dx -= 1;
      if (this.keys.has("KeyD") || this.keys.has("ArrowRight") || this.touchDir === "right") dx += 1;

      if (dx === 0 && dy === 0 && this.player.targetX != null) {
        const vx = this.player.targetX - this.player.x;
        const vy = this.player.targetY - this.player.y;
        const dist = Math.hypot(vx, vy);
        if (dist < 12) {
          this.player.targetX = null;
          this.player.targetY = null;
          if (this.player.pendingInteract && this.cb.onInteract) {
            const act = this.player.pendingInteract;
            this.player.pendingInteract = null;
            this.cb.onInteract(act);
          }
        } else {
          dx = vx / dist;
          dy = vy / dist;
        }
      }

      if (dx !== 0 || dy !== 0) {
        const len = Math.hypot(dx, dy);
        dx /= len;
        dy /= len;

        this.player.facing = Math.abs(dx) > Math.abs(dy)
          ? (dx > 0 ? "right" : "left")
          : (dy > 0 ? "down" : "up");

        const stepDist = this.player.speed * dt;
        const nx = Math.max(28, Math.min(WORLD_W - 28, this.player.x + dx * stepDist));
        const ny = Math.max(36, Math.min(WORLD_H - 28, this.player.y + dy * stepDist));

        let moved = 0;
        if (!this.isBlocked(nx, this.player.y)) { moved += Math.abs(nx - this.player.x); this.player.x = nx; }
        if (!this.isBlocked(this.player.x, ny)) { moved += Math.abs(ny - this.player.y); this.player.y = ny; }

        if (moved < 0.2 && this.player.targetX != null) {
          // 如果点击寻路撞到河或墙，温和停止，提示走桥
          this.player.targetX = null;
          this.player.targetY = null;
          this.player.pendingInteract = null;
        }

        this.player.walkPhase += dt * 11;
        this.player.walkedSinceEncounter += moved;

        // 脚底/车轮微尘粒子
        this.dustCooldown -= dt;
        if (moved > 0.3 && this.dustCooldown <= 0) {
          this.dustCooldown = this.player.vehicle === "walk" ? 0.18 : 0.08;
          this.dustParticles.push({
            x: this.player.x + (Math.random() - 0.5) * 10,
            y: this.player.y + 13,
            r: this.player.vehicle === "walk" ? 3 : 4.5,
            life: 0.45
          });
        }

        // 检查地面闪光拾取物
        for (let i = this.pickups.length - 1; i >= 0; i--) {
          const pk = this.pickups[i];
          if (Math.hypot(this.player.x - pk.x, this.player.y - pk.y) < 30) {
            this.pickups.splice(i, 1);
            if (this.cb.onPickup) this.cb.onPickup(pk.def);
          }
        }

        // 片区切换通知
        const distNow = this.getDistrict(this.player.x, this.player.y);
        if (distNow !== this.lastDistrict) {
          this.lastDistrict = distNow;
          this.cb.onDistrictChange && this.cb.onDistrictChange(distNow);
        }

        // 行走一定距离后有概率触发街头突发事件
        if (this.player.walkedSinceEncounter > 1650 && !this.player.pendingInteract) {
          this.player.walkedSinceEncounter = 0;
          if (this.cb.onStreetEncounter) this.cb.onStreetEncounter();
        }
      } else {
        this.player.walkPhase = 0;
      }
    }

    updateNpcs(dt) {
      for (const npc of this.npcs) {
        npc.barkTimer -= dt;
        if (npc.barkTimer <= 0) {
          if (npc.barkText) {
            npc.barkText = "";
            npc.barkTimer = 4 + Math.random() * 6;
          } else {
            const barks = npc.cfg.barks || [];
            npc.barkText = barks[Math.floor(Math.random() * barks.length)] || "";
            npc.barkTimer = 3.2;
          }
        }

        const dPlayer = Math.hypot(this.player.x - npc.x, this.player.y - npc.y);
        if (dPlayer < 68) {
          npc.walkPhase = 0;
          npc.facing = Math.abs(this.player.x - npc.x) > Math.abs(this.player.y - npc.y)
            ? (this.player.x > npc.x ? "right" : "left")
            : (this.player.y > npc.y ? "down" : "up");
          continue;
        }

        const dist = Math.hypot(npc.tx - npc.x, npc.ty - npc.y);
        if (dist < 6) {
          npc.walkPhase = 0;
          npc.waitTimer -= dt;
          if (npc.waitTimer <= 0) {
            const angle = Math.random() * Math.PI * 2;
            const rad = Math.random() * npc.cfg.patrolR;
            const ax = npc.anchorX != null ? npc.anchorX : npc.cfg.homeX;
            const ay = npc.anchorY != null ? npc.anchorY : npc.cfg.homeY;
            const candX = Math.max(50, Math.min(WORLD_W - 50, ax + Math.cos(angle) * rad));
            const candY = Math.max(60, Math.min(WORLD_H - 50, ay + Math.sin(angle) * rad));
            if (!this.isBlocked(candX, candY)) {
              npc.tx = candX;
              npc.ty = candY;
            }
            npc.waitTimer = 1.6 + Math.random() * 3.2;
          }
        } else {
          const spd = npc.cfg.id === "npc_rider" ? 95 : npc.cfg.isCat ? 60 : 50;
          const vx = (npc.tx - npc.x) / dist;
          const vy = (npc.ty - npc.y) / dist;
          const nx = npc.x + vx * spd * dt;
          const ny = npc.y + vy * spd * dt;
          if (!this.isBlocked(nx, ny)) {
            npc.x = nx;
            npc.y = ny;
            npc.walkPhase += dt * 7;
            npc.facing = Math.abs(vx) > Math.abs(vy) ? (vx > 0 ? "right" : "left") : (vy > 0 ? "down" : "up");
          } else {
            npc.tx = npc.x;
            npc.ty = npc.y;
          }
        }
      }
    }

    findNearestTarget() {
      let best = null;
      let bestDist = 76;

      for (const npc of this.npcs) {
        const d = Math.hypot(this.player.x - npc.x, this.player.y - npc.y);
        if (d < bestDist) {
          bestDist = d;
          best = { type: "npc", target: npc, label: `和 ${npc.cfg.name}（${npc.cfg.role}）对话` };
        }
      }

      for (const b of this.buildings) {
        const d = Math.hypot(this.player.x - b.doorX, this.player.y - b.doorY);
        if (d < bestDist + 14) {
          bestDist = d;
          best = { type: "building", target: b, label: `进入 ${b.name}（${b.sub}）` };
        }
      }

      const prevKey = this.nearestTarget ? this.nearestTarget.label : "";
      const nextKey = best ? best.label : "";
      this.nearestTarget = best;
      if (prevKey !== nextKey && this.cb.onPromptChange) {
        this.cb.onPromptChange(best);
      }
    }

    // ==================== 渲染 2400x1650 大地图 ====================
    render() {
      const ctx = this.ctx;
      const season = SEASONS[this.seasonIndex];
      const timeMeta = TIMES[this.timeIndex];
      const isNight = timeMeta.night >= 0.35;
      const pState = this.cb.getPlayerState
        ? this.cb.getPlayerState()
        : { age: 18, name: "我", aura: false, house: "rent" };

      ctx.save();
      ctx.fillStyle = season.grass;
      ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);

      ctx.translate(-Math.round(this.cam.x), -Math.round(this.cam.y));

      // 1. 草地纹理
      ctx.fillStyle = season.grassAlt;
      const startGX = Math.floor(this.cam.x / 64) * 64;
      const endGX = Math.min(WORLD_W, this.cam.x + this.canvas.width + 64);
      const startGY = Math.floor(this.cam.y / 64) * 64;
      const endGY = Math.min(WORLD_H, this.cam.y + this.canvas.height + 64);
      for (let gx = startGX; gx < endGX; gx += 64) {
        for (let gy = startGY; gy < endGY; gy += 64) {
          if (((gx + gy) / 64) % 2 === 0) ctx.fillRect(gx, gy, 32, 32);
        }
      }

      // 2. 柏油主干道 + 人行道 + 虚线
      // 北大道 y=310~398；南大道 y=1278~1366
      this.drawAsphaltRoad(ctx, 0, 314, WORLD_W, 84, true);
      this.drawAsphaltRoad(ctx, 0, 1280, WORLD_W, 84, true);
      // 纵向连接大道（西桥道 x=605~685，东桥道 x=1675~1755）
      this.drawAsphaltRoad(ctx, 605, 100, 80, 1460, false);
      this.drawAsphaltRoad(ctx, 1675, 100, 80, 1460, false);

      // 十字路口斑马线（真实街景细节）
      ctx.fillStyle = "rgba(250, 246, 236, 0.72)";
      const crossings = [
        [585, 326, 14, 60], [691, 326, 14, 60],
        [1655, 326, 14, 60], [1761, 326, 14, 60],
        [585, 1292, 14, 60], [691, 1292, 14, 60],
        [1655, 1292, 14, 60], [1761, 1292, 14, 60]
      ];
      for (const [cx, cy, cw, ch] of crossings) {
        for (let sy = cy; sy < cy + ch; sy += 10) {
          ctx.fillRect(cx, sy, cw, 5);
        }
      }
      // 社区石板支路
      ctx.fillStyle = "#d9cdb6";
      ctx.fillRect(195, 255, 70, 370);
      ctx.fillRect(1000, 260, 75, 480);
      ctx.fillRect(1000, 1020, 75, 270);
      ctx.fillRect(1990, 270, 72, 360);
      ctx.fillRect(255, 1220, 75, 70);
      ctx.fillRect(1460, 1220, 75, 70);
      ctx.fillRect(1990, 1220, 75, 70);

      // 3. 穿城清溪河
      ctx.fillStyle = "#c7bca6"; // 河岸石堤
      ctx.fillRect(0, RIVER_TOP - 10, WORLD_W, RIVER_BOT - RIVER_TOP + 20);
      ctx.fillStyle = season.water;
      ctx.fillRect(0, RIVER_TOP, WORLD_W, RIVER_BOT - RIVER_TOP);

      // 河面动态波光与水下游鱼剪影
      for (const f of this.riverFish) {
        ctx.fillStyle = "rgba(26, 62, 78, 0.35)";
        ctx.beginPath();
        ctx.ellipse(f.x, f.y, 10, 4, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.moveTo(f.x - f.dir * 9, f.y);
        ctx.lineTo(f.x - f.dir * 16, f.y - 4);
        ctx.lineTo(f.x - f.dir * 16, f.y + 4);
        ctx.closePath();
        ctx.fill();
      }
      ctx.strokeStyle = "rgba(255,255,255,0.34)";
      ctx.lineWidth = 2;
      for (let rx = 40; rx < WORLD_W; rx += 95) {
        const shift = (this.timeTick * 26 + rx) % WORLD_W;
        const wy = RIVER_TOP + 22 + ((rx * 7) % 66);
        ctx.beginPath();
        ctx.moveTo(shift, wy);
        ctx.lineTo(shift + 24, wy);
        ctx.stroke();
      }

      // 河畔木长椅
      for (const bn of this.benches) {
        ctx.fillStyle = "rgba(0,0,0,0.16)";
        ctx.fillRect(bn.x - 16, bn.y + 4, 34, 8);
        ctx.fillStyle = "#8a5f3b";
        ctx.fillRect(bn.x - 18, bn.y - 4, 36, 10);
        ctx.fillStyle = "#5c3d23";
        ctx.fillRect(bn.x - 18, bn.y - 7, 36, 3);
      }

      // 两座石拱桥
      for (const br of BRIDGES) {
        ctx.fillStyle = "#d4c8b2";
        ctx.fillRect(br.x1, RIVER_TOP - 14, br.x2 - br.x1, RIVER_BOT - RIVER_TOP + 28);
        ctx.fillStyle = "#918571";
        ctx.fillRect(br.x1, RIVER_TOP - 14, 10, RIVER_BOT - RIVER_TOP + 28);
        ctx.fillRect(br.x2 - 10, RIVER_TOP - 14, 10, RIVER_BOT - RIVER_TOP + 28);
        // 桥面斑马纹理
        ctx.strokeStyle = "#b5a891";
        ctx.lineWidth = 2;
        for (let by = RIVER_TOP; by <= RIVER_BOT; by += 18) {
          ctx.beginPath();
          ctx.moveTo(br.x1 + 10, by);
          ctx.lineTo(br.x2 - 10, by);
          ctx.stroke();
        }
      }

      // 小野花
      for (const fl of this.flowers) {
        ctx.fillStyle = fl.color;
        ctx.fillRect(fl.x, fl.y, 4, 4);
      }

      // 地面可拾取闪光物品
      for (const pk of this.pickups) {
        const pulse = 0.5 + 0.5 * Math.sin(this.timeTick * 5 + pk.phase);
        ctx.save();
        ctx.fillStyle = "rgba(255, 240, 150, " + (0.25 + pulse * 0.35).toFixed(2) + ")";
        ctx.beginPath();
        ctx.arc(pk.x, pk.y, 12 + pulse * 4, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = pk.def.color || "#e3b23c";
        ctx.beginPath();
        ctx.arc(pk.x, pk.y, 5.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = "#fff";
        ctx.lineWidth = 1.5;
        ctx.stroke();
        ctx.restore();
      }

      // 脚底扬尘粒子
      for (const d of this.dustParticles) {
        ctx.fillStyle = `rgba(235, 224, 200, ${(d.life * 1.2).toFixed(2)})`;
        ctx.beginPath();
        ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2);
        ctx.fill();
      }

      // 点击水波纹
      if (this.clickRipple) {
        ctx.strokeStyle = "rgba(191, 59, 43, 0.78)";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(this.clickRipple.x, this.clickRipple.y, (0.45 - this.clickRipple.life) * 44 + 6, 0, Math.PI * 2);
        ctx.stroke();
      }

      // 4. 纵深排序渲染：建筑、树木、车辆、NPC、玩家、路灯
      const drawables = [];
      for (const b of this.buildings) {
        drawables.push({
          y: b.isDock ? b.y : b.y + b.h,
          draw: () => this.drawBuilding(ctx, b, isNight, pState.house)
        });
      }
      for (const t of this.trees) {
        drawables.push({ y: t.y + 16, draw: () => this.drawTree(ctx, t, season.tree) });
      }
      for (const car of this.cars) {
        drawables.push({ y: car.y + 8, draw: () => this.drawTrafficCar(ctx, car, isNight) });
      }
      for (const lp of this.lamps) {
        drawables.push({ y: lp.y, draw: () => this.drawLamp(ctx, lp, isNight) });
      }
      for (const npc of this.npcs) {
        drawables.push({ y: npc.y, draw: () => this.drawNpc(ctx, npc) });
      }
      drawables.push({
        y: this.player.y,
        draw: () => {
          drawCharacterSprite(ctx, this.player.x, this.player.y, {
            shirt: this.player.shirt,
            age: pState.age,
            facing: this.player.facing,
            walkPhase: this.player.walkPhase,
            aura: pState.aura,
            vehicle: this.player.vehicle
          });
          this.drawNameTag(ctx, this.player.x, this.player.y + 24, pState.name, "#bf3b2b");
        }
      });

      drawables.sort((a, b) => a.y - b.y);
      drawables.forEach((d) => d.draw());

      // NPC 气泡、四季生态粒子与属性飘字
      for (const npc of this.npcs) {
        if (npc.barkText) this.drawSpeechBubble(ctx, npc.x, npc.y - 38, npc.barkText);
      }

      // 春季花瓣 / 夏夜萤火虫 / 秋季银杏叶
      if (this.seasonIndex === 0 || this.seasonIndex === 2) {
        ctx.fillStyle = this.seasonIndex === 0 ? "rgba(248, 185, 200, 0.85)" : "rgba(222, 160, 48, 0.85)";
        for (const a of this.ambientParticles) {
          ctx.fillRect(a.x, a.y, 5, 3);
        }
      } else if (this.seasonIndex === 1 && isNight) {
        for (const a of this.ambientParticles) {
          const glow = 0.4 + 0.6 * Math.abs(Math.sin(a.phase));
          ctx.fillStyle = `rgba(220, 255, 130, ${glow.toFixed(2)})`;
          ctx.beginPath();
          ctx.arc(a.x, a.y, 2.8, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      for (const f of this.floaters) {
        ctx.save();
        ctx.globalAlpha = Math.min(1, f.life);
        ctx.font = '700 14px "Microsoft YaHei", sans-serif';
        ctx.textAlign = "center";
        ctx.fillStyle = "#faf6ec";
        ctx.fillText(f.text, f.x + 1, f.y + 1);
        ctx.fillStyle = f.color;
        ctx.fillText(f.text, f.x, f.y);
        ctx.restore();
      }

      ctx.restore();

      // 5. 多层离屏动态夜灯光影（destination-out 挖出真实路灯/屋窗/主角光晕！）
      if (timeMeta.night > 0) {
        this.renderDynamicLighting(ctx, timeMeta);
      } else if (timeMeta.overlay) {
        ctx.fillStyle = timeMeta.overlay;
        ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
      }

      // 6. 雨雪天气粒子
      if (this.weather === "rain") {
        ctx.strokeStyle = "rgba(210, 232, 250, 0.55)";
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        for (const p of this.rainDrops) {
          ctx.moveTo(p.x, p.y);
          ctx.lineTo(p.x - 4, p.y + 12);
        }
        ctx.stroke();
      } else if (this.weather === "snow") {
        ctx.fillStyle = "rgba(255, 255, 255, 0.85)";
        for (const p of this.rainDrops) {
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // 7. 左上角片区牌 + 右下角大地图雷达
      this.drawDistrictBadge(ctx, this.getDistrict(this.player.x, this.player.y));
      this.drawMiniMap(ctx);
    }

    drawAsphaltRoad(ctx, x, y, w, h, horizontal) {
      ctx.fillStyle = "#c8bea8"; // 人行道边缘
      ctx.fillRect(x, y, w, h);
      ctx.fillStyle = "#6c6b69"; // 柏油路面
      if (horizontal) ctx.fillRect(x, y + 8, w, h - 16);
      else ctx.fillRect(x + 8, y, w - 16, h);

      // 道路中间虚线
      ctx.strokeStyle = "#e6d89e";
      ctx.lineWidth = 2;
      ctx.setLineDash([14, 14]);
      ctx.beginPath();
      if (horizontal) {
        ctx.moveTo(x, y + h / 2);
        ctx.lineTo(x + w, y + h / 2);
      } else {
        ctx.moveTo(x + w / 2, y);
        ctx.lineTo(x + w / 2, y + h);
      }
      ctx.stroke();
      ctx.setLineDash([]);
    }

    drawTrafficCar(ctx, car, isNight) {
      ctx.save();
      ctx.translate(car.x, car.y);
      ctx.fillStyle = "rgba(0,0,0,0.22)";
      ctx.fillRect(-car.w / 2 + 2, -car.h / 2 + 4, car.w, car.h);
      ctx.fillStyle = car.color;
      ctx.fillRect(-car.w / 2, -car.h / 2, car.w, car.h);
      ctx.fillStyle = "#cde3ed";
      ctx.fillRect(-car.w / 4, -car.h / 2 + 3, car.w / 2, car.h - 6);

      if (isNight) {
        // 夜间车头光锥
        ctx.fillStyle = "rgba(255, 240, 170, 0.28)";
        ctx.beginPath();
        const fx = car.dir > 0 ? car.w / 2 : -car.w / 2;
        ctx.moveTo(fx, -6);
        ctx.lineTo(fx + car.dir * 52, -18);
        ctx.lineTo(fx + car.dir * 52, 18);
        ctx.lineTo(fx, 6);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
    }

    drawLamp(ctx, lp, isNight) {
      ctx.fillStyle = "#47433d";
      ctx.fillRect(lp.x - 2, lp.y - 34, 4, 34);
      ctx.fillStyle = isNight ? "#ffe28a" : "#c7c0b0";
      ctx.beginPath();
      ctx.arc(lp.x, lp.y - 36, 5, 0, Math.PI * 2);
      ctx.fill();

      if (isNight) {
        const g = ctx.createRadialGradient(lp.x, lp.y - 34, 4, lp.x, lp.y - 34, 62);
        g.addColorStop(0, "rgba(255, 224, 130, 0.36)");
        g.addColorStop(1, "rgba(255, 224, 130, 0)");
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(lp.x, lp.y - 34, 62, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    drawBuilding(ctx, b, isNight, playerHouse) {
      if (b.isDock) {
        // 河边木头钓鱼栈道
        ctx.fillStyle = "#9c754d";
        ctx.fillRect(b.x, b.y, b.w, b.h);
        ctx.strokeStyle = "#6e4e2e";
        ctx.lineWidth = 2;
        ctx.strokeRect(b.x, b.y, b.w, b.h);
        for (let px = b.x + 16; px < b.x + b.w; px += 18) {
          ctx.beginPath();
          ctx.moveTo(px, b.y);
          ctx.lineTo(px, b.y + b.h);
          ctx.stroke();
        }
        // 伸入水中的小木台
        ctx.fillStyle = "#8c6640";
        ctx.fillRect(b.doorX - 32, b.y + b.h, 64, 46);
        ctx.strokeRect(b.doorX - 32, b.y + b.h, 64, 46);
        this.drawSignboard(ctx, b.doorX, b.y + 20, b.name);
        return;
      }

      // 自家房子随购房等级升级外观！
      let roofColor = b.roof;
      let wallColor = b.wall;
      let displayName = b.name;
      if (b.id === "home") {
        if (playerHouse === "apt") { roofColor = "#2f6b56"; wallColor = "#faf5eb"; displayName = "自家电梯两居"; }
        if (playerHouse === "villa") { roofColor = "#b57d24"; wallColor = "#fffaf0"; displayName = "自家景观大平层"; }
      }

      ctx.fillStyle = "rgba(0,0,0,0.18)";
      ctx.fillRect(b.x + 8, b.y + 42, b.w, b.h - 32);

      ctx.fillStyle = wallColor;
      ctx.fillRect(b.x, b.y + 42, b.w, b.h - 42);
      ctx.strokeStyle = "#574c3f";
      ctx.lineWidth = 2;
      ctx.strokeRect(b.x, b.y + 42, b.w, b.h - 42);

      ctx.fillStyle = roofColor;
      ctx.beginPath();
      ctx.moveTo(b.x - 10, b.y + 48);
      ctx.lineTo(b.x + 16, b.y);
      ctx.lineTo(b.x + b.w - 16, b.y);
      ctx.lineTo(b.x + b.w + 10, b.y + 48);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // 大门
      ctx.fillStyle = "#6e472b";
      ctx.fillRect(b.doorX - 16, b.y + b.h - 42, 32, 42);
      ctx.fillStyle = "#e8c456";
      ctx.fillRect(b.doorX + 8, b.y + b.h - 22, 4, 4);

      // 窗户（晚上亮暖黄灯光！）
      ctx.fillStyle = isNight ? "#ffdf85" : "#a5cad8";
      ctx.fillRect(b.x + 22, b.y + 68, 34, 28);
      ctx.fillRect(b.x + b.w - 56, b.y + 68, 34, 28);
      ctx.strokeStyle = "#574c3f";
      ctx.strokeRect(b.x + 22, b.y + 68, 34, 28);
      ctx.strokeRect(b.x + b.w - 56, b.y + 68, 34, 28);

      // 卫生院红十字
      if (b.id === "hospital") {
        ctx.fillStyle = "#bf3b2b";
        ctx.fillRect(b.doorX - 3, b.y + 52, 6, 18);
        ctx.fillRect(b.doorX - 9, b.y + 58, 18, 6);
      }

      // 南门大排档红灯笼串
      if (b.id === "market") {
        for (let lx = b.x + 16; lx < b.x + b.w - 10; lx += 36) {
          ctx.fillStyle = isNight ? "#ff5b45" : "#c73c2a";
          ctx.beginPath();
          ctx.arc(lx, b.y + 54, 7, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // 门口互动提示垫
      ctx.fillStyle = "rgba(191, 59, 43, 0.25)";
      ctx.fillRect(b.doorX - 18, b.y + b.h + 2, 36, 12);

      this.drawSignboard(ctx, b.x + b.w / 2, b.y + 24, displayName);
    }

    drawSignboard(ctx, cx, cy, title) {
      ctx.save();
      ctx.font = '700 13px "Microsoft YaHei", sans-serif';
      const w = Math.max(88, ctx.measureText(title).width + 18);
      ctx.fillStyle = "rgba(250, 246, 236, 0.94)";
      ctx.strokeStyle = "#4d4234";
      ctx.lineWidth = 1.5;
      ctx.fillRect(cx - w / 2, cy - 12, w, 23);
      ctx.strokeRect(cx - w / 2, cy - 12, w, 23);
      ctx.fillStyle = "#221f1a";
      ctx.textAlign = "center";
      ctx.fillText(title, cx, cy + 4);
      ctx.restore();
    }

    drawTree(ctx, t, leafColor) {
      ctx.fillStyle = "rgba(0,0,0,0.18)";
      ctx.beginPath();
      ctx.ellipse(t.x, t.y + 16, t.r * 0.8, 7, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#705038";
      ctx.fillRect(t.x - 5, t.y - 4, 10, 20);
      ctx.fillStyle = leafColor;
      ctx.beginPath();
      ctx.arc(t.x, t.y - 12, t.r, 0, Math.PI * 2);
      ctx.fill();
    }

    drawNpc(ctx, npc) {
      drawCharacterSprite(ctx, npc.x, npc.y, {
        shirt: npc.cfg.shirt,
        hair: npc.cfg.hair,
        skin: npc.cfg.skin,
        age: npc.id === "npc_wang" || npc.id === "npc_mo" ? 68 : 26,
        facing: npc.facing,
        walkPhase: npc.walkPhase,
        isCat: Boolean(npc.cfg.isCat),
        vehicle: npc.id === "npc_rider" ? "ebike" : "walk"
      });
      this.drawNameTag(ctx, npc.x, npc.y + 23, npc.cfg.name, "#3c342a");

      // NPC 头顶浮动任务标记（! 可接委托 / ? 可交任务）
      const marker = this.cb.getNpcMarker ? this.cb.getNpcMarker(npc.id) : null;
      if (marker) {
        const bob = Math.sin(this.timeTick * 5) * 3;
        ctx.save();
        ctx.fillStyle = marker === "?" ? "#257a4c" : "#d9822b";
        ctx.beginPath();
        ctx.arc(npc.x, npc.y - 34 + bob, 9, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = "#fff";
        ctx.lineWidth = 1.5;
        ctx.stroke();
        ctx.fillStyle = "#fff";
        ctx.font = '800 12px "Microsoft YaHei", sans-serif';
        ctx.textAlign = "center";
        ctx.fillText(marker, npc.x, npc.y - 30 + bob);
        ctx.restore();
      }
    }

    renderDynamicLighting(mainCtx, timeMeta) {
      const lctx = this.lightCtx;
      const w = this.lightCanvas.width;
      const h = this.lightCanvas.height;
      lctx.clearRect(0, 0, w, h);
      lctx.globalCompositeOperation = "source-over";
      lctx.fillStyle = timeMeta.night >= 0.8 ? "rgba(12, 18, 36, 0.56)" : "rgba(215, 115, 45, 0.22)";
      lctx.fillRect(0, 0, w, h);

      // 挖出温暖灯洞（路灯、屋窗、大排档灯笼、主角视野光圈）
      lctx.globalCompositeOperation = "destination-out";
      const punch = (wx, wy, rad) => {
        const sx = wx - this.cam.x;
        const sy = wy - this.cam.y;
        if (sx < -rad || sx > w + rad || sy < -rad || sy > h + rad) return;
        const g = lctx.createRadialGradient(sx, sy, rad * 0.1, sx, sy, rad);
        g.addColorStop(0, "rgba(0,0,0,0.95)");
        g.addColorStop(1, "rgba(0,0,0,0)");
        lctx.fillStyle = g;
        lctx.beginPath();
        lctx.arc(sx, sy, rad, 0, Math.PI * 2);
        lctx.fill();
      };

      const flicker = Math.sin(this.timeTick * 12) * 3;
      // 主角周围柔光
      punch(this.player.x, this.player.y, 125);
      // 路灯
      for (const lp of this.lamps) punch(lp.x, lp.y - 28, 92 + flicker);
      // 建筑暖窗与夜市灯笼
      for (const b of this.buildings) {
        if (!b.isDock) punch(b.doorX, b.doorY - 24, b.id === "market" ? 135 + flicker : 85);
      }

      mainCtx.drawImage(this.lightCanvas, 0, 0);
    }

    drawNameTag(ctx, x, y, text, color) {
      ctx.save();
      ctx.font = '600 11.5px "Microsoft YaHei", sans-serif';
      const w = ctx.measureText(text).width + 10;
      ctx.fillStyle = "rgba(250, 246, 236, 0.86)";
      ctx.fillRect(x - w / 2, y - 9, w, 16);
      ctx.fillStyle = color;
      ctx.textAlign = "center";
      ctx.fillText(text, x, y + 3);
      ctx.restore();
    }

    drawSpeechBubble(ctx, x, y, text) {
      ctx.save();
      ctx.font = '500 11.5px "Microsoft YaHei", sans-serif';
      const w = ctx.measureText(text).width + 14;
      const bx = x - w / 2;
      const by = y - 22;
      ctx.fillStyle = "#faf6ec";
      ctx.strokeStyle = "#4d4234";
      ctx.lineWidth = 1.2;
      ctx.fillRect(bx, by, w, 20);
      ctx.strokeRect(bx, by, w, 20);
      ctx.fillStyle = "#221f1a";
      ctx.textAlign = "center";
      ctx.fillText(text, x, by + 14);
      ctx.restore();
    }

    drawDistrictBadge(ctx, districtName) {
      ctx.save();
      ctx.fillStyle = "rgba(30, 28, 24, 0.72)";
      ctx.fillRect(12, 12, 114, 28);
      ctx.strokeStyle = "#d5cbb8";
      ctx.lineWidth = 1;
      ctx.strokeRect(12, 12, 114, 28);
      ctx.fillStyle = "#faf6ec";
      ctx.font = '600 12.5px "Microsoft YaHei", sans-serif';
      ctx.textAlign = "center";
      ctx.fillText(districtName, 69, 30);
      ctx.restore();
    }

    drawMiniMap(ctx) {
      const mw = 164;
      const mh = 112;
      const mx = this.canvas.width - mw - 12;
      const my = this.canvas.height - mh - 12;
      const sx = mw / WORLD_W;
      const sy = mh / WORLD_H;

      ctx.save();
      ctx.fillStyle = "rgba(26, 24, 20, 0.78)";
      ctx.fillRect(mx, my, mw, mh);
      ctx.strokeStyle = "#d5cbb8";
      ctx.lineWidth = 1.5;
      ctx.strokeRect(mx, my, mw, mh);

      // 清溪河蓝带
      ctx.fillStyle = "#5f9fb8";
      ctx.fillRect(mx, my + RIVER_TOP * sy, mw, (RIVER_BOT - RIVER_TOP) * sy);
      // 两座桥
      ctx.fillStyle = "#e0d5be";
      for (const br of BRIDGES) {
        ctx.fillRect(mx + br.x1 * sx, my + (RIVER_TOP - 8) * sy, (br.x2 - br.x1) * sx, (RIVER_BOT - RIVER_TOP + 16) * sy);
      }

      // 12 座建筑
      for (const b of this.buildings) {
        ctx.fillStyle = b.id === "home" ? "#e07b6a" : b.isDock ? "#a88356" : "#c7b89c";
        ctx.fillRect(mx + b.x * sx, my + b.y * sy, Math.max(4, b.w * sx), Math.max(4, b.h * sy));
      }

      // NPC 黄点
      ctx.fillStyle = "#f2d36b";
      for (const n of this.npcs) {
        ctx.fillRect(mx + n.x * sx - 1.5, my + n.y * sy - 1.5, 3, 3);
      }

      // 玩家红点
      ctx.fillStyle = "#ff4230";
      ctx.fillRect(mx + this.player.x * sx - 3, my + this.player.y * sy - 3, 6, 6);
      ctx.restore();
    }
  }

  window.TownMapEngine = TownMapEngine;
  window.drawCharacterSprite = drawCharacterSprite;
})();
