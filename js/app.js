/**
 * 人生小镇 3.0 主控制器
 * 新增：背包与送礼喜好系统、NPC头顶 !/? 委托任务链、4大生活技能等级加成、地面拾取、钓鱼入包
 */
(function () {
  const DATA = window.TOWN_DATA;
  const EXT = window.TOWN_EXT;
  const FX = window.TownSound;
  const $ = (id) => document.getElementById(id);

  const SAVE_KEY = "life_town_save_v3";
  const RUN_SAVE_KEY = "life_town_active_run_v1";
  let typeTimer = null;
  let fullDialogueText = "";
  const SURNAMES = ["林", "陈", "苏", "沈", "陆", "顾", "周", "许", "叶", "江", "程", "宋"];
  const NAMES = ["知行", "清欢", "星河", "晚晴", "景明", "知夏", "修竹", "安然", "柏舟", "语桐"];
  const STAT_NAMES = { CHR: "颜值", INT: "智力", STR: "体质", SPR: "快乐" };

  function loadSave() {
    try {
      const raw = localStorage.getItem(SAVE_KEY) || localStorage.getItem("life_town_save_v2") || localStorage.getItem("life_town_save_v1");
      if (!raw) return { runs: 0, bestAge: 0, bestScore: 0, achievements: [] };
      const parsed = Object.assign({ runs: 0, bestAge: 0, bestScore: 0, achievements: [] }, JSON.parse(raw));
      if (!Array.isArray(parsed.achievements)) parsed.achievements = [];
      return parsed;
    } catch {
      return { runs: 0, bestAge: 0, bestScore: 0, achievements: [] };
    }
  }

  function writeSave(s) {
    try { localStorage.setItem(SAVE_KEY, JSON.stringify(s)); } catch {}
  }

  function randomName() {
    return SURNAMES[Math.floor(Math.random() * SURNAMES.length)] + NAMES[Math.floor(Math.random() * NAMES.length)];
  }

  function fmtMoney(n) {
    return "¥" + Math.round(n).toLocaleString("zh-CN");
  }

  function xpToLevel(xp) {
    return Math.min(5, 1 + Math.floor((xp || 0) / 40));
  }

  const save = loadSave();
  let mapEngine = null;
  let engine3D = null;
  let engine2D = null;
  let is3DMode = true;

  const setup = {
    pool: [],
    selectedIds: new Set(),
    alloc: { CHR: 5, INT: 5, STR: 5, MNY: 5 },
    shirt: DATA.SHIRT_COLORS[0]
  };

  let game = null;
  let fishAnimId = null;
  let fishPos = 0;
  let fishDir = 1;
  let fishActive = false;

  function showScreen(name) {
    document.querySelectorAll(".screen").forEach((s) => s.classList.remove("active"));
    $(`screen-${name}`).classList.add("active");
    if (mapEngine) {
      if (name === "game") mapEngine.start();
      else mapEngine.stop();
    }
  }

  function refreshCover() {
    $("meta-runs").textContent = String(save.runs);
    $("meta-best-age").textContent = `${save.bestAge} 岁`;
    $("meta-best-score").textContent = String(save.bestScore);
    const achEl = $("meta-ach");
    const totalAch = (EXT.ACHIEVEMENTS || []).length;
    if (achEl) achEl.textContent = `${(save.achievements || []).length} / ${totalAch}`;

    const savedRun = loadActiveRun();
    const box = $("resume-box");
    if (savedRun && savedRun.alive) {
      $("resume-desc").textContent = `${savedRun.name} · ${savedRun.age}岁 · ${savedRun.job} · ${fmtMoney(savedRun.cash)}`;
      box.classList.remove("hidden");
    } else {
      box.classList.add("hidden");
    }
  }

  function saveActiveRun() {
    if (!game || !game.alive) return;
    try {
      const payload = {
        version: 2,
        savedAt: Date.now(),
        name: game.name,
        shirt: mapEngine ? mapEngine.player.shirt : setup.shirt,
        age: game.age,
        alive: game.alive,
        energy: game.energy,
        maxEnergy: game.maxEnergy,
        hp: game.hp,
        cash: game.cash,
        job: game.job,
        vehicle: game.vehicle,
        house: game.house,
        talents: game.talents,
        stats: game.stats,
        skills: game.skills,
        bag: game.bag,
        quests: game.quests,
        stocks: game.stocks,
        marketHint: game.marketHint,
        flags: Array.from(game.flags),
        triggeredEvents: Array.from(game.triggeredEvents),
        affinities: game.affinities,
        chattedThisYear: Array.from(game.chattedThisYear),
        encounteredThisYear: game.encounteredThisYear,
        logs: game.logs.slice(-60),
        placedDecors: game.placedDecors || [],
        garden: game.garden || [null, null, null, null],
        shopLevels: game.shopLevels || {},
        playerX: mapEngine ? mapEngine.player.x : 230,
        playerY: mapEngine ? mapEngine.player.y : 355
      };
      localStorage.setItem(RUN_SAVE_KEY, JSON.stringify(payload));
    } catch {}
  }

  function migrateActiveRun(data) {
    if (!data || typeof data !== "object") return null;
    const d = Object.assign({
      version: 2,
      name: "程星河",
      shirt: "#c25338",
      age: 18,
      alive: true,
      energy: 100,
      maxEnergy: 100,
      hp: 90,
      cash: 500,
      job: "student",
      vehicle: "walk",
      house: "rent",
      talents: [],
      stats: { CHR: 5, INT: 5, STR: 5, SPR: 5 },
      skills: { code: 0, art: 0, cook: 0, trade: 0, social: 0 },
      bag: {},
      quests: {},
      stocks: {},
      marketHint: null,
      flags: [],
      triggeredEvents: [],
      affinities: {},
      chattedThisYear: [],
      encounteredThisYear: false,
      logs: [],
      placedDecors: [],
      garden: [null, null, null, null],
      shopLevels: {},
      playerX: 230,
      playerY: 355
    }, data);
    if (!Array.isArray(d.placedDecors)) d.placedDecors = [];
    if (!Array.isArray(d.garden) || d.garden.length !== 4) d.garden = [null, null, null, null];
    if (!d.shopLevels || typeof d.shopLevels !== "object") d.shopLevels = {};
    if (!Array.isArray(d.flags)) d.flags = [];
    if (!Array.isArray(d.triggeredEvents)) d.triggeredEvents = [];
    if (!Array.isArray(d.chattedThisYear)) d.chattedThisYear = [];
    if (!Array.isArray(d.logs)) d.logs = [];
    if (!d.skills || typeof d.skills !== "object") d.skills = { code: 0, art: 0, cook: 0, trade: 0, social: 0 };
    if (!d.stocks || typeof d.stocks !== "object") d.stocks = {};
    d.version = 2;
    return d;
  }

  function loadActiveRun() {
    try {
      const raw = localStorage.getItem(RUN_SAVE_KEY);
      return raw ? migrateActiveRun(JSON.parse(raw)) : null;
    } catch {
      return null;
    }
  }

  function clearActiveRun() {
    try { localStorage.removeItem(RUN_SAVE_KEY); } catch {}
  }

  function hydrateGameMethods(g) {
    g.has = function (f) { return this.flags.has(f); };
    g.getAffinity = function (id) { return this.affinities[id] || 0; };
    g.getSkillLv = function (key) { return xpToLevel(this.skills[key] || 0); };
    g.addSkillXp = function (key, amount) {
      if (!(key in this.skills) || !amount) return;
      const before = xpToLevel(this.skills[key]);
      this.skills[key] += amount;
      const after = xpToLevel(this.skills[key]);
      if (after > before) {
        const meta = EXT.SKILLS[key];
        pushBanner(`技能升级！【${meta.name}】升到 Lv.${after}（${meta.bonusDesc}）`);
        FX.good();
      }
    };
    g.addAffinity = function (id, delta) {
      const socialBonus = (this.getSkillLv("social") - 1) * 4 + (this.has("social_pro") ? 4 : 0);
      const next = Math.max(0, Math.min(100, (this.affinities[id] || 0) + delta + (delta > 0 ? socialBonus : 0)));
      this.affinities[id] = next;
      if (delta > 0) this.addSkillXp("social", 10);
      return next;
    };
    g.addItem = function (itemId, count = 1) {
      if (!EXT.ITEMS[itemId]) return;
      this.bag[itemId] = (this.bag[itemId] || 0) + count;
    };
    g.removeItem = function (itemId, count = 1) {
      if (!this.bag[itemId]) return false;
      this.bag[itemId] -= count;
      if (this.bag[itemId] <= 0) delete this.bag[itemId];
      return true;
    };
    g.getItemCount = function (itemId) { return this.bag[itemId] || 0; };
    g.getBagTotal = function () { return Object.values(this.bag).reduce((a, b) => a + b, 0); };
    return g;
  }

  function buildEngineCallbacks() {
    return {
      onInteract: (info) => handleInteract(info),
      onPromptChange: (target) => {
        const el = $("interact-prompt");
        if (target) {
          $("interact-label").textContent = target.label;
          el.classList.remove("hidden");
        } else {
          el.classList.add("hidden");
        }
      },
      onDistrictChange: (dist) => {
        const badge = $("district-badge");
        if (badge) badge.textContent = dist;
        pushBanner(`来到【${dist}】`);
      },
      onStreetEncounter: () => triggerStreetEncounter(),
      onPickup: (def) => handleGroundPickup(def),
      onPlaceDecor: (decorId, gx, gy) => handlePlaceDecor(decorId, gx, gy),
      onDemolishDecor: (gx, gy) => handleDemolishDecor(gx, gy),
      onBuildBlocked: () => { FX.bad(); pushBanner("这里有建筑或河流挡住了，换块空地放吧！"); },
      onInteriorAction: (act) => handleInteriorAction(act),
      onEmoteReply: (npc) => {
        if (!game || !npc || game.chattedThisYear.has("emote_" + npc.id)) return;
        game.chattedThisYear.add("emote_" + npc.id);
        game.addAffinity(npc.id, 3);
        updateHud();
      },
      getNpcMarker: (npcId) => getNpcQuestMarker(npcId),
      getQuestTargetPos: () => {
        if (!game || !mapEngine) return null;
        // 优先定位当前进行中委托的目标 NPC（或头顶带 ! 的可接委托 NPC）
        const activeQ = (EXT.QUESTS || []).find((q) => game.quests[q.id] === "active");
        if (activeQ && mapEngine.npcs) {
          const targetId = activeQ.targetNpc || activeQ.giver;
          const n = mapEngine.npcs.find((x) => x.cfg.id === targetId);
          if (n) return { x: n.x, y: n.y };
        }
        if (mapEngine.npcs) {
          const giver = mapEngine.npcs.find((x) => getNpcQuestMarker(x.cfg.id) === "!");
          if (giver) return { x: giver.x, y: giver.y };
        }
        return null;
      },
      getPlayerState: () => ({
        age: game ? game.age : 6,
        name: game ? game.name : "我",
        aura: game ? (game.has("golden_core") || game.has("opened_box")) : false,
        house: game ? game.house : "rent"
      })
    };
  }

  function applyViewModeUI() {
    $("town-canvas-3d").classList.toggle("hidden", !is3DMode);
    $("town-canvas").classList.toggle("hidden", is3DMode);
    $("minimap-canvas").classList.toggle("hidden", !is3DMode);
    $("district-badge").classList.toggle("hidden", !is3DMode);
    const btn = $("btn-toggle-3d");
    if (btn) btn.textContent = is3DMode ? "切 2D" : "切 3D";
    const pxBtn = $("btn-pixel-mode");
    if (pxBtn) pxBtn.classList.toggle("hidden", !is3DMode);
    const pcBtn = $("btn-postcard");
    if (pcBtn) pcBtn.classList.toggle("hidden", !is3DMode);
    const camBtn = $("btn-toggle-cam");
    if (camBtn) camBtn.classList.toggle("hidden", !is3DMode);
    const bldBtn = $("btn-build-mode");
    if (bldBtn) bldBtn.classList.toggle("hidden", !is3DMode);
    const emBar = $("emote-bar");
    if (emBar) emBar.classList.toggle("hidden", !is3DMode || (mapEngine && mapEngine.isInInterior && mapEngine.isInInterior()));
    if (!is3DMode) {
      $("build-bar").classList.add("hidden");
      $("interior-bar").classList.add("hidden");
      if (bldBtn) bldBtn.classList.remove("active-build");
    }
  }

  // ==================== 3D 室内小屋 / 表情与 3D 烟花 ====================
  function enterHomeInteriorUI() {
    if (!is3DMode || !mapEngine || !mapEngine.enterHomeInterior || !game) {
      pushBanner("请先切回 3D 模式再进自家 3D 像素小屋哦！");
      return;
    }
    closeDialogue();
    handleToggleBuildMode(false);
    const houseObj = DATA.HOUSES.find((h) => h.id === game.house) || DATA.HOUSES[0];
    mapEngine.enterHomeInterior(game.house, game.has("pet_shiba"), (save.achievements || []).length);
    $("interior-title").textContent = `${game.name} 的 3D 室内小屋（${houseObj.name}）`;
    $("interior-bar").classList.remove("hidden");
    $("emote-bar").classList.add("hidden");
    $("minimap-canvas").classList.add("hidden");
    $("interact-prompt").classList.add("hidden");
    unlockAchievement("home_sweet");
    FX.good();
    pushBanner(`推门回到了【${houseObj.name}】！可点击床铺、电脑桌、灶台或右键旋转参观。`);
  }

  function exitHomeInteriorUI() {
    if (mapEngine && mapEngine.exitHomeInterior) mapEngine.exitHomeInterior();
    $("interior-bar").classList.add("hidden");
    if (is3DMode) {
      $("emote-bar").classList.remove("hidden");
      $("minimap-canvas").classList.remove("hidden");
    }
    FX.click();
  }

  function handleInteriorAction(act) {
    if (!game || !game.alive) return;
    if (act === "exit") {
      exitHomeInteriorUI();
      pushBanner("推门走出了自家小屋，回到清溪小镇街道。");
      return;
    }
    if (act === "kitchen") {
      openDrawer("kitchen");
      return;
    }
    if (act === "pet") {
      if (!game.has("pet_shiba")) {
        pushBanner("还没领养小柴犬呢，去中心公园花 ¥300 就能带阿柴回家！");
        return;
      }
      FX.good();
      applyEffects({ SPR: 2 });
      pushBanner("在室内地毯上揉了揉阿柴的小脑袋，它开心得直摇尾巴（快乐+2）！");
      updateHud();
      return;
    }
    if (act === "rest") {
      if (game.energy <= 0) {
        FX.bad();
        pushBanner("今年精力已用完，按 N 过完今年就会精力回满！");
        return;
      }
      game.energy -= 1;
      mapEngine.advanceTimeOfDay();
      applyEffects({ HP: 28, SPR: 3 });
      FX.good();
      // 刷新室内窗外天色与台灯光晕
      mapEngine.enterHomeInterior(game.house, game.has("pet_shiba"), (save.achievements || []).length);
      pushBanner("在温暖的像素大床上美美睡了一觉（健康+28、快乐+3），窗外天色悄然变化。");
      updateHud();
      return;
    }
    if (act === "study") {
      if (game.energy <= 0) {
        FX.bad();
        pushBanner("今年精力已用完，按 N 过完今年就会精力回满！");
        return;
      }
      game.energy -= 1;
      mapEngine.advanceTimeOfDay();
      game.addSkillXp("study", 22);
      const earn = game.age >= 18 ? 160 + game.stats.INT * 12 : 0;
      applyEffects(earn > 0 ? { INT: 2, CASH: earn } : { INT: 2, SPR: 1 });
      FX.good();
      mapEngine.enterHomeInterior(game.house, game.has("pet_shiba"), (save.achievements || []).length);
      pushBanner(earn > 0 ? `在书桌电脑前接了个小私单并充电学习（智力+2、现金+${fmtMoney(earn)}）！` : "在书桌前认真看书充电（智力+2、学识经验+22）！");
      updateHud();
    }
  }

  function handleEmoteOrFirework(act) {
    if (!game || !is3DMode || !mapEngine) return;
    if (mapEngine.isInInterior && mapEngine.isInInterior()) {
      pushBanner("先出门回到小镇街道再放烟花或和街坊打招呼吧！");
      return;
    }
    if (act === "firework") {
      if (mapEngine.launchFirework) mapEngine.launchFirework();
      unlockAchievement("firework_art");
      if (!game.chattedThisYear.has("fw_spr")) {
        game.chattedThisYear.add("fw_spr");
        applyEffects({ SPR: 2 });
        updateHud();
      }
      pushBanner("咻——砰！一朵璀璨的 3D 像素烟花在小镇上空绽放！");
    } else if (mapEngine.triggerEmote) {
      const n = mapEngine.triggerEmote(act);
      if (n > 0) pushBanner(`向周围打了个招呼，有 ${n} 位镇民热情回应了你（好感+3）！`);
    }
  }

  function handleToggleCamMode() {
    if (!is3DMode || !mapEngine || !mapEngine.toggleCameraMode) return;
    FX.click();
    const mode = mapEngine.toggleCameraMode();
    const btn = $("btn-toggle-cam");
    if (btn) btn.textContent = mode === "stroll" ? "视角: 漫步" : "视角: 俯视";
    pushBanner(mode === "stroll" ? "已切至【3D 近景漫步视角】（遮挡建筑会自动半透明）" : "已切回【3D 俯视微缩盆景视角】");
  }

  function renderBuildBar() {
    const EX = window.TownExtras3D;
    const box = $("build-items");
    if (!EX || !box || !mapEngine) return;
    const cur = mapEngine.selectedDecorId || "sakura";
    box.innerHTML = EX.DECOR_CATALOG.map((d) => `
      <button type="button" class="build-chip${cur === d.id ? " active" : ""}" data-decor="${d.id}" title="${d.desc}">
        ${d.name} · ¥${d.price}
      </button>
    `).join("") + `
      <button type="button" class="build-chip demolish${cur === "demolish" ? " active" : ""}" data-decor="demolish" title="点击已放置的装饰物即可拆除并返还50%费用">
        拆除（返50%）
      </button>
    `;
    box.querySelectorAll("[data-decor]").forEach((btn) => {
      btn.addEventListener("click", () => {
        FX.click();
        mapEngine.setBuildItem(btn.dataset.decor);
        renderBuildBar();
      });
    });
  }

  function handleToggleBuildMode(forceOff) {
    if (!is3DMode || !mapEngine || !mapEngine.toggleBuildMode) return;
    const on = mapEngine.toggleBuildMode(forceOff === false ? false : undefined);
    FX.click();
    $("build-bar").classList.toggle("hidden", !on);
    const btn = $("btn-build-mode");
    if (btn) btn.classList.toggle("active-build", on);
    if (on) {
      closeDialogue();
      renderBuildBar();
      pushBanner("已进入【3D 自由建造模式】：选好装饰后左键点草地放置，按 B 退出。");
    }
  }

  function handlePlaceDecor(decorId, gx, gy) {
    const EX = window.TownExtras3D;
    if (!game || !EX) return;
    const def = EX.DECOR_CATALOG.find((d) => d.id === decorId);
    if (!def) return;
    if (game.cash < def.price) {
      FX.bad();
      pushBanner(`现金不足！放置【${def.name}】需要 ${fmtMoney(def.price)}。`);
      return;
    }
    if (!game.placedDecors) game.placedDecors = [];
    if (game.placedDecors.some((d) => Math.hypot(d.x - gx, d.y - gy) < 28)) {
      FX.bad();
      pushBanner("这个位置已经放过装饰啦！");
      return;
    }
    game.cash -= def.price;
    game.stats.SPR += 1;
    game.placedDecors.push({ id: "d_" + Date.now(), type: decorId, x: gx, y: gy });
    if (mapEngine && mapEngine.syncPlacedDecors) mapEngine.syncPlacedDecors(game.placedDecors);
    FX.good();
    pushBanner(`已在小镇放下一座【${def.name}】（快乐+1）！`);
    updateHud();
  }

  function handleDemolishDecor(gx, gy) {
    const EX = window.TownExtras3D;
    if (!game || !game.placedDecors || !game.placedDecors.length) {
      pushBanner("这里没有可拆除的自建装饰哦。");
      return;
    }
    let bestIdx = -1;
    let bestDist = 65;
    game.placedDecors.forEach((d, i) => {
      const dist = Math.hypot(d.x - gx, d.y - gy);
      if (dist < bestDist) { bestDist = dist; bestIdx = i; }
    });
    if (bestIdx === -1) {
      pushBanner("请点近一点要拆除的自建装饰物！");
      return;
    }
    const removed = game.placedDecors.splice(bestIdx, 1)[0];
    const def = EX && EX.DECOR_CATALOG.find((x) => x.id === removed.type);
    const refund = def ? Math.round(def.price * 0.5) : 40;
    game.cash += refund;
    if (mapEngine && mapEngine.syncPlacedDecors) mapEngine.syncPlacedDecors(game.placedDecors);
    FX.click();
    pushBanner(`已拆除【${def ? def.name : "装饰"}】，返还 ${fmtMoney(refund)}。`);
    updateHud();
  }

  function syncExtrasToEngine() {
    if (!mapEngine || !game) return;
    if (mapEngine.syncPlacedDecors) mapEngine.syncPlacedDecors(game.placedDecors || []);
    if (mapEngine.syncGardenPlots) mapEngine.syncGardenPlots(game.garden || [null, null, null, null]);
    if (mapEngine.setPetActive) mapEngine.setPetActive(game.has("pet_shiba"));
    if (mapEngine.syncShopUpgrades) mapEngine.syncShopUpgrades(game.shopLevels || {});
  }

  function handleCyclePixelMode() {
    if (!is3DMode || !mapEngine || !mapEngine.cyclePixelMode) return;
    FX.click();
    const mode = mapEngine.cyclePixelMode();
    const pxBtn = $("btn-pixel-mode");
    if (pxBtn) pxBtn.textContent = mode.label;
    pushBanner(`3D 画风已切换为【${mode.label}】`);
  }

  function ensureMapEngine() {
    const cbs = buildEngineCallbacks();
    if (is3DMode && window.THREE && window.TownMap3DEngine) {
      if (!engine3D) {
        try {
          engine3D = new window.TownMap3DEngine($("town-canvas-3d"), cbs);
        } catch (err) {
          console.warn("3D WebGL unavailable, fallback to 2D:", err);
          is3DMode = false;
        }
      }
      if (is3DMode && engine3D) {
        mapEngine = engine3D;
        applyViewModeUI();
        return;
      }
    }
    is3DMode = false;
    if (!engine2D) engine2D = new window.TownMapEngine($("town-canvas"), cbs);
    mapEngine = engine2D;
    applyViewModeUI();
  }

  function toggle3DMode() {
    if (!game) return;
    FX.click();
    const prev = mapEngine;
    const prevState = prev ? {
      x: prev.player.x,
      y: prev.player.y,
      shirt: prev.player.shirt,
      vehicle: prev.player.vehicle,
      seasonIndex: prev.seasonIndex,
      timeIndex: prev.timeIndex,
      weather: prev.weather,
      paused: prev.paused
    } : null;

    if (prev) prev.stop();
    is3DMode = !is3DMode;
    ensureMapEngine();

    if (prevState && mapEngine) {
      mapEngine.resetPlayer(prevState.shirt);
      mapEngine.player.x = prevState.x;
      mapEngine.player.y = prevState.y;
      mapEngine.setVehicle(prevState.vehicle);
      mapEngine.seasonIndex = prevState.seasonIndex;
      mapEngine.timeIndex = prevState.timeIndex;
      mapEngine.weather = prevState.weather;
      mapEngine.paused = prevState.paused;
      if (mapEngine.applyEnvironmentVisuals) mapEngine.applyEnvironmentVisuals();
      syncExtrasToEngine();
      mapEngine.start();
    }
    pushBanner(is3DMode ? "已切换为 3D 立体微缩小镇视角（右键拖拽可旋转视角）" : "已切换为经典 2D 俯视视角");
  }

  function resumeSavedLife() {
    const raw = loadActiveRun();
    if (!raw || !raw.alive) return;
    FX.good();
    game = hydrateGameMethods(Object.assign({}, raw, {
      flags: new Set(raw.flags || []),
      triggeredEvents: new Set(raw.triggeredEvents || []),
      chattedThisYear: new Set(raw.chattedThisYear || []),
      placedDecors: Array.isArray(raw.placedDecors) ? raw.placedDecors : [],
      garden: Array.isArray(raw.garden) ? raw.garden : [null, null, null, null],
      shopLevels: (raw.shopLevels && typeof raw.shopLevels === "object") ? raw.shopLevels : {}
    }));
    ensureMapEngine();
    mapEngine.resetPlayer(raw.shirt || setup.shirt);
    mapEngine.setSeasonAndWeather(game.age);
    mapEngine.setVehicle(game.vehicle);
    mapEngine.player.x = raw.playerX || 230;
    mapEngine.player.y = raw.playerY || 355;
    mapEngine.paused = false;
    syncExtrasToEngine();

    $("dialogue-box").classList.add("hidden");
    $("hud-talents-strip").textContent = "天赋：" + (game.talents || []).map((t) => t.name).join(" · ");
    updateHud();
    showScreen("game");
    pushBanner(`欢迎回到人生小镇，${game.name}！已从 ${game.age} 岁继续。`);
  }

  function setDialogueTextWithTypewriter(text) {
    clearInterval(typeTimer);
    fullDialogueText = String(text || "");
    const el = $("dlg-text");
    el.textContent = "";
    let i = 0;
    typeTimer = setInterval(() => {
      i += 2;
      if (i >= fullDialogueText.length) {
        el.textContent = fullDialogueText;
        clearInterval(typeTimer);
        typeTimer = null;
      } else {
        el.textContent = fullDialogueText.slice(0, i);
      }
    }, 18);
  }

  function showYearCurtain(age, seasonName, weatherName) {
    const el = $("year-curtain");
    $("yc-age").textContent = `第 ${age} 岁`;
    $("yc-sub").textContent = `${seasonName} · ${weatherName} · 新的一年开始了`;
    el.classList.remove("hidden");
    el.style.animation = "none";
    el.offsetHeight;
    el.style.animation = "";
    clearTimeout(el._t);
    el._t = setTimeout(() => el.classList.add("hidden"), 860);
  }

  // ==================== 开局准备 ====================
  function drawSetupTalents() {
    setup.pool = DATA.TALENTS.slice().sort(() => Math.random() - 0.5).slice(0, 10);
    setup.selectedIds.clear();
    renderSetup();
  }

  function remainingPoints() {
    return 20 - (setup.alloc.CHR + setup.alloc.INT + setup.alloc.STR + setup.alloc.MNY);
  }

  function renderSwatches() {
    const box = $("shirt-swatches");
    box.innerHTML = "";
    DATA.SHIRT_COLORS.forEach((c) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = `swatch${setup.shirt === c ? " active" : ""}`;
      btn.style.background = c;
      btn.addEventListener("click", () => {
        FX.click();
        setup.shirt = c;
        renderSwatches();
      });
      box.appendChild(btn);
    });
  }

  function renderSetup() {
    const list = $("talent-list");
    list.innerHTML = "";
    const count = setup.selectedIds.size;

    setup.pool.forEach((t) => {
      const sel = setup.selectedIds.has(t.id);
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = `talent-item g${t.grade}${sel ? " selected" : ""}`;
      btn.disabled = !sel && count >= 3;
      btn.innerHTML = `<strong>${t.name}</strong><p>${t.desc}</p>`;
      btn.addEventListener("click", () => {
        FX.click();
        if (sel) setup.selectedIds.delete(t.id);
        else if (setup.selectedIds.size < 3) setup.selectedIds.add(t.id);
        renderSetup();
      });
      list.appendChild(btn);
    });

    $("talent-count").textContent = String(count);

    const chosen = setup.pool.filter((t) => setup.selectedIds.has(t.id));
    const bonus = { CHR: 0, INT: 0, STR: 0, MNY: 0 };
    chosen.forEach((t) => {
      if (!t.effect) return;
      Object.keys(bonus).forEach((k) => { if (t.effect[k]) bonus[k] += t.effect[k]; });
    });

    const rem = remainingPoints();
    $("stat-points").textContent = String(rem);
    ["CHR", "INT", "STR", "MNY"].forEach((k) => {
      $(`val-alloc-${k}`).textContent = String(setup.alloc[k]);
      const b = $(`bonus-${k}`);
      if (bonus[k] > 0) { b.textContent = `+${bonus[k]}`; b.className = "bonus-tag pos"; }
      else if (bonus[k] < 0) { b.textContent = `${bonus[k]}`; b.className = "bonus-tag neg"; }
      else { b.textContent = ""; b.className = "bonus-tag"; }

      const row = document.querySelector(`.stat-row[data-stat="${k}"]`);
      row.querySelector('[data-act="dec"]').disabled = setup.alloc[k] <= 0;
      row.querySelector('[data-act="inc"]').disabled = rem <= 0 || setup.alloc[k] >= 10;
    });

    $("btn-enter-town").disabled = count !== 3 || rem > 0;
  }

  function autoSetup() {
    FX.click();
    setup.selectedIds.clear();
    setup.pool.slice().sort((a, b) => b.grade - a.grade).slice(0, 3).forEach((t) => setup.selectedIds.add(t.id));
    setup.alloc = { CHR: 0, INT: 0, STR: 0, MNY: 0 };
    const keys = ["CHR", "INT", "STR", "MNY"];
    for (let i = 0; i < 20; i++) {
      const avail = keys.filter((k) => setup.alloc[k] < 10);
      const k = avail[Math.floor(Math.random() * avail.length)];
      setup.alloc[k]++;
    }
    renderSetup();
  }

  // ==================== 股市行情 ====================
  function createInitialStocks() {
    return DATA.STOCKS.map((s) => ({
      id: s.id, name: s.name, code: s.code, desc: s.desc, vol: s.vol,
      price: s.price, prevPrice: s.price, shares: 0,
      nextBias: (Math.random() - 0.48) * 0.25
    }));
  }

  function buildMarketHint(stocks) {
    const sorted = stocks.slice().sort((a, b) => b.nextBias - a.nextBias);
    const best = sorted[0];
    const worst = sorted[sorted.length - 1];
    if (best.nextBias > 0.08) return `听说【${best.name}】明年要出大利好，可以考虑提前埋伏！`;
    if (worst.nextBias < -0.08) return `【${worst.name}】最近内部有点悬，手里有货赶紧避险！`;
    return `今年大盘震荡为主，【${best.name}】看着还算稳当。`;
  }

  function tickStocksForNewYear() {
    game.stocks.forEach((st) => {
      st.prevPrice = st.price;
      const pct = st.nextBias + (Math.random() - 0.5) * st.vol;
      st.price = Math.max(4, Math.round(st.price * (1 + pct)));
      st.nextBias = (Math.random() - 0.47) * 0.28;
    });
    game.marketHint = buildMarketHint(game.stocks);
  }

  function getStockPortfolioValue() {
    return game.stocks.reduce((sum, st) => sum + st.price * st.shares, 0);
  }

  function getNetWorth() {
    const houseObj = DATA.HOUSES.find((h) => h.id === game.house);
    const vehObj = DATA.VEHICLES.find((v) => v.id === game.vehicle);
    return game.cash + getStockPortfolioValue() + (houseObj ? houseObj.price : 0) + (vehObj ? vehObj.price : 0);
  }

  // ==================== 进入 2D 小镇 ====================
  function startNewLife(quick) {
    if (quick) {
      drawSetupTalents();
      autoSetup();
    }
    const chosenTalents = setup.pool.filter((t) => setup.selectedIds.has(t.id));
    const nameInput = $("input-name").value.trim();
    const stocks = createInitialStocks();

    const questStatus = {};
    EXT.QUESTS.forEach((q) => { questStatus[q.id] = "available"; });

    game = {
      name: nameInput || randomName(),
      age: 6,
      alive: true,
      energy: 4,
      maxEnergy: 4,
      hp: 100,
      cash: Math.max(500, setup.alloc.MNY * 1000),
      job: "小学生",
      vehicle: "walk",
      house: "rent",
      talents: chosenTalents,
      stats: { CHR: setup.alloc.CHR, INT: setup.alloc.INT, STR: setup.alloc.STR, SPR: 5 },
      skills: { study: 0, work: 0, fish: 0, social: 0 },
      bag: { tea_egg: 1 },
      quests: questStatus,
      stocks,
      marketHint: buildMarketHint(stocks),
      flags: new Set(),
      triggeredEvents: new Set(),
      affinities: {},
      chattedThisYear: new Set(),
      encounteredThisYear: false,
      placedDecors: [],
      garden: [null, null, null, null],
      shopLevels: {},
      logs: [],

      has(f) { return this.flags.has(f); },
      getAffinity(id) { return this.affinities[id] || 0; },
      getSkillLv(key) { return xpToLevel(this.skills[key] || 0); },
      addSkillXp(key, amount) {
        if (!(key in this.skills) || !amount) return;
        const before = xpToLevel(this.skills[key]);
        this.skills[key] += amount;
        const after = xpToLevel(this.skills[key]);
        if (after > before) {
          const meta = EXT.SKILLS[key];
          pushBanner(`技能升级！【${meta.name}】升到 Lv.${after}（${meta.bonusDesc}）`);
          FX.good();
        }
      },
      addAffinity(id, delta) {
        const socialBonus = (this.getSkillLv("social") - 1) * 4 + (this.has("social_pro") ? 4 : 0);
        const next = Math.max(0, Math.min(100, (this.affinities[id] || 0) + delta + (delta > 0 ? socialBonus : 0)));
        this.affinities[id] = next;
        if (delta > 0) this.addSkillXp("social", 10);
        return next;
      },
      addItem(itemId, count = 1) {
        if (!EXT.ITEMS[itemId]) return;
        this.bag[itemId] = (this.bag[itemId] || 0) + count;
      },
      removeItem(itemId, count = 1) {
        if (!this.bag[itemId]) return false;
        this.bag[itemId] -= count;
        if (this.bag[itemId] <= 0) delete this.bag[itemId];
        return true;
      },
      getItemCount(itemId) { return this.bag[itemId] || 0; },
      getBagTotal() { return Object.values(this.bag).reduce((a, b) => a + b, 0); }
    };

    chosenTalents.forEach((t) => {
      if (t.effect) {
        if (t.effect.CASH) game.cash += t.effect.CASH;
        Object.keys(game.stats).forEach((k) => { if (t.effect[k]) game.stats[k] += t.effect[k]; });
      }
      if (t.flags) t.flags.forEach((f) => game.flags.add(f));
    });
    if (game.has("cat_lover")) game.affinities.npc_cat = 35;

    addLog(6, `搬进人生小镇老城单间，身上揣着 ${fmtMoney(game.cash)}，带着天赋「${chosenTalents.map((t) => t.name).join(" / ")}」。`);

    ensureMapEngine();

    mapEngine.resetPlayer(setup.shirt);
    mapEngine.setSeasonAndWeather(game.age);
    mapEngine.paused = false;
    syncExtrasToEngine();

    $("dialogue-box").classList.add("hidden");
    $("hud-talents-strip").textContent = "天赋：" + chosenTalents.map((t) => t.name).join(" · ");

    updateHud();
    showScreen("game");
    pushBanner("欢迎来到 3D 人生小镇！右键拖拽或按 Q/R 可旋转镜头，滚轮缩放，头顶「!」可接委托。");
  }

  function handleGroundPickup(def) {
    if (!game || !game.alive) return;
    FX.good();
    if (def.type === "cash") {
      applyEffects({ CASH: def.amount });
      pushBanner(`在路边捡到【${def.label}】+${fmtMoney(def.amount)}！`);
    } else if (def.type === "item" && def.itemId) {
      game.addItem(def.itemId, 1);
      const item = EXT.ITEMS[def.itemId];
      if (mapEngine) mapEngine.addFloater(`+1 ${item.name}`, "#2a628f");
      pushBanner(`捡到【${item.name}】已收入背包！`);
    }
    updateHud();
  }

  function getNpcQuestMarker(npcId) {
    if (!game) return null;
    const nw = getNetWorth();
    // 优先显示可交任务（绿色 ?）
    for (const q of EXT.QUESTS) {
      if (game.quests[q.id] === "active" && q.checkTurnIn(game, npcId, nw)) return "?";
    }
    // 其次显示可接委托（橙色 !）
    for (const q of EXT.QUESTS) {
      if (game.quests[q.id] === "available" && q.giverNpc === npcId) return "!";
    }
    return null;
  }

  function updateQuestTracker() {
    const tracker = $("quest-tracker");
    const activeList = EXT.QUESTS.filter((q) => game.quests[q.id] === "active");
    if (!activeList.length) {
      const nextAvail = EXT.QUESTS.find((q) => game.quests[q.id] === "available");
      if (!nextAvail) {
        tracker.classList.add("hidden");
        return;
      }
      const giver = DATA.NPCS.find((n) => n.id === nextAvail.giverNpc);
      tracker.classList.remove("hidden");
      $("qt-body").textContent = `去找头顶带「!」的【${giver ? giver.name : "镇民"}】接新委托`;
      return;
    }
    tracker.classList.remove("hidden");
    const q = activeList[0];
    $("qt-body").innerHTML = `<strong>${q.title}</strong><br>${q.shortHint}`;
  }

  function addLog(age, text) { game.logs.push({ age, text }); }

  function pushBanner(text, extraClass = "") {
    const feed = $("banner-feed");
    const div = document.createElement("div");
    div.className = extraClass ? `banner-msg ${extraClass}` : "banner-msg";
    div.textContent = text;
    feed.appendChild(div);
    while (feed.children.length > 3) feed.firstChild.remove();
    setTimeout(() => div.remove(), extraClass === "achieve" ? 5200 : 4200);
  }

  function unlockAchievement(id) {
    if (!save.achievements) save.achievements = [];
    if (save.achievements.includes(id)) return false;
    const def = (EXT.ACHIEVEMENTS || []).find((a) => a.id === id);
    if (!def) return false;
    save.achievements.push(id);
    writeSave(save);
    if (FX.achieve) FX.achieve();
    pushBanner(`成就解锁：【${def.title}】— ${def.desc}`, "achieve");
    const hudAch = $("hud-ach-count");
    if (hudAch) hudAch.textContent = String(save.achievements.length);
    return true;
  }

  function checkAchievements() {
    if (!game) return;
    const nw = getNetWorth();
    if (game.job && game.job !== "学生") unlockAchievement("first_job");
    if (game.cash >= 10000) unlockAchievement("first_10k");
    if (nw >= 100000) unlockAchievement("rich_100k");
    if (nw >= 1000000) unlockAchievement("millionaire");
    if (game.vehicle && game.vehicle !== "walk") unlockAchievement("first_car");
    if (game.house && game.house !== "rent") unlockAchievement("buy_home");
    if (game.house === "villa") unlockAchievement("buy_villa");
    if (game.has("married")) unlockAchievement("married");
    if (Object.values(game.affinities).filter((v) => v >= 60).length >= 5) unlockAchievement("social_king");
    if ((game.affinities["npc_cat"] || 0) >= 80) unlockAchievement("cat_friend");
    if (Object.values(game.quests).filter((st) => st === "done").length >= 3) unlockAchievement("quest_hero");
    if (Object.keys(game.skills).some((k) => game.getSkillLv(k) >= 5)) unlockAchievement("skill_master");
    if (game.age >= 100) unlockAchievement("centenarian");
    if (game.has("ascended") || game.has("opened_box")) unlockAchievement("ascend_box");
    if ((game.placedDecors || []).length >= 3) unlockAchievement("town_builder");
    if (game.has("pet_shiba")) unlockAchievement("pet_owner");
  }

  function exportTownPostcard() {
    if (!game || !mapEngine) return;
    if (!is3DMode || !mapEngine.capturePostcardDataUrl) {
      pushBanner("请先切换到 3D 模式再拍立体小镇明信片哦！");
      return;
    }
    if (FX.shutter) FX.shutter();
    const url = mapEngine.capturePostcardDataUrl({
      name: game.name,
      age: game.age,
      district: mapEngine.getDistrict(mapEngine.player.x, mapEngine.player.y)
    });
    const a = document.createElement("a");
    a.download = `人生小镇3D明信片-${game.name}-${game.age}岁.png`;
    a.href = url;
    a.click();
    pushBanner("咔嚓！已保存一张 3D 小镇纪念明信片！");
  }

  function applyEffects(effect) {
    if (!effect) return;
    let offset = 0;
    const pop = (txt, good) => {
      if (!mapEngine) return;
      mapEngine.addFloater(txt, good ? "#1f7a49" : "#bf3b2b", mapEngine.player.x + (offset % 2 === 0 ? -14 : 14), mapEngine.player.y - offset * 18);
      offset++;
    };

    if (typeof effect.CASH === "number" && effect.CASH !== 0) {
      // 学识/职场技能提升正向现金收益
      let amt = effect.CASH;
      if (amt > 100 && game.getSkillLv("work") > 1) {
        amt = Math.round(amt * (1 + (game.getSkillLv("work") - 1) * 0.12));
      }
      game.cash = Math.max(0, game.cash + amt);
      pop(amt > 0 ? `+${fmtMoney(amt)}` : `-${fmtMoney(Math.abs(amt))}`, amt > 0);
    }
    if (typeof effect.ENERGY === "number" && effect.ENERGY !== 0) {
      game.energy = Math.min(game.maxEnergy + 2, Math.max(0, game.energy + effect.ENERGY));
      pop(`精力 ${effect.ENERGY > 0 ? "+" + effect.ENERGY : effect.ENERGY}`, effect.ENERGY > 0);
    }
    if (typeof effect.HP === "number" && effect.HP !== 0) {
      game.hp = Math.max(0, Math.min(100, game.hp + effect.HP));
      pop(`健康 ${effect.HP > 0 ? "+" + effect.HP : effect.HP}`, effect.HP > 0);
    }
    for (const [k, v] of Object.entries(effect)) {
      if (!(k in game.stats) || !v) continue;
      game.stats[k] += v;
      pop(`${STAT_NAMES[k]} ${v > 0 ? "+" + v : v}`, v > 0);
    }

    if (game.hp <= 0 && game.alive) {
      const fee = Math.min(game.cash, 1500);
      game.cash -= fee;
      game.hp = 55;
      game.stats.STR -= 1;
      const msg = `劳累过度晕倒在街上，被送进社区卫生院挂急诊花了 ${fmtMoney(fee)}，体质-1！`;
      addLog(game.age, msg);
      pushBanner(msg);
      FX.bad();
    }
  }

  function updateHud() {
    if (!game) return;
    $("hud-age").textContent = String(game.age);
    const env = mapEngine ? mapEngine.getEnvironmentInfo() : { season: "春", time: "清晨", weather: "晴" };
    $("hud-env").textContent = `${env.season} · ${env.time} · ${env.weather}`;
    $("hud-name").textContent = game.name;

    const veh = DATA.VEHICLES.find((v) => v.id === game.vehicle) || DATA.VEHICLES[0];
    $("hud-status-line").textContent = `${game.job} · ${veh.name}`;
    $("hud-CASH").textContent = fmtMoney(game.cash);
    $("hud-HP").textContent = String(game.hp);
    document.querySelector(".hp-stat").classList.toggle("low", game.hp < 40);

    Object.keys(STAT_NAMES).forEach((k) => { $(`hud-${k}`).textContent = String(game.stats[k]); });

    const dots = $("hud-energy-dots");
    dots.innerHTML = "";
    for (let i = 0; i < Math.max(game.maxEnergy, game.energy); i++) {
      const span = document.createElement("span");
      span.className = `e-dot${i < game.energy ? " full" : ""}`;
      dots.appendChild(span);
    }

    $("hud-friend-count").textContent = String(Object.values(game.affinities).filter((v) => v > 0).length);
    $("hud-bag-count").textContent = String(game.getBagTotal());
    const hudAch = $("hud-ach-count");
    if (hudAch) hudAch.textContent = String((save.achievements || []).length);
    checkAchievements();
    updateQuestTracker();
    saveActiveRun();
  }

  // ==================== 对话框 + 委托 + 送礼 ====================
  function drawPortrait(info) {
    const c = $("dlg-portrait-canvas");
    const ctx = c.getContext("2d");
    ctx.clearRect(0, 0, c.width, c.height);

    if (info.type === "npc") {
      const cfg = info.target.cfg;
      window.drawCharacterSprite(ctx, 32, 42, {
        shirt: cfg.shirt, hair: cfg.hair, skin: cfg.skin,
        age: cfg.id === "npc_wang" || cfg.id === "npc_mo" ? 68 : 26,
        facing: "down", walkPhase: 0, isCat: Boolean(cfg.isCat), scale: 1.5
      });
    } else if (info.type === "garden") {
      ctx.fillStyle = "#5c3e26";
      ctx.fillRect(10, 32, 44, 22);
      ctx.fillStyle = "#489c3c";
      ctx.fillRect(28, 16, 8, 20);
      ctx.fillStyle = "#f4c430";
      ctx.fillRect(22, 10, 20, 12);
    } else if (info.type === "encounter") {
      ctx.fillStyle = "#bf3b2b";
      ctx.fillRect(14, 14, 36, 36);
      ctx.fillStyle = "#fff";
      ctx.font = '700 24px "Songti SC", serif';
      ctx.textAlign = "center";
      ctx.fillText("奇", 32, 40);
    } else {
      const b = info.target;
      ctx.fillStyle = b.roof || "#5c9449";
      ctx.beginPath();
      ctx.moveTo(8, 30); ctx.lineTo(32, 12); ctx.lineTo(56, 30); ctx.closePath();
      ctx.fill();
      ctx.fillStyle = b.wall || "#e9e0ce";
      ctx.fillRect(14, 30, 36, 26);
      ctx.fillStyle = "#6e472b";
      ctx.fillRect(27, 40, 10, 16);
    }
  }

  function handleInteract(info) {
    if (!game || !game.alive) return;
    FX.talk();
    mapEngine.paused = true;

    let payload;
    if (info.type === "npc") {
      payload = info.target.cfg.buildDialogue(game, info.target.cfg);
      const npcId = info.target.id;
      const extraOpts = [];
      const nw = getNetWorth();

      // 1. 注入可交付任务（?）
      for (const q of EXT.QUESTS) {
        if (game.quests[q.id] === "active" && q.checkTurnIn(game, npcId, nw)) {
          extraOpts.push({
            label: `【交付委托】${q.title}`,
            run: () => {
              game.quests[q.id] = "done";
              return q.onComplete(game);
            }
          });
        }
      }
      // 2. 注入可接取任务（!）
      for (const q of EXT.QUESTS) {
        if (game.quests[q.id] === "available" && q.giverNpc === npcId) {
          extraOpts.push({
            label: `【接取委托】${q.title}`,
            run: () => {
              game.quests[q.id] = "active";
              if (q.onAccept) q.onAccept(game);
              return { text: `已接取委托「${q.title}」：${q.desc}` };
            }
          });
        }
      }
      // 3. 注入「送背包礼物」按钮
      if (game.getBagTotal() > 0) {
        extraOpts.push({
          label: `送一件背包里的礼物（共${game.getBagTotal()}件）`,
          openGiftMenu: true
        });
      }

      payload.options = extraOpts.concat(payload.options || []);
    } else if (info.type === "garden") {
      payload = buildGardenMenu(info.target.index);
    } else {
      payload = info.target.getMenu(game);
      if (info.target.id === "home") {
        const enterOpt = {
          label: "推门进屋（进入 3D 像素室内小屋 · 休息/学习/灶台烹饪）",
          run: () => {
            setTimeout(() => enterHomeInteriorUI(), 30);
            return { text: "推开家门，走进温暖的小屋…" };
          }
        };
        const cookOpt = {
          label: "打开自家灶台食谱（烹饪小镇料理）",
          run: () => {
            setTimeout(() => { closeDialogue(); openDrawer("kitchen"); }, 30);
            return { text: "系上围裙，准备开火下厨！" };
          }
        };
        payload.options = [enterOpt, cookOpt].concat(payload.options || []);
      }
      if (info.target.id === "park" && !game.has("pet_shiba")) {
        const adoptOpt = {
          label: "领养 3D 体素小柴犬「阿柴」（¥300，陪你逛遍全镇）",
          disabled: game.cash < 300,
          run: () => {
            game.flags.add("pet_shiba");
            if (mapEngine && mapEngine.setPetActive) mapEngine.setPetActive(true);
            return {
              text: "小柴犬「阿柴」摇着尾巴扑进了你怀里！以后无论逛街、过桥还是跳跃，它都会在身后屁颠屁颠跟着你！",
              effect: { CASH: -300, SPR: 6 },
              log: "在中心公园领养了 3D 小柴犬「阿柴」，成了全镇最拉风的铲屎官。"
            };
          }
        };
        payload.options = [adoptOpt].concat(payload.options || []);
      }
    }

    drawPortrait(info);
    renderDialogueBox(payload, info);
  }

  function buildGardenMenu(plotIdx) {
    const EX = window.TownExtras3D;
    if (!game.garden) game.garden = [null, null, null, null];
    const st = game.garden[plotIdx];
    const crops = EX ? Object.values(EX.CROP_DEFS) : [];

    if (!st || !st.cropId) {
      return {
        speaker: `自家菜园 · 第 ${plotIdx + 1} 号地块`,
        role: "空肥沃土块",
        text: "门前这块像素小菜园土质松软，种点菜或花不仅看着治愈，成熟收获后还能吃、卖钱或送给街坊！",
        options: crops.map((c) => ({
          label: `播下【${c.name}】种子（¥${c.seedCost}）`,
          disabled: game.cash < c.seedCost,
          run: () => {
            game.garden[plotIdx] = { cropId: c.id, stage: 0, watered: false };
            if (mapEngine && mapEngine.syncGardenPlots) mapEngine.syncGardenPlots(game.garden);
            return {
              text: `撒下了【${c.name}】种子！过年自动成长，也可以直接浇水催熟哦。`,
              effect: { CASH: -c.seedCost, SPR: 1 }
            };
          }
        }))
      };
    }

    const def = (EX && EX.CROP_DEFS[st.cropId]) || { name: "作物", itemId: "crop_tomato" };
    if (st.stage >= 2) {
      return {
        speaker: `自家菜园 · 第 ${plotIdx + 1} 号地块`,
        role: `${def.name} · 已成熟`,
        text: `种下的【${def.name}】沉甸甸地挂满枝头、闪闪发亮，现在就能亲手收获进背包！`,
        options: [
          {
            label: `收获【${def.name}】×2 收入背包`,
            run: () => {
              game.addItem(def.itemId, 2);
              game.garden[plotIdx] = null;
              if (mapEngine && mapEngine.syncGardenPlots) mapEngine.syncGardenPlots(game.garden);
              unlockAchievement("green_thumb");
              return {
                text: `大丰收！收获了 2 份【${def.name}】放入背包（可去背包直接吃、卖钱，或送给喜欢的镇民）！`,
                effect: { SPR: 3 },
                log: `在自家 3D 小菜园收获了满满的${def.name}。`
              };
            }
          }
        ]
      };
    }

    return {
      speaker: `自家菜园 · 第 ${plotIdx + 1} 号地块`,
      role: `${def.name} · ${st.stage === 0 ? "嫩芽期" : "抽苗期"}`,
      text: `【${def.name}】正在晒太阳长大。花点小力气给它浇水施肥，可以立刻催熟一个阶段！`,
      options: [
        {
          label: "细心浇水施肥（消耗 1 精力，立刻成长一阶段）",
          costEnergy: 1,
          disabled: game.energy <= 0,
          run: () => {
            st.stage = Math.min(2, (st.stage || 0) + 1);
            st.watered = true;
            if (mapEngine && mapEngine.syncGardenPlots) mapEngine.syncGardenPlots(game.garden);
            return {
              text: st.stage >= 2
                ? `浇完水后【${def.name}】嗖地长成成熟体啦！再点一下就能立刻收获！`
                : `浇完水后【${def.name}】抽出翠绿新叶，再长一阶段就能丰收！`,
              effect: { SPR: 2 }
            };
          }
        },
        {
          label: "铲除重种",
          run: () => {
            game.garden[plotIdx] = null;
            if (mapEngine && mapEngine.syncGardenPlots) mapEngine.syncGardenPlots(game.garden);
            return { text: "已清理地块，可以重新播下喜欢的种子。" };
          }
        }
      ]
    };
  }

  function showGiftMenu(npcInfo) {
    const npcId = npcInfo.target.id;
    const npcName = npcInfo.target.cfg.name;
    const items = Object.entries(game.bag).filter(([, cnt]) => cnt > 0);
    const prefs = EXT.NPC_LIKES[npcId] || { love: [], hate: [] };

    const opts = items.map(([itemId, cnt]) => {
      const it = EXT.ITEMS[itemId];
      return {
        label: `送【${it.name}】×1（剩余${cnt}）`,
        run: () => {
          game.removeItem(itemId, 1);
          if (itemId === "dish_lucky_box") {
            return {
              text: `${npcName}双手接过【${it.name}】，惊喜得合不拢嘴：“这么讲究的大礼盒，你手艺和心意都绝了！”（好感狂飙！）`,
              affinity: 45,
              effect: { SPR: 4 }
            };
          }
          if (prefs.love.includes(itemId) || itemId.startsWith("dish_")) {
            return {
              text: itemId.startsWith("dish_")
                ? `${npcName}尝了一口你亲手做的【${it.name}】，竖起大拇指：“比饭馆还香！太有口福了！”（好感暴涨！）`
                : `${npcName}眼睛瞬间亮了：“天呐！你咋知道我最爱【${it.name}】！太谢谢你啦！”（好感暴涨！）`,
              affinity: 28,
              effect: { SPR: 3 }
            };
          }
          if (prefs.hate.includes(itemId)) {
            return {
              text: `${npcName}盯着手里的【${it.name}】沉默了五秒：“……兄弟你是不是对我有意见？”`,
              affinity: -6,
              effect: { SPR: -1 }
            };
          }
          return {
            text: `${npcName}笑着收下了【${it.name}】：“客气啥，有心了！”`,
            affinity: 12,
            effect: { SPR: 1 }
          };
        }
      };
    });
    opts.push({ label: "算了，改天再送", close: true });

    renderDialogueBox({
      speaker: `送礼物给 ${npcName}`,
      role: "选一件心意",
      affinity: game.getAffinity(npcId),
      text: "挑一样背包里的东西递过去吧（投其所好交情暴涨，别乱送破胶鞋！）：",
      options: opts
    }, npcInfo);
  }

  function triggerStreetEncounter() {
    if (!game || !game.alive || game.encounteredThisYear || mapEngine.paused) return;
    game.encounteredThisYear = true;
    const enc = DATA.STREET_ENCOUNTERS[Math.floor(Math.random() * DATA.STREET_ENCOUNTERS.length)];
    FX.talk();
    mapEngine.paused = true;
    drawPortrait({ type: "encounter" });
    renderDialogueBox({
      speaker: enc.title,
      role: "街头突发",
      text: enc.text,
      options: enc.options.map((o) => ({
        label: o.label,
        disabled: typeof o.disabled === "function" ? o.disabled(game) : Boolean(o.disabled),
        run: o.run
      }))
    }, { type: "encounter" });
  }

  function renderDialogueBox(payload, sourceInfo) {
    $("dlg-speaker").textContent = payload.speaker;
    $("dlg-role").textContent = payload.role || "";

    const affEl = $("dlg-affinity");
    if (typeof payload.affinity === "number") {
      affEl.textContent = `交情 ${payload.affinity}`;
      affEl.classList.remove("hidden");
    } else {
      affEl.classList.add("hidden");
    }

    setDialogueTextWithTypewriter(payload.text);

    const optsBox = $("dlg-options");
    optsBox.innerHTML = "";
    (payload.options || []).forEach((opt) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "dlg-opt-btn";
      btn.textContent = opt.label;
      btn.disabled = Boolean(opt.disabled);

      btn.addEventListener("click", () => {
        if (opt.close) { closeDialogue(); return; }
        if (opt.openGiftMenu && sourceInfo.type === "npc") {
          showGiftMenu(sourceInfo);
          return;
        }

        const res = opt.run ? opt.run(game) : null;
        if (!res) { closeDialogue(); return; }

        if (res.advanceYear) { closeDialogue(); advanceYear(); return; }
        if (res.openFishing) { closeDialogue(); openFishingGame(); return; }
        if (res.openStockMarket) { closeDialogue(); openStockModal(); return; }

        if (sourceInfo.type === "npc") game.chattedThisYear.add(sourceInfo.target.id);
        if (sourceInfo.type === "building") {
          if (sourceInfo.target.id === "school") game.addSkillXp("study", 16);
          if (sourceInfo.target.id === "office") game.addSkillXp("work", 16);
        }
        if (res.skillXp) {
          for (const [sk, xp] of Object.entries(res.skillXp)) game.addSkillXp(sk, xp);
        }
        if (res.energy) {
          game.energy = Math.max(0, game.energy + res.energy);
          mapEngine.advanceTimeOfDay();
        }
        if (res.giveItem) game.addItem(res.giveItem.id, res.giveItem.count || 1);
        if (res.setVehicle) { game.vehicle = res.setVehicle; mapEngine.setVehicle(res.setVehicle); }
        if (res.setHouse) game.house = res.setHouse;
        if (res.setJob) game.job = res.setJob;
        if (res.addFlag) game.flags.add(res.addFlag);
        if (res.addFlags) res.addFlags.forEach((f) => game.flags.add(f));
        if (res.effect) applyEffects(res.effect);
        if (res.affinity && sourceInfo.type === "npc") {
          const newAff = game.addAffinity(sourceInfo.target.id, res.affinity);
          affEl.textContent = `交情 ${newAff}`;
        }

        const netBad = res.effect && ((res.effect.CASH || 0) < 0 && !(res.setVehicle || res.setHouse || res.giveItem || (res.effect.SPR || 0) > 0));
        if (netBad) FX.bad();
        else FX.good();

        addLog(game.age, res.text);
        updateHud();

        setDialogueTextWithTypewriter(res.text);
        optsBox.innerHTML = "";
        const doneBtn = document.createElement("button");
        doneBtn.type = "button";
        doneBtn.className = "dlg-opt-btn";
        doneBtn.textContent = "知道了（继续逛）";
        doneBtn.addEventListener("click", closeDialogue);
        optsBox.appendChild(doneBtn);
      });

      optsBox.appendChild(btn);
    });

    $("dialogue-box").classList.remove("hidden");
  }

  function closeDialogue() {
    $("dialogue-box").classList.add("hidden");
    if (mapEngine) mapEngine.paused = false;
  }

  // ==================== 钓鱼小游戏（受垂钓技能加成，钓上来进背包！） ====================
  function openFishingGame() {
    if (game.energy <= 0) return;
    mapEngine.paused = true;
    fishActive = true;
    fishPos = 10;
    fishDir = 1;

    // 垂钓等级越高，绿色区间越宽！
    const fishLv = game.getSkillLv("fish");
    const greenW = Math.min(60, 34 + (fishLv - 1) * 6);
    const greenLeft = (100 - greenW) / 2;
    const greenEl = document.querySelector(".fish-zone-green");
    greenEl.style.left = greenLeft + "%";
    greenEl.style.width = greenW + "%";

    $("fishing-tip").textContent = `当前垂钓 Lv.${fishLv}（绿区宽度 ${greenW}%）！进绿区点「猛拉鱼竿」或按空格，命中金条更易出稀罕大鱼！`;
    $("fishing-result").classList.add("hidden");
    $("btn-fish-pull").classList.remove("hidden");
    $("btn-fish-done").classList.add("hidden");
    $("modal-fishing").classList.remove("hidden");

    const tick = () => {
      if (!fishActive) return;
      fishPos += fishDir * 1.85;
      if (fishPos >= 98) { fishPos = 98; fishDir = -1; }
      if (fishPos <= 2) { fishPos = 2; fishDir = 1; }
      $("fish-cursor").style.left = fishPos + "%";
      fishAnimId = requestAnimationFrame(tick);
    };
    fishAnimId = requestAnimationFrame(tick);
  }

  function pullFishingRod() {
    if (!fishActive) return;
    fishActive = false;
    cancelAnimationFrame(fishAnimId);

    game.energy = Math.max(0, game.energy - 1);
    mapEngine.advanceTimeOfDay();
    game.addSkillXp("fish", 20);

    const fishLv = game.getSkillLv("fish");
    const greenW = Math.min(60, 34 + (fishLv - 1) * 6);
    const gMin = (100 - greenW) / 2;
    const gMax = gMin + greenW;

    const inGold = fishPos >= 45 && fishPos <= 55;
    const inGreen = fishPos >= gMin && fishPos <= gMax;

    let msg = "";
    if (!inGreen) {
      FX.bad();
      msg = "拉空了！鱼儿拍拍尾巴游走了，不过积累了垂钓手感（垂钓经验+20）。";
    } else {
      FX.good();
      let picked = DATA.FISH_POOL[0];
      if (inGold) {
        picked = Math.random() < (game.has("lucky") ? 0.55 : 0.35 + fishLv * 0.04)
          ? DATA.FISH_POOL[4]
          : DATA.FISH_POOL[3];
      } else {
        let r = Math.random();
        for (const f of DATA.FISH_POOL) {
          r -= f.chance;
          if (r <= 0) { picked = f; break; }
        }
      }
      game.addItem(picked.itemId, 1);
      if (picked.itemId === "fish_koi") unlockAchievement("koi_master");
      msg = inGold
        ? `神级提竿！！钓上一条【${picked.name}】（价值 ${fmtMoney(picked.price)}），已收入背包！可在背包卖钱或送给熟人/大橘！`
        : `漂亮！钓上来【${picked.name}】（价值 ${fmtMoney(picked.price)}），已收入背包！`;
      applyEffects({ SPR: picked.spr });
    }

    addLog(game.age, msg);
    updateHud();
    $("fishing-result").textContent = msg;
    $("fishing-result").classList.remove("hidden");
    $("btn-fish-pull").classList.add("hidden");
    $("btn-fish-done").classList.remove("hidden");
  }

  function closeFishingModal() {
    fishActive = false;
    cancelAnimationFrame(fishAnimId);
    $("modal-fishing").classList.add("hidden");
    if (mapEngine) mapEngine.paused = false;
  }

  // ==================== 实时股市弹窗 ====================
  function openStockModal() {
    mapEngine.paused = true;
    renderStockModal();
    $("modal-stocks").classList.remove("hidden");
  }

  function renderStockModal() {
    $("stocks-cash-line").textContent = `可用现金：${fmtMoney(game.cash)} · 持仓市值：${fmtMoney(getStockPortfolioValue())}`;
    const body = $("stocks-body");
    body.innerHTML = "";

    game.stocks.forEach((st) => {
      const diff = st.prevPrice ? Math.round(((st.price - st.prevPrice) / st.prevPrice) * 100) : 0;
      const cls = diff >= 0 ? "up" : "down";
      const sign = diff >= 0 ? "+" : "";

      const card = document.createElement("div");
      card.className = "stock-card";
      card.innerHTML = `
        <div>
          <div class="stock-name-row">
            <strong>${st.name}</strong>
            <span class="stock-code">#${st.code}</span>
            <span class="stock-chg ${cls}">${sign}${diff}%</span>
          </div>
          <div class="muted" style="font-size:12px;">${st.desc} · 持有 <strong>${st.shares}</strong> 股（市值 ${fmtMoney(st.shares * st.price)}）</div>
        </div>
        <div style="text-align:right;">
          <div class="stock-price">${fmtMoney(st.price)}/股</div>
          <div class="stock-btns" style="margin-top:6px;">
            <button type="button" data-buy="10" ${game.cash < st.price * 10 ? "disabled" : ""}>买10股</button>
            <button type="button" data-buy="100" ${game.cash < st.price * 100 ? "disabled" : ""}>买100股</button>
            <button type="button" data-sell="all" ${st.shares <= 0 ? "disabled" : ""}>全卖</button>
          </div>
        </div>
      `;

      card.querySelectorAll("[data-buy]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const qty = Number(btn.dataset.buy);
          const cost = qty * st.price;
          if (game.cash < cost) return;
          game.cash -= cost;
          st.costBasis = (st.costBasis || 0) + cost;
          st.shares += qty;
          FX.click();
          updateHud();
          renderStockModal();
        });
      });

      card.querySelector('[data-sell="all"]').addEventListener("click", () => {
        if (st.shares <= 0) return;
        const revenue = st.shares * st.price;
        if (st.costBasis && revenue > st.costBasis) unlockAchievement("stock_god");
        game.cash += revenue;
        st.shares = 0;
        st.costBasis = 0;
        FX.good();
        updateHud();
        renderStockModal();
      });

      body.appendChild(card);
    });
  }

  function closeStockModal() {
    $("modal-stocks").classList.add("hidden");
    if (mapEngine) mapEngine.paused = false;
  }

  // ==================== 推进一年 ====================
  function advanceYear() {
    if (!game || !game.alive) return;
    closeDialogue();
    if (mapEngine && mapEngine.isInInterior && mapEngine.isInInterior()) exitHomeInteriorUI();

    game.age += 1;
    game.energy = game.maxEnergy;
    game.chattedThisYear.clear();
    game.encounteredThisYear = false;
    if (game.age >= 12 && game.age < 18 && game.job === "小学生") game.job = "中学生";
    if (game.age >= 18 && (game.job === "小学生" || game.job === "中学生")) game.job = "自由青年";

    tickStocksForNewYear();

    // 自家 3D 菜园跨年自动生长一阶段
    if (Array.isArray(game.garden)) {
      let ripeCount = 0;
      game.garden.forEach((p) => {
        if (p && p.cropId && p.stage < 2) {
          p.stage = Math.min(2, p.stage + 1);
          p.watered = false;
          if (p.stage >= 2) ripeCount++;
        }
      });
      if (mapEngine && mapEngine.syncGardenPlots) mapEngine.syncGardenPlots(game.garden);
      if (ripeCount > 0) pushBanner(`自家院旁的 3D 小菜园有 ${ripeCount} 块作物成熟啦，快回去收获！`);
    }

    const houseObj = DATA.HOUSES.find((h) => h.id === game.house) || DATA.HOUSES[0];
    if (game.age >= 18 && houseObj.rent > 0) game.cash = Math.max(0, game.cash - houseObj.rent);
    if (houseObj.spr > 0) game.stats.SPR += houseObj.spr;
    if (game.has("retired")) game.cash += 12000;
    // 小镇商铺投资年度分红（借鉴 SimCity / CubeCity 繁荣度经营）
    if (window.AnimeUpgrade3D && game.shopLevels) {
      let totalDiv = 0;
      let intBonus = 0;
      for (const s of window.AnimeUpgrade3D.SHOP_INVESTMENTS) {
        const lv = Number(game.shopLevels[s.id]) || 1;
        if (lv === 2) { totalDiv += s.lv2Div; if (s.intBonus) intBonus += s.intBonus; }
        else if (lv >= 3) { totalDiv += s.lv3Div; if (s.intBonus) intBonus += s.intBonus * 2; }
      }
      if (totalDiv > 0) {
        game.cash += totalDiv;
        if (intBonus > 0) game.stats.INT += intBonus;
        game.log(`商铺投资年度分红到账 +${fmtMoney(totalDiv)}${intBonus ? `（书院书香 智力+${intBonus}）` : ""}！`);
        pushBanner(`小镇商铺年度分红到账 +${fmtMoney(totalDiv)}！`);
      }
    }
    game.hp = Math.min(100, game.hp + (game.age < 50 ? 12 : 5));

    const env = mapEngine.setSeasonAndWeather(game.age);
    FX.year();
    const wLabel = env.weather === "rain" ? "小雨" : env.weather === "snow" ? "飘雪" : "晴";
    showYearCurtain(game.age, env.season.name, wLabel);

    if (game.age >= 14 && game.stats.STR <= -3 && !game.has("golden_core")) {
      endLife("长年透支身体没扛住，提前告别了小镇。");
      return;
    }

    const deathThreshold = (game.has("opened_box") ? 120 : game.has("golden_core") ? 105 : 68) + Math.max(0, game.stats.STR) * 2.2;
    if (game.age >= 128 || (game.age >= deathThreshold && Math.random() < 0.25 + (game.age - deathThreshold) * 0.08)) {
      endLife(`在一个${env.season.name}天午后，你在窗边晒着太阳安详合眼，享年 ${game.age} 岁。`);
      return;
    }

    const cands = DATA.ANNUAL_EVENTS.filter((ev) => {
      if (game.age < ev.minAge || game.age > ev.maxAge) return false;
      if (ev.once && game.triggeredEvents.has(ev.id)) return false;
      if (ev.cond && !ev.cond(game)) return false;
      return true;
    });

    const chosen = cands[0];
    if (chosen) {
      game.triggeredEvents.add(chosen.id);
      const txt = typeof chosen.text === "function" ? chosen.text(game) : chosen.text;
      const eff = typeof chosen.effect === "function" ? chosen.effect(game) : chosen.effect;
      if (eff) applyEffects(eff);
      if (chosen.addFlags) chosen.addFlags.forEach((f) => game.flags.add(f));
      addLog(game.age, txt);
      pushBanner(`${game.age}岁（${env.season.name}）：${txt}`);
      if (chosen.death) { endLife(txt); return; }
    }

    updateHud();

    // 每隔 3 年触发一场四季小镇节庆活动（在过年幕布结束后弹出）
    if (game.age >= 9 && game.age % 3 === 0 && EXT.FESTIVALS && EXT.FESTIVALS.length) {
      const fest = EXT.FESTIVALS[mapEngine.seasonIndex % EXT.FESTIVALS.length];
      setTimeout(() => {
        if (!game || !game.alive || !$("dialogue-box").classList.contains("hidden")) return;
        FX.talk();
        mapEngine.paused = true;
        drawPortrait({ type: "encounter" });
        renderDialogueBox({
          speaker: fest.title,
          role: "小镇节庆",
          text: fest.text,
          options: fest.options.map((o) => ({
            label: o.label,
            disabled: typeof o.disabled === "function" ? o.disabled(game) : Boolean(o.disabled),
            run: o.run
          }))
        }, { type: "encounter" });
      }, 920);
    }
  }

  // ==================== 人生结算与简历图 ====================
  function endLife(finalText) {
    game.alive = false;
    clearActiveRun();
    addLog(game.age, finalText);
    FX.end();

    const netWorth = getNetWorth();
    const s = game.stats;
    const statSum = s.CHR + s.INT + s.STR + s.SPR;
    const wealthScore = Math.min(120, Math.round(Math.log10(Math.max(100, netWorth)) * 22));
    const friendBonus = Object.values(game.affinities).filter((v) => v >= 60).length * 16;
    const questBonus = Object.values(game.quests).filter((st) => st === "done").length * 15;
    let flagBonus = 0;
    if (game.has("ascended")) flagBonus += 80;
    if (game.has("opened_box")) flagBonus += 70;
    if (game.has("tech_unicorn")) flagBonus += 50;
    if (game.has("bought_villa")) flagBonus += 40;
    if (game.has("married")) flagBonus += 25;

    const totalScore = Math.max(20, Math.round(game.age * 1.1 + statSum * 2.2 + wealthScore + friendBonus + questBonus + flagBonus));
    let rank = "丁";
    if (totalScore >= 370) rank = "传";
    else if (totalScore >= 290) rank = "甲";
    else if (totalScore >= 215) rank = "乙";
    else if (totalScore >= 145) rank = "丙";

    let headline = "平平淡淡真福气";
    if (game.has("ascended")) headline = "当着全镇的面飞升了";
    else if (game.has("opened_box")) headline = "真撑到百岁开了盒子";
    else if (netWorth >= 1000000) headline = "小镇首富 · 百万身家";
    else if (game.has("bought_villa")) headline = "坐拥滨河大平层";
    else if (rank === "传" || rank === "甲") headline = "小镇头号狠人";
    else if (rank === "乙") headline = "活得挺明白";

    const epitaph = `${game.name}在人生小镇走完 ${game.age} 载春秋，终局总身家 ${fmtMoney(netWorth)}。${finalText}`;

    checkAchievements();
    save.runs += 1;
    if (game.age > save.bestAge) save.bestAge = game.age;
    if (totalScore > save.bestScore) save.bestScore = totalScore;
    writeSave(save);
    refreshCover();

    game.summary = { rank, headline, epitaph, totalScore, netWorth };

    $("sum-rank").textContent = rank;
    $("sum-headline").textContent = headline;
    $("sum-epitaph").textContent = epitaph;
    $("sum-score").textContent = String(totalScore);
    $("sum-age").textContent = `享年 ${game.age} 岁`;

    const houseObj = DATA.HOUSES.find((h) => h.id === game.house);
    const vehObj = DATA.VEHICLES.find((v) => v.id === game.vehicle);
    $("sum-stats").innerHTML = [
      `<div class="sum-stat-line"><span>总身家（含房车股票）</span><strong>${fmtMoney(netWorth)}</strong></div>`,
      `<div class="sum-stat-line"><span>房产 / 座驾</span><strong>${houseObj.name} / ${vehObj.name}</strong></div>`,
      ...Object.keys(STAT_NAMES).map((k) => `<div class="sum-stat-line"><span>${STAT_NAMES[k]}</span><strong>${game.stats[k]}</strong></div>`)
    ].join("");

    const friendList = DATA.NPCS
      .map((n) => ({ name: n.name, role: n.role, aff: game.getAffinity(n.id) }))
      .filter((x) => x.aff > 0)
      .sort((a, b) => b.aff - a.aff);

    $("sum-friends").innerHTML = friendList.length
      ? friendList.map((f) => `<div class="sum-stat-line"><span>${f.name}（${f.role}）</span><strong>交情 ${f.aff}</strong></div>`).join("")
      : `<span class="muted">这辈子独来独往，没怎么串门。</span>`;

    $("sum-highlights").innerHTML = game.logs.slice(-14).reverse().map((l) =>
      `<div class="log-row"><strong>${l.age}岁</strong>${l.text}</div>`
    ).join("");

    showScreen("summary");
  }

  function exportSummaryPoster() {
    if (!game || !game.summary) return;
    const W = 720, H = 960;
    const c = document.createElement("canvas");
    c.width = W; c.height = H;
    const ctx = c.getContext("2d");

    ctx.fillStyle = "#ece5d5";
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = "#faf6ec";
    ctx.fillRect(28, 28, W - 56, H - 56);
    ctx.strokeStyle = "#b6aa93";
    ctx.lineWidth = 2;
    ctx.strokeRect(28, 28, W - 56, H - 56);

    ctx.fillStyle = "#686153";
    ctx.font = '600 18px "Microsoft YaHei", sans-serif';
    ctx.fillText("人生小镇 · 居民履历", 58, 76);
    ctx.textAlign = "right";
    ctx.fillText(`享年 ${game.age} 岁 · 总身家 ${fmtMoney(game.summary.netWorth)}`, W - 58, 76);
    ctx.textAlign = "left";

    ctx.fillStyle = "#221f1a";
    ctx.font = '700 38px "Songti SC", "SimSun", serif';
    ctx.fillText(game.name, 58, 146);
    ctx.fillStyle = "#bf3b2b";
    ctx.font = '700 22px "Songti SC", "SimSun", serif';
    ctx.fillText(game.summary.headline, 58, 186);

    ctx.save();
    ctx.translate(W - 108, 152);
    ctx.rotate(-0.08);
    ctx.strokeStyle = "#bf3b2b";
    ctx.lineWidth = 4;
    ctx.strokeRect(-36, -36, 72, 72);
    ctx.fillStyle = "#bf3b2b";
    ctx.textAlign = "center";
    ctx.font = '700 40px "Songti SC", "SimSun", serif';
    ctx.fillText(game.summary.rank, 0, 15);
    ctx.restore();
    ctx.textAlign = "left";

    const keys = Object.keys(STAT_NAMES);
    const cw = (W - 116 - 30) / 4;
    keys.forEach((k, i) => {
      const x = 58 + i * (cw + 10);
      ctx.fillStyle = "#f1eadb";
      ctx.fillRect(x, 224, cw, 82);
      ctx.fillStyle = "#221f1a";
      ctx.textAlign = "center";
      ctx.font = '700 28px Georgia, serif';
      ctx.fillText(String(game.stats[k]), x + cw / 2, 266);
      ctx.fillStyle = "#686153";
      ctx.font = '500 14px "Microsoft YaHei", sans-serif';
      ctx.fillText(STAT_NAMES[k], x + cw / 2, 292);
    });
    ctx.textAlign = "left";

    ctx.fillStyle = "#686153";
    ctx.font = '700 16px "Microsoft YaHei", sans-serif';
    ctx.fillText("小镇记事摘录", 58, 354);

    let y = 392;
    game.logs.slice(-9).forEach((l) => {
      ctx.fillStyle = "#bf3b2b";
      ctx.font = '700 16px "Microsoft YaHei", sans-serif';
      ctx.fillText(`${l.age}岁`, 58, y);
      ctx.fillStyle = "#221f1a";
      ctx.font = '400 16px "Microsoft YaHei", sans-serif';
      const line = l.text.length > 34 ? l.text.slice(0, 33) + "…" : l.text;
      ctx.fillText(line, 118, y);
      y += 42;
    });

    const a = document.createElement("a");
    a.download = `人生小镇-${game.name}-${game.summary.rank}.png`;
    a.href = c.toDataURL("image/png");
    a.click();
  }

  // ==================== 背包 / 委托与技能 / 导览 / 熟人 / 记事 ====================
  function openDrawer(type) {
    FX.click();
    const body = $("modal-body");

    if (type === "invest") {
      const shops = (window.AnimeUpgrade3D && window.AnimeUpgrade3D.SHOP_INVESTMENTS) || [];
      if (!game.shopLevels) game.shopLevels = {};
      let prosperity = 0;
      let yearlyDiv = 0;
      shops.forEach((s) => {
        const lv = Number(game.shopLevels[s.id]) || 1;
        prosperity += (lv - 1) * 18;
        if (lv === 2) yearlyDiv += s.lv2Div;
        if (lv >= 3) yearlyDiv += s.lv3Div;
      });
      $("modal-title").textContent = "小镇商铺投资 · 繁荣度与 3D 升级";
      body.innerHTML = `
        <div class="invest-summary">
          <div><strong>小镇繁荣度：</strong>${prosperity} / ${shops.length * 36}</div>
          <div><strong>每年分红：</strong>${fmtMoney(yearlyDiv)}/年 · <strong>现金：</strong>${fmtMoney(game.cash)}</div>
        </div>
        <div class="hb-intro">投资升级小镇地标后，不仅每年过年自动领分红，<strong>3D 小镇里的对应建筑会立刻挂上日式灯笼、鲜花木箱、二层阁楼与发光招牌</strong>！</div>
        ${shops.map((s) => {
          const lv = Number(game.shopLevels[s.id]) || 1;
          const nextCost = lv === 1 ? s.lv2Cost : lv === 2 ? s.lv3Cost : 0;
          const nextDiv = lv === 1 ? s.lv2Div : lv === 2 ? s.lv3Div : s.lv3Div;
          const canBuy = nextCost > 0 && game.cash >= nextCost;
          return `
            <div class="invest-card">
              <div>
                <strong>${s.name}</strong><span class="invest-lv-badge">Lv.${lv}</span>
                <div class="muted" style="font-size:12px;margin-top:3px;">${s.desc}</div>
                <div style="font-size:12px;margin-top:4px;color:#7c4a15;">
                  ${lv >= 3 ? `已满级 · 每年分红 ${fmtMoney(s.lv3Div)}` : `升级至 Lv.${lv + 1}：每年分红 ${fmtMoney(nextDiv)}`}
                </div>
              </div>
              ${lv >= 3
                ? `<button type="button" class="btn-secondary" disabled>已满级</button>`
                : `<button type="button" class="${canBuy ? "btn-primary" : "btn-secondary"}" data-invest-shop="${s.id}" ${canBuy ? "" : "disabled"}>投资 ${fmtMoney(nextCost)}</button>`
              }
            </div>
          `;
        }).join("")}
      `;
      body.querySelectorAll("[data-invest-shop]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const sid = btn.dataset.investShop;
          const shop = shops.find((x) => x.id === sid);
          if (!shop) return;
          const lv = Number(game.shopLevels[sid]) || 1;
          const cost = lv === 1 ? shop.lv2Cost : lv === 2 ? shop.lv3Cost : 0;
          if (!cost || game.cash < cost) return;
          game.cash -= cost;
          game.shopLevels[sid] = lv + 1;
          game.stats.SPR += 2;
          FX.achieve();
          game.log(`投资 ${fmtMoney(cost)} 将【${shop.name}】升级到 Lv.${lv + 1}，3D 街景焕然一新！`);
          if (mapEngine && mapEngine.syncShopUpgrades) mapEngine.syncShopUpgrades(game.shopLevels);
          pushBanner(`【${shop.name}】已升至 Lv.${lv + 1}！快去 3D 小镇看看新外观！`);
          updateHud();
          saveActiveRun();
          openDrawer("invest");
        });
      });
    } else if (type === "kitchen") {
      $("modal-title").textContent = "自家灶台 · 小镇料理烹饪食谱";
      const recipes = EXT.RECIPES || [];
      body.innerHTML = `
        <div class="hb-intro">
          把<strong>自家菜园</strong>种出的作物、<strong>清溪河</strong>钓上的鲜鱼和<strong>阿梅早点铺</strong>买的食材组合下厨，做出高回血、回精力或高价送礼神品！
        </div>
        <div class="recipe-list">
          ${recipes.map((r) => {
            const outItem = EXT.ITEMS[r.out];
            const canCook = r.need.every(([id, cnt]) => game.getItemCount(id) >= cnt);
            const needHtml = r.need.map(([id, cnt]) => {
              const it = EXT.ITEMS[id];
              const have = game.getItemCount(id);
              return `<span class="${have >= cnt ? "ok" : "lack"}">${it ? it.name : id} ${have}/${cnt}</span>`;
            }).join(" + ");
            return `
              <div class="recipe-card">
                <div>
                  <strong>${outItem ? outItem.name : r.out}</strong>
                  <span class="muted" style="font-size:12px;margin-left:6px;">${r.tip}</span>
                  <div class="recipe-need">所需食材：${needHtml}</div>
                </div>
                <button type="button" class="${canCook ? "btn-primary" : "btn-secondary"}" data-cook="${r.id}" ${canCook ? "" : "disabled"}>
                  ${canCook ? "开火烹饪" : "食材不足"}
                </button>
              </div>
            `;
          }).join("")}
        </div>
      `;
      body.querySelectorAll("[data-cook]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const r = recipes.find((x) => x.id === btn.dataset.cook);
          if (!r) return;
          if (!r.need.every(([id, cnt]) => game.getItemCount(id) >= cnt)) return;
          r.need.forEach(([id, cnt]) => game.removeItem(id, cnt));
          game.addItem(r.out, 1);
          const outItem = EXT.ITEMS[r.out];
          if (FX.cook) FX.cook(); else FX.good();
          unlockAchievement("master_chef");
          addLog(game.age, `在自家灶台亲手做出了香喷喷的【${outItem.name}】！`);
          pushBanner(`出锅啦！成功烹饪【${outItem.name}】，已放入背包！`);
          updateHud();
          openDrawer("kitchen");
        });
      });
    } else if (type === "news") {
      $("modal-title").textContent = "清溪小镇早报 · 年度要闻与风声";
      const env = mapEngine ? mapEngine.getEnvironmentInfo() : { season: "春", time: "清晨", weather: "晴" };
      const nw = getNetWorth();
      const houseObj = DATA.HOUSES.find((h) => h.id === game.house) || DATA.HOUSES[0];
      const latestLog = game.logs.length ? game.logs[game.logs.length - 1].text : "清晨薄雾散去，小镇迎来元气满满的一天。";

      let headline = `小镇居民「${game.name}」稳扎稳打开启第 ${game.age} 岁新篇`;
      if (nw >= 1000000) headline = `全镇热议！居民「${game.name}」总身家突破百万大关！`;
      else if (game.house === "villa") headline = `喜讯！居民「${game.name}」乔迁清溪滨河大平层！`;
      else if (game.has("pet_shiba")) headline = `街坊暖闻：「${game.name}」携萌犬阿柴巡游全镇人气爆棚！`;
      else if ((game.placedDecors || []).length >= 3) headline = `镇容焕新：居民自建 ${(game.placedDecors || []).length} 处像素街景获赞！`;

      const gossips = [
        "【街坊八卦】老周小卖部今晨发现两包小鱼干神秘失踪，嫌疑猫「大橘」拒绝接受采访。",
        "【广场快讯】王大爷在中心公园象棋摊达成五连胜，放出豪言欢迎全镇高手挑战。",
        "【美食情报】阿梅早点铺今日秘制茶叶蛋入味极佳，搭配自家种的小番茄炒蛋堪称一绝。",
        "【河畔播报】清溪河今日水波清亮，有钓友目击金色大锦鲤在钓鱼栈道附近出没！"
      ];
      const gossip = gossips[game.age % gossips.length];

      body.innerHTML = `
        <div class="newspaper-sheet">
          <div class="news-masthead">
            <h4>清溪小镇早报</h4>
            <div class="news-meta">第 ${game.age} 岁 · ${env.season}季特刊 · 今日天气：${env.weather} · 主编：陈老师</div>
          </div>
          <div class="news-lead">
            <strong>头版头条：${headline}</strong>
            <p>本报讯：现年 ${game.age} 岁、居住于【${houseObj.name}】的镇民 ${game.name}（职业：${game.job}，总身家 ${fmtMoney(nw)}）近期动态备受关注。最新近况：${latestLog}</p>
          </div>
          <div class="news-cols">
            <div class="news-box">
              <strong>股市财经风声</strong>
              ${game.marketHint || "证券所今日交易平稳，建议关注蓝筹与科技股动向。"}
            </div>
            <div class="news-box">
              <strong>街坊奇闻八卦</strong>
              ${gossip}
            </div>
            <div class="news-box">
              <strong>生活小贴士</strong>
              去自家门口 3D 菜园种小番茄，再钓条鲫鱼回厨房煮「清溪鲜鱼汤」，补健康又涨体质！
            </div>
            <div class="news-box">
              <strong>今日互动推荐</strong>
              按 <strong>1-3</strong> 可在街上向镇民挥手比心赚好感，夜晚按 <strong>4</strong> 可燃放 3D 像素烟花！
            </div>
          </div>
        </div>
      `;
    } else if (type === "bag") {
      $("modal-title").textContent = "随身背包（可食用 / 变现 / 对话送礼）";
      const entries = Object.entries(game.bag).filter(([, cnt]) => cnt > 0);
      if (!entries.length) {
        body.innerHTML = `<p class="muted">背包空空如也！去地上捡发光物品、河边钓鱼、或去阿梅早点铺买煎饼/冰美式吧。</p>`;
      } else {
        body.innerHTML = `<div class="bag-grid">${entries.map(([id, cnt]) => {
          const it = EXT.ITEMS[id];
          return `
            <div class="bag-row">
              <div>
                <strong>${it.name} × ${cnt}</strong>
                <small>${it.desc}</small>
              </div>
              <div class="bag-btns">
                ${it.use ? `<button type="button" data-use="${id}">使用</button>` : ""}
                <button type="button" data-sell="${id}">卖掉 (+${fmtMoney(it.price)})</button>
              </div>
            </div>
          `;
        }).join("")}</div>`;

        body.querySelectorAll("[data-use]").forEach((btn) => {
          btn.addEventListener("click", () => {
            const id = btn.dataset.use;
            const it = EXT.ITEMS[id];
            if (game.removeItem(id, 1)) {
              FX.good();
              applyEffects(it.use);
              pushBanner(`使用了【${it.name}】！`);
              updateHud();
              openDrawer("bag");
            }
          });
        });

        body.querySelectorAll("[data-sell]").forEach((btn) => {
          btn.addEventListener("click", () => {
            const id = btn.dataset.sell;
            const it = EXT.ITEMS[id];
            if (game.removeItem(id, 1)) {
              FX.good();
              applyEffects({ CASH: it.price });
              pushBanner(`卖掉【${it.name}】获得 ${fmtMoney(it.price)}`);
              updateHud();
              openDrawer("bag");
            }
          });
        });
      }
    } else if (type === "quests") {
      $("modal-title").textContent = "生活技能与小镇委托";
      const skillsHtml = `<div class="skill-strip">${Object.values(EXT.SKILLS).map((sk) => {
        const xp = game.skills[sk.id] || 0;
        const lv = xpToLevel(xp);
        const pct = lv >= 5 ? 100 : Math.round(((xp % 40) / 40) * 100);
        return `
          <div class="skill-card">
            <div style="display:flex;justify-content:space-between;">
              <strong>${sk.name}</strong>
              <strong style="color:var(--seal)">Lv.${lv}</strong>
            </div>
            <div class="muted" style="font-size:11px;">${sk.bonusDesc}</div>
            <div class="skill-bar"><div class="skill-bar-fill" style="width:${pct}%"></div></div>
          </div>
        `;
      }).join("")}</div>`;

      const questsHtml = EXT.QUESTS.map((q) => {
        const st = game.quests[q.id];
        const giver = DATA.NPCS.find((n) => n.id === q.giverNpc);
        const label = st === "done" ? "已完成" : st === "active" ? "进行中" : `找【${giver ? giver.name : ""}】接取`;
        return `
          <div class="quest-card ${st}">
            <div style="display:flex;justify-content:space-between;margin-bottom:3px;">
              <strong>${q.title}</strong>
              <small style="font-weight:700;color:${st === "done" ? "var(--good)" : "var(--seal)"}">${label}</small>
            </div>
            <div class="muted" style="font-size:12.5px;">${st === "active" ? q.shortHint : q.desc}</div>
          </div>
        `;
      }).join("");

      body.innerHTML = skillsHtml + questsHtml;
    } else if (type === "guide") {
      $("modal-title").textContent = "小镇四大片区导览（支持 A* 自动过桥带路或瞬移）";
      body.innerHTML = `<div class="guide-grid">${DATA.BUILDINGS.map((b) => `
        <div class="guide-row-card">
          <div>
            <strong>${b.name}</strong>
            <small>${b.district} · ${b.sub}</small>
          </div>
          <div class="guide-row-btns">
            <button type="button" class="nav-btn" data-nav="${b.id}">带路</button>
            <button type="button" data-goto="${b.id}">瞬移</button>
          </div>
        </div>
      `).join("")}</div>`;
      body.querySelectorAll("[data-nav]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const b = DATA.BUILDINGS.find((x) => x.id === btn.dataset.nav);
          if (b && mapEngine) {
            if (mapEngine.navigateTo) {
              mapEngine.navigateTo(b.doorX, b.doorY + 14, { type: "building", target: b });
              pushBanner(`已规划 A* 路线，正在自动前往【${b.name}】…`);
            } else {
              mapEngine.player.targetX = b.doorX;
              mapEngine.player.targetY = b.doorY + 14;
              pushBanner(`正在前往【${b.name}】…`);
            }
          }
          $("modal-drawer").classList.add("hidden");
        });
      });
      body.querySelectorAll("[data-goto]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const b = DATA.BUILDINGS.find((x) => x.id === btn.dataset.goto);
          if (b && mapEngine) {
            if (mapEngine.clearAutoPath) mapEngine.clearAutoPath();
            mapEngine.player.x = b.doorX;
            mapEngine.player.y = b.doorY + 14;
            mapEngine.player.targetX = null;
            mapEngine.player.targetY = null;
            pushBanner(`已来到【${b.name}】门口`);
          }
          $("modal-drawer").classList.add("hidden");
        });
      });
    } else if (type === "ach") {
      const list = EXT.ACHIEVEMENTS || [];
      const unlocked = new Set(save.achievements || []);
      $("modal-title").textContent = "人生图鉴 · 跨局永久成就";
      body.innerHTML = `
        <div class="ach-summary">
          <span>已点亮图鉴：<strong>${unlocked.size} / ${list.length}</strong>（重开也会永久保留）</span>
          <span class="muted">继续探索人生解锁更多印章</span>
        </div>
        <div class="ach-grid">
          ${list.map((a) => {
            const ok = unlocked.has(a.id);
            return `
              <div class="ach-card ${ok ? "unlocked" : ""}">
                <div class="ach-seal">${a.seal}</div>
                <div>
                  <strong>${a.title}${ok ? " ✓" : ""}</strong>
                  <small>${a.desc}</small>
                </div>
              </div>
            `;
          }).join("")}
        </div>
      `;
    } else if (type === "log") {
      $("modal-title").textContent = "居民档案 · 资产构成与人生记事";
      const houseObj = DATA.HOUSES.find((h) => h.id === game.house) || DATA.HOUSES[0];
      const vehObj = DATA.VEHICLES.find((v) => v.id === game.vehicle) || DATA.VEHICLES[0];
      const stockVal = getStockPortfolioValue();
      const houseVal = houseObj ? houseObj.price : 0;
      const vehVal = vehObj ? vehObj.price : 0;
      const nw = Math.max(1, game.cash + stockVal + houseVal + vehVal);
      const pCash = Math.round((game.cash / nw) * 100);
      const pStock = Math.round((stockVal / nw) * 100);
      const pHouse = Math.round((houseVal / nw) * 100);
      const pVeh = Math.max(0, 100 - pCash - pStock - pHouse);

      body.innerHTML = `
        <div class="wealth-panel">
          <div style="display:flex;justify-content:space-between;align-items:baseline;">
            <strong>总身家：${fmtMoney(game.cash + stockVal + houseVal + vehVal)}</strong>
            <small class="muted">${game.job} · ${houseObj.name} · ${vehObj.name}${game.has("pet_shiba") ? " · 宠物:阿柴" : ""}</small>
          </div>
          <div class="wealth-bar">
            <div class="wealth-seg" style="width:${pCash}%;background:#2b7a4b" title="现金"></div>
            <div class="wealth-seg" style="width:${pStock}%;background:#d9623b" title="股市持仓"></div>
            <div class="wealth-seg" style="width:${pHouse}%;background:#47739e" title="房产估值"></div>
            <div class="wealth-seg" style="width:${pVeh}%;background:#c9a23b" title="座驾"></div>
          </div>
          <div class="wealth-legend">
            <span><strong style="color:#2b7a4b">■</strong> 现金 ${fmtMoney(game.cash)}</span>
            <span><strong style="color:#d9623b">■</strong> 股市 ${fmtMoney(stockVal)}</span>
            <span><strong style="color:#47739e">■</strong> 房产 ${fmtMoney(houseVal)}</span>
            <span><strong style="color:#c9a23b">■</strong> 座驾 ${fmtMoney(vehVal)}</span>
            <span>自建装饰 ${(game.placedDecors || []).length} 件</span>
          </div>
          <div class="save-io-row">
            <button type="button" class="btn-secondary" id="btn-export-save">导出存档 JSON</button>
            <button type="button" class="btn-secondary" id="btn-import-save">导入存档恢复</button>
            <input type="file" id="input-import-save" accept=".json,application/json" style="display:none" />
          </div>
        </div>
        ${game.logs.slice().reverse().map((l) => `<div class="log-row"><strong>${l.age}岁</strong>${l.text}</div>`).join("")}
      `;

      $("btn-export-save").addEventListener("click", () => {
        saveActiveRun();
        const dump = {
          meta: save,
          activeRun: loadActiveRun()
        };
        const blob = new Blob([JSON.stringify(dump, null, 2)], { type: "application/json" });
        const a = document.createElement("a");
        a.download = `人生小镇存档-${game.name}-${game.age}岁.json`;
        a.href = URL.createObjectURL(blob);
        a.click();
        FX.good();
        pushBanner("已导出人生小镇存档备份（JSON）！");
      });

      $("btn-import-save").addEventListener("click", () => $("input-import-save").click());
      $("input-import-save").addEventListener("change", (ev) => {
        const file = ev.target.files && ev.target.files[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = () => {
          try {
            const parsed = JSON.parse(String(reader.result || ""));
            if (parsed.meta) {
              Object.assign(save, parsed.meta);
              writeSave(save);
            }
            if (parsed.activeRun && parsed.activeRun.alive) {
              localStorage.setItem(RUN_SAVE_KEY, JSON.stringify(parsed.activeRun));
              $("modal-drawer").classList.add("hidden");
              resumeSavedLife();
              pushBanner("存档导入成功！已恢复小镇进度。");
            } else {
              pushBanner("已导入历史图鉴记录。");
              refreshCover();
            }
          } catch {
            FX.bad();
            pushBanner("存档文件格式无效，请选择人生小镇导出的 JSON 文件。");
          }
        };
        reader.readAsText(file);
      });
    } else {
      $("modal-title").textContent = "小镇熟人录（共 12 位 · 点「找TA」自动带路）";
      body.innerHTML = DATA.NPCS.map((n) => {
        const aff = game.getAffinity(n.id);
        return `
          <div class="friend-row">
            <div><strong>${n.name}</strong> <span class="muted">（${n.role}）</span></div>
            <div style="display:flex;align-items:center;gap:10px;">
              <strong style="color:var(--seal)">${aff > 0 ? `交情 ${aff}` : "还不熟"}</strong>
              <button type="button" class="nav-npc-btn" data-nav-npc="${n.id}" style="padding:3px 8px;font-size:12px;border:1px solid var(--border);background:var(--paper-alt);cursor:pointer;">找TA</button>
            </div>
          </div>
        `;
      }).join("");
      body.querySelectorAll("[data-nav-npc]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const npcId = btn.dataset.navNpc;
          const liveNpc = mapEngine && mapEngine.npcs ? mapEngine.npcs.find((x) => x.id === npcId) : null;
          if (liveNpc && mapEngine && mapEngine.navigateTo) {
            mapEngine.navigateTo(liveNpc.x, liveNpc.y + 30, { type: "npc", target: liveNpc });
            pushBanner(`已规划 A* 路线，正在自动去找【${liveNpc.cfg.name}】…`);
          }
          $("modal-drawer").classList.add("hidden");
        });
      });
    }
    $("modal-drawer").classList.remove("hidden");
  }

  // ==================== 全站「玩法大全 / 功能整合指南」弹窗 ====================
  function openHandbook(activeTab = "world") {
    FX.click();
    $("modal-title").textContent = "人生小镇 3D · 全站玩法与功能整合";
    const body = $("modal-body");
    const inGame = Boolean(game && game.alive && $("screen-game").classList.contains("active"));

    const tabs = [
      { id: "world",  label: "3D 世界与建造" },
      { id: "life",   label: "种菜赚钱与成长" },
      { id: "social", label: "社交委托与图鉴" },
      { id: "keys",   label: "全部快捷键" }
    ];

    const panels = {
      world: `
        <div class="hb-grid">
          <div class="hb-card">
            <div class="hb-card-head"><strong>GTA 6 灵魂级“活人感”生态</strong><span class="hb-tag">物理+微习惯</span></div>
            <p>每位镇民各有高矮胖瘦、雀斑/黑眼圈/啤酒肚/驼背与步态；会自然眨眼、转头看路人、刷发光手机、马尾与大衣物理摆动；雨天撑伞或抬手挡雨小跑、冬天吐白气、夏天冒汗、快跑撞人会踉跄护头吐槽、放烟花时大家会举手机拍/欢呼/吓一跳！</p>
          </div>
          <div class="hb-card">
            <div class="hb-card-head"><strong>GTA 6 动态环境 & 连锁反应</strong><span class="hb-tag">痕迹+物理互动</span></div>
            <p>雨天路面渐变湿滑反光并积出 14 处水洼（踩水溅水花、雨停缓慢蒸发）、雪地与湿地留脚印与车辙、放烟花留焦痕彩屑、4 处路口红绿灯真实控车；河面游鸭、白天彩蝶、夏夜萤火虫、冲进广场惊飞鸽群；可撞飞路障锥/木箱/垃圾桶、撞爆红消防栓喷 3D 水柱并惊动周围镇民围观！</p>
          </div>
          <div class="hb-card">
            <div class="hb-card-head"><strong>HD-2D 高清 3D 像素画风</strong><span class="hb-tag">按 X 切换</span></div>
            <p>16×16 锐利像素贴图 + 1px 深度轮廓描边，中文招牌与气泡原生高清；支持在「高清像素 / 复古 2px / 纯净直出」与「切 2D」间随时切换。</p>
          </div>
          <div class="hb-card">
            <div class="hb-card-head"><strong>3D 小镇自由建造模式</strong><span class="hb-tag">按 B 开启</span></div>
            <p>可在全镇任意空地网格摆放 6 种体素像素装饰：鲜花花坛、木长椅、像素樱花树、灯笼木架、复古路灯、动态水柱喷泉，支持拆除返 50% 费用并自动保存。</p>
          </div>
          <div class="hb-card">
            <div class="hb-card-head"><strong>A* 智能绕障过桥寻路</strong><span class="hb-tag">点地面 / 小地图</span></div>
            <p>左键点击远处地面、建筑、镇民或右下角迷你雷达地图，小人会自动绕开房子并走石拱桥过清溪河直达目的地，脚下铺出 3D 金色路径光点。</p>
          </div>
          <div class="hb-card">
            <div class="hb-card-head"><strong>双视角切换 & 遮挡自动透视</strong><span class="hb-tag">按 V 切换</span></div>
            <p>一键切换「3D 俯视盆景 / 近景街拍漫步」；走到高楼后方建筑自动半透明防遮挡。右键拖拽或 Q/R 旋转 360°，滚轮缩放远近。</p>
          </div>
          <div class="hb-card">
            <div class="hb-card-head"><strong>活起来的四季昼夜生态</strong><span class="hb-tag">实时环境音</span></div>
            <p>清晨/正午/黄昏/夜晚与春夏秋冬实时变换（冬季远山覆雪、入夜全镇亮灯笼路灯、雨天柔和雷闪），靠近清溪河会自动渐强流水声。</p>
          </div>
          <div class="hb-card">
            <div class="hb-card-head"><strong>3D 小镇明信片拍照</strong><span class="hb-tag">按 P 导出</span></div>
            <p>随时把当前 3D 视角定格为一张带「镇」字印章、姓名、年龄与季节片区落款的复古明信片 PNG 保存留念。</p>
          </div>
        </div>
      `,
      life: `
        <div class="hb-grid">
          <div class="hb-card">
            <div class="hb-card-head"><strong>3D 像素自家室内小屋</strong><span class="hb-tag">在家推门进屋</span></div>
            <p>回到「家」点推门进屋，即可进入可旋转的 3D 像素室内小屋！房间随买房升级（单间→两居→江景大平层），奖杯架展示你的图鉴，阿柴也会趴在地毯上陪你。</p>
          </div>
          <div class="hb-card">
            <div class="hb-card-head"><strong>自家灶台烹饪合成食谱</strong><span class="hb-tag">顶部「厨房」</span></div>
            <p>把种的小番茄/向日葵/富贵竹、钓的鱼和早点铺食材组合烹饪，做出番茄炒蛋盖饭、清溪鲜鱼汤、黄金提神特调、甲鱼煲等 6 道料理！</p>
          </div>
          <div class="hb-card">
            <div class="hb-card-head"><strong>《清溪小镇早报》& 四时段 BGM</strong><span class="hb-tag">「早报」/ 按 M</span></div>
            <p>每年动态生成报道你事迹的复古报纸（含股市风声与八卦）；内置纯代码合成的四时段治愈五声背景音乐，随清晨/正午/黄昏/夜晚自动换曲。</p>
          </div>
          <div class="hb-card">
            <div class="hb-card-head"><strong>1-4 互动表情 & 3D 像素烟花</strong><span class="hb-tag">按 1 / 2 / 3 / 4</span></div>
            <p>在街上按 1-3 招手/比心/续命，附近镇民会转身热情回应并涨好感；按 4 随时在夜空燃放璀璨的 3D 像素烟花！</p>
          </div>
          <div class="hb-card">
            <div class="hb-card-head"><strong>自家院旁 3D 像素菜园</strong><span class="hb-tag">家门口左侧</span></div>
            <p>4 块可视化 3D 菜地，可播种小番茄、向日葵、招财竹；支持浇水催熟或跨年成长，成熟发光后收获进背包，能吃、下厨、卖钱或送人。</p>
          </div>
          <div class="hb-card">
            <div class="hb-card-head"><strong>领养 3D 体素小柴犬「阿柴」</strong><span class="hb-tag">中心公园 ¥300</span></div>
            <p>前往中心公园花 ¥300 领养小柴犬，它会摇着尾巴全程跟在你身后逛街过桥，你按 J/空格跳跃时它还会跟着一起蹦！</p>
          </div>
          <div class="hb-card">
            <div class="hb-card-head"><strong>清溪河钓鱼 & 证券所炒股</strong><span class="hb-tag">赚钱核心</span></div>
            <p>河畔钓鱼栈道可钓大草鱼、甲鱼与金色大锦鲤；小镇证券所 4 只股票红涨绿跌实时波动，结合早报风声低买高卖！</p>
          </div>
          <div class="hb-card">
            <div class="hb-card-head"><strong>买房 3D 变形 & 存档备份</strong><span class="hb-tag">房产 / 档案</span></div>
            <p>老城单间 → 电梯两居 → 滨河大平层，屋内外 3D 外观同步升级；顶部「档案」带总资产构成条与存档 JSON 一键导入导出。</p>
          </div>
        </div>
      `,
      social: `
        <div class="hb-grid">
          <div class="hb-card">
            <div class="hb-card-head"><strong>12 位活生生的小镇居民</strong><span class="hb-tag">含 3D 橘猫大橘</span></div>
            <p>林小鹿、阿梅、苏医生、陈老师、阿哲、张姐、外卖小李、王大爷、老周、阿强、莫先生与大橘各有昼夜作息，在街上偶遇还会自动双人互聊！</p>
          </div>
          <div class="hb-card">
            <div class="hb-card-head"><strong>随身背包与送礼喜好系统</strong><span class="hb-tag">好感暴涨</span></div>
            <p>捡地面发光物、钓鱼、种菜或早点铺买的东西都会进背包；对话时送出对方最爱的礼物（比如给大橘送鱼/猫条、给林小鹿送向日葵）好感飙升。</p>
          </div>
          <div class="hb-card">
            <div class="hb-card-head"><strong>头顶 ! / ? 委托任务链</strong><span class="hb-tag">共 6 条委托</span></div>
            <p>留意 NPC 头顶旋转的橙色「!」接委托、绿色「?」交任务；左下角实时追踪进度，在「熟人」点「找TA」还能自动 A* 带路找人。</p>
          </div>
          <div class="hb-card">
            <div class="hb-card-head"><strong>19 项跨局永久「人生图鉴」</strong><span class="hb-tag">重开保留</span></div>
            <p>涵盖初入社会、百万身家、江景豪宅、锦鲤附体、股海弄潮、小镇规划师、院子园艺师、萌宠相伴、百岁人瑞、陆地神仙等 19 枚印章。</p>
          </div>
          <div class="hb-card">
            <div class="hb-card-head"><strong>四季节庆 & 街头突发奇遇</strong><span class="hb-tag">动态剧情</span></div>
            <p>每年随季节触发庙会、夜市烟花、中秋赏月、除夕守岁等节庆，走路还会触发街头随机奇遇抉择。</p>
          </div>
          <div class="hb-card">
            <div class="hb-card-head"><strong>多结局 & 人生履历海报</strong><span class="hb-tag">可保存 PNG</span></div>
            <p>支持成家立业、创业上市、百岁开启神秘小盒、金丹飞升等丰富人生结局，终局可一键生成复古人生简历图保存。</p>
          </div>
        </div>
      `,
      keys: `
        <div class="hb-keys">
          <div class="hb-key-row"><span>自由走动（随镜头朝向）</span><kbd>W A S D / 方向键</kbd></div>
          <div class="hb-key-row"><span>按住冲刺快跑</span><kbd>Shift</kbd></div>
          <div class="hb-key-row"><span>轻快跳跃（阿柴也会跟着跳）</span><kbd>J / 空地空格</kbd></div>
          <div class="hb-key-row"><span>与身旁镇民 / 建筑 / 菜园互动</span><kbd>E / 空格 / 左键点击</kbd></div>
          <div class="hb-key-row"><span>A* 自动绕障过桥寻路</span><kbd>左键点地面 / 点小地图</kbd></div>
          <div class="hb-key-row"><span>360° 旋转 3D 镜头 / 缩放</span><kbd>右键拖拽 / Q R / 滚轮</kbd></div>
          <div class="hb-key-row"><span>开启 / 退出 3D 自由建造模式</span><kbd>B</kbd></div>
          <div class="hb-key-row"><span>切换 3D 俯视盆景 / 近景漫步</span><kbd>V</kbd></div>
          <div class="hb-key-row"><span>切换 3D 像素画风（高清/复古/纯净）</span><kbd>X</kbd></div>
          <div class="hb-key-row"><span>一键拍 3D 小镇纪念明信片</span><kbd>P</kbd></div>
          <div class="hb-key-row"><span>过完今年，推进到下一岁</span><kbd>N</kbd></div>
          <div class="hb-key-row"><span>表情打招呼 / 比心 / 续命 / 放 3D 烟花</span><kbd>1 / 2 / 3 / 4</kbd></div>
          <div class="hb-key-row"><span>开启 / 关闭四时段治愈背景音乐</span><kbd>M</kbd></div>
          <div class="hb-key-row"><span>随时打开本玩法整合指南</span><kbd>H</kbd></div>
        </div>
      `
    };

    const quickHtml = inGame
      ? `
        <div class="hb-quick-bar">
          <button type="button" class="btn-primary" data-hb-act="interior">进自家 3D 室内小屋</button>
          <button type="button" class="btn-secondary" data-hb-act="kitchen">打开厨房食谱</button>
          <button type="button" class="btn-secondary" data-hb-act="news">看今日小镇早报</button>
          <button type="button" class="btn-secondary" data-hb-act="garden">带我去菜园</button>
          <button type="button" class="btn-secondary" data-hb-act="park">去公园领养阿柴</button>
          <button type="button" class="btn-secondary" data-hb-act="build">打开 3D 建造</button>
          <button type="button" class="btn-secondary" data-hb-act="firework">放 3D 烟花</button>
        </div>
      `
      : `
        <div class="hb-quick-bar">
          <button type="button" class="btn-primary" data-hb-act="quickplay">看明白了，直接搬进小镇！</button>
          <button type="button" class="btn-secondary" data-hb-act="talents">先去抽天赋再开局</button>
        </div>
      `;

    body.innerHTML = `
      <div class="hb-intro">
        <strong>欢迎来到「人生小镇 3D」！</strong>这里既有 <strong>3D 像素开放小镇</strong> 的自由探索、建造、种菜、养宠，也有 <strong>人生重开模拟器</strong> 的天赋、职场、炒股、钓鱼、买房买车与 19 项跨局图鉴。点下面标签快速了解所有玩法：
      </div>
      <div class="hb-tabs">
        ${tabs.map((t) => `<button type="button" class="hb-tab${t.id === activeTab ? " active" : ""}" data-hb-tab="${t.id}">${t.label}</button>`).join("")}
      </div>
      <div>${panels[activeTab] || panels.world}</div>
      ${quickHtml}
    `;

    body.querySelectorAll("[data-hb-tab]").forEach((btn) => {
      btn.addEventListener("click", () => openHandbook(btn.dataset.hbTab));
    });

    body.querySelectorAll("[data-hb-act]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const act = btn.dataset.hbAct;
        $("modal-drawer").classList.add("hidden");
        if (act === "quickplay") { startNewLife(true); return; }
        if (act === "talents") { drawSetupTalents(); showScreen("setup"); return; }
        if (act === "build") { handleToggleBuildMode(); return; }
        if (act === "interior") { enterHomeInteriorUI(); return; }
        if (act === "kitchen") { openDrawer("kitchen"); return; }
        if (act === "news") { openDrawer("news"); return; }
        if (act === "firework") { handleEmoteOrFirework("firework"); return; }
        if (!mapEngine) return;
        if (act === "garden" && mapEngine.navigateTo) {
          mapEngine.navigateTo(94, 305, null);
          pushBanner("正在 A* 自动带路前往自家 3D 菜园！");
        } else {
          const b = DATA.BUILDINGS.find((x) => x.id === act);
          if (b && mapEngine.navigateTo) {
            mapEngine.navigateTo(b.doorX, b.doorY + 14, { type: "building", target: b });
            pushBanner(`正在 A* 自动带路前往【${b.name}】…`);
          }
        }
      });
    });

    $("modal-drawer").classList.remove("hidden");
  }

  // ==================== 初始化 ====================
  function init() {
    refreshCover();
    renderSwatches();

    $("btn-resume-run").addEventListener("click", resumeSavedLife);
    const classicBtn = document.querySelector(".classic-link");
    if (classicBtn && location.port === "8081") {
      classicBtn.href = "http://127.0.0.1:8080/";
    }
    $("dlg-text").addEventListener("click", () => {
      if (typeTimer) {
        clearInterval(typeTimer);
        typeTimer = null;
        $("dlg-text").textContent = fullDialogueText;
      }
    });
    $("btn-to-talents").addEventListener("click", () => { FX.click(); drawSetupTalents(); showScreen("setup"); });
    $("btn-quick-play").addEventListener("click", () => { FX.click(); startNewLife(true); });
    $("btn-cover-handbook").addEventListener("click", () => openHandbook("world"));

    $("btn-reroll").addEventListener("click", () => { FX.click(); drawSetupTalents(); });
    $("btn-auto-setup").addEventListener("click", autoSetup);
    $("btn-setup-back").addEventListener("click", () => showScreen("start"));
    $("btn-enter-town").addEventListener("click", () => startNewLife(false));

    document.querySelectorAll(".stepper button").forEach((btn) => {
      btn.addEventListener("click", () => {
        FX.click();
        const s = btn.dataset.stat;
        if (btn.dataset.act === "inc" && remainingPoints() > 0 && setup.alloc[s] < 10) setup.alloc[s]++;
        if (btn.dataset.act === "dec" && setup.alloc[s] > 0) setup.alloc[s]--;
        renderSetup();
      });
    });

    $("btn-next-year").addEventListener("click", advanceYear);
    $("btn-open-bag").addEventListener("click", () => openDrawer("bag"));
    $("btn-open-kitchen").addEventListener("click", () => openDrawer("kitchen"));
    $("btn-open-news").addEventListener("click", () => openDrawer("news"));
    $("btn-open-quests").addEventListener("click", () => openDrawer("quests"));
    $("quest-tracker").addEventListener("click", () => openDrawer("quests"));
    $("btn-open-guide").addEventListener("click", () => openDrawer("guide"));
    $("btn-open-ach").addEventListener("click", () => openDrawer("ach"));
    $("btn-open-log").addEventListener("click", () => openDrawer("log"));
    $("btn-open-friends").addEventListener("click", () => openDrawer("friends"));
    $("btn-build-mode").addEventListener("click", () => handleToggleBuildMode());
    $("btn-build-close").addEventListener("click", () => handleToggleBuildMode(false));
    const investBtn = $("btn-open-invest");
    if (investBtn) investBtn.addEventListener("click", () => openDrawer("invest"));

    // 日漫自由摄影与时段/天气氛围控制台
    function togglePhotoDock(force) {
      const dock = $("photo-dock");
      if (!dock) return;
      const show = typeof force === "boolean" ? force : dock.classList.contains("hidden");
      dock.classList.toggle("hidden", !show);
      if (!show) {
        document.body.classList.remove("photo-pure-mode");
        const ep = $("btn-exit-pure");
        if (ep) ep.classList.add("hidden");
      }
    }
    function setPurePhotoMode(on) {
      document.body.classList.toggle("photo-pure-mode", !!on);
      const ep = $("btn-exit-pure");
      if (ep) ep.classList.toggle("hidden", !on);
    }
    const photoBtn = $("btn-photo-mode");
    if (photoBtn) photoBtn.addEventListener("click", () => { FX.click(); togglePhotoDock(); });
    const photoClose = $("btn-photo-close");
    if (photoClose) photoClose.addEventListener("click", () => togglePhotoDock(false));
    const photoPure = $("btn-photo-pure");
    if (photoPure) photoPure.addEventListener("click", () => { FX.click(); setPurePhotoMode(true); });
    const exitPure = $("btn-exit-pure");
    if (exitPure) exitPure.addEventListener("click", () => { FX.click(); setPurePhotoMode(false); togglePhotoDock(true); });
    const photoSnap = $("btn-photo-snap");
    if (photoSnap) photoSnap.addEventListener("click", () => exportTownPostcard());
    document.querySelectorAll("[data-photo-time]").forEach((btn) => {
      btn.addEventListener("click", () => {
        if (!mapEngine || !mapEngine.setTimeAndWeather) return;
        FX.click();
        const env = mapEngine.setTimeAndWeather(Number(btn.dataset.photoTime), null);
        if (env) {
          const wLbl = env.weather === "rain" ? "小雨" : env.weather === "snow" ? "飘雪" : "晴";
          $("hud-season").textContent = `${env.season.name}·${env.time.name}·${wLbl}`;
          pushBanner(`氛围已切换至【${env.time.name}】，镇民也开始按新时段作息走动了！`);
        }
      });
    });
    document.querySelectorAll("[data-photo-weather]").forEach((btn) => {
      btn.addEventListener("click", () => {
        if (!mapEngine || !mapEngine.setTimeAndWeather) return;
        FX.click();
        const env = mapEngine.setTimeAndWeather(null, btn.dataset.photoWeather);
        if (env) {
          const wLbl = env.weather === "rain" ? "小雨" : env.weather === "snow" ? "飘雪" : "晴";
          $("hud-season").textContent = `${env.season.name}·${env.time.name}·${wLbl}`;
          pushBanner(`天气已切换为【${wLbl}】`);
        }
      });
    });

    $("btn-open-handbook").addEventListener("click", () => openHandbook("world"));
    $("btn-toggle-cam").addEventListener("click", handleToggleCamMode);
    $("btn-pixel-mode").addEventListener("click", handleCyclePixelMode);
    $("btn-postcard").addEventListener("click", exportTownPostcard);
    $("btn-toggle-3d").addEventListener("click", toggle3DMode);
    $("btn-close-dlg").addEventListener("click", closeDialogue);
    $("interact-prompt").addEventListener("click", () => mapEngine && mapEngine.triggerNearestInteraction());

    $("btn-music").textContent = FX.isMusicOn && FX.isMusicOn() ? "音乐开" : "音乐关";
    $("btn-music").addEventListener("click", () => {
      if (!FX.setMusicOn) return;
      FX.setMusicOn(!FX.isMusicOn());
      $("btn-music").textContent = FX.isMusicOn() ? "音乐开" : "音乐关";
      pushBanner(FX.isMusicOn() ? "已开启四时段轻柔背景音乐（清晨/正午/黄昏/夜晚自动换曲）" : "已关闭背景音乐");
    });

    $("btn-exit-interior").addEventListener("click", () => handleInteriorAction("exit"));
    document.querySelectorAll("[data-int-act]").forEach((btn) => {
      btn.addEventListener("click", () => handleInteriorAction(btn.dataset.intAct));
    });
    document.querySelectorAll("[data-emote]").forEach((btn) => {
      btn.addEventListener("click", () => handleEmoteOrFirework(btn.dataset.emote));
    });

    $("btn-mute").textContent = FX.isMuted && FX.isMuted() ? "音效关" : "音效开";
    $("btn-mute").addEventListener("click", () => {
      FX.setMuted(!FX.isMuted());
      $("btn-mute").textContent = FX.isMuted() ? "音效关" : "音效开";
    });

    // 页面切换或关闭前自动兜底保存当前进度，防丢档
    document.addEventListener("visibilitychange", () => {
      if (document.hidden) saveActiveRun();
    });
    window.addEventListener("pagehide", () => saveActiveRun());

    $("modal-backdrop").addEventListener("click", () => $("modal-drawer").classList.add("hidden"));
    $("btn-modal-close").addEventListener("click", () => $("modal-drawer").classList.add("hidden"));

    $("btn-fish-pull").addEventListener("click", pullFishingRod);
    $("btn-fish-done").addEventListener("click", closeFishingModal);
    $("btn-fishing-close").addEventListener("click", closeFishingModal);
    $("fishing-backdrop").addEventListener("click", closeFishingModal);

    $("btn-stocks-close").addEventListener("click", closeStockModal);
    $("stocks-backdrop").addEventListener("click", closeStockModal);

    $("btn-sum-home").addEventListener("click", () => showScreen("start"));
    $("btn-sum-poster").addEventListener("click", exportSummaryPoster);
    $("btn-sum-replay").addEventListener("click", () => { drawSetupTalents(); showScreen("setup"); });

    document.querySelectorAll(".pad-btn[data-dir]").forEach((btn) => {
      const start = (e) => { e.preventDefault(); mapEngine && mapEngine.setTouchDir(btn.dataset.dir); };
      const end = (e) => { e.preventDefault(); mapEngine && mapEngine.setTouchDir(null); };
      btn.addEventListener("pointerdown", start);
      btn.addEventListener("pointerup", end);
      btn.addEventListener("pointerleave", end);
    });
    $("btn-mobile-interact").addEventListener("click", () => mapEngine && mapEngine.triggerNearestInteraction());

    window.addEventListener("keydown", (e) => {
      if (!game || !$("screen-game").classList.contains("active")) return;
      if (fishActive && e.code === "Space") {
        e.preventDefault();
        pullFishingRod();
        return;
      }
      if (e.code === "Escape") {
        if (document.body.classList.contains("photo-pure-mode")) {
          setPurePhotoMode(false);
          return;
        }
        togglePhotoDock(false);
        if (mapEngine && mapEngine.isInInterior && mapEngine.isInInterior() && $("modal-drawer").classList.contains("hidden")) {
          exitHomeInteriorUI();
        }
        handleToggleBuildMode(false);
        closeDialogue();
        closeFishingModal();
        closeStockModal();
        $("modal-drawer").classList.add("hidden");
      }
      if (e.code === "KeyF" && $("dialogue-box").classList.contains("hidden") && $("modal-drawer").classList.contains("hidden")) {
        if (document.body.classList.contains("photo-pure-mode")) {
          setPurePhotoMode(false);
          togglePhotoDock(true);
        } else {
          togglePhotoDock();
        }
      }
      if (e.code === "KeyM" && $("dialogue-box").classList.contains("hidden")) {
        $("btn-music").click();
      }
      if ($("dialogue-box").classList.contains("hidden") && $("modal-drawer").classList.contains("hidden") && $("modal-fishing").classList.contains("hidden") && $("modal-stocks").classList.contains("hidden")) {
        if (e.code === "Digit1") handleEmoteOrFirework("wave");
        if (e.code === "Digit2") handleEmoteOrFirework("heart");
        if (e.code === "Digit3") handleEmoteOrFirework("coffee");
        if (e.code === "Digit4") handleEmoteOrFirework("firework");
      }
      if (e.code === "KeyH" && $("dialogue-box").classList.contains("hidden") && $("modal-fishing").classList.contains("hidden") && $("modal-stocks").classList.contains("hidden")) {
        openHandbook("world");
      }
      if (e.code === "KeyB" && $("dialogue-box").classList.contains("hidden") && $("modal-drawer").classList.contains("hidden")) {
        handleToggleBuildMode();
      }
      if (e.code === "KeyV" && $("dialogue-box").classList.contains("hidden")) {
        handleToggleCamMode();
      }
      if (e.code === "KeyX" && $("dialogue-box").classList.contains("hidden")) {
        handleCyclePixelMode();
      }
      if (e.code === "KeyP" && $("dialogue-box").classList.contains("hidden") && $("modal-fishing").classList.contains("hidden") && $("modal-stocks").classList.contains("hidden")) {
        exportTownPostcard();
      }
      if (e.code === "KeyN" && $("dialogue-box").classList.contains("hidden") && $("modal-fishing").classList.contains("hidden") && $("modal-stocks").classList.contains("hidden")) {
        advanceYear();
      }
    });
  }

  document.addEventListener("DOMContentLoaded", init);
})();
