/**
 * 轻量合成音效 + 四时段治愈程序化背景音乐 (TownSound)
 * 灵感源自 GitHub: StarKnightt/summer-cycle（纯 Web Audio API 代码生成四时段音乐与环境音，零音频文件）
 */
(function () {
  const AUDIO_PREF_KEY = "life_town_audio_prefs_v1";
  let ctx = null;
  let masterGain = null;
  let bgmGain = null;
  let sfxGain = null;
  let muted = false;
  let musicOn = false; // 默认安静不打扰，玩家点「音乐」或按 M 再开启轻柔环境乐
  let musicMood = 0; // 0:清晨 1:正午 2:黄昏 3:夜晚
  let bgmTimer = null;
  let bgmStep = 0;
  let ambGain = null;
  let ambFilter = null;
  let ambStarted = false;

  try {
    const saved = JSON.parse(localStorage.getItem(AUDIO_PREF_KEY) || "null");
    if (saved && typeof saved === "object") {
      if (typeof saved.muted === "boolean") muted = saved.muted;
      if (typeof saved.musicOn === "boolean") musicOn = saved.musicOn;
    }
  } catch {}

  function saveAudioPrefs() {
    try { localStorage.setItem(AUDIO_PREF_KEY, JSON.stringify({ muted, musicOn })); } catch {}
  }

  function getCtx() {
    if (muted) return null;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    if (!ctx) {
      ctx = new AC();
      masterGain = ctx.createGain();
      masterGain.gain.value = 1.0;
      masterGain.connect(ctx.destination);
      bgmGain = ctx.createGain();
      bgmGain.gain.value = 0.85;
      bgmGain.connect(masterGain);
      sfxGain = ctx.createGain();
      sfxGain.gain.value = 1.0;
      sfxGain.connect(masterGain);
    }
    if (ctx.state === "suspended") ctx.resume().catch(() => {});
    return ctx;
  }

  function ensureAmbient() {
    const c = getCtx();
    if (!c || ambStarted) return;
    ambStarted = true;
    try {
      const len = c.sampleRate * 2;
      const buf = c.createBuffer(1, len, c.sampleRate);
      const data = buf.getChannelData(0);
      let last = 0;
      for (let i = 0; i < len; i++) {
        const white = Math.random() * 2 - 1;
        last = (last + 0.03 * white) / 1.03;
        data[i] = last * 2.2;
      }
      const src = c.createBufferSource();
      src.buffer = buf;
      src.loop = true;

      ambFilter = c.createBiquadFilter();
      ambFilter.type = "bandpass";
      ambFilter.frequency.value = 520;
      ambFilter.Q.value = 0.7;

      ambGain = c.createGain();
      ambGain.gain.value = 0.0001;

      src.connect(ambFilter);
      ambFilter.connect(ambGain);
      ambGain.connect(bgmGain || c.destination);
      src.start();
    } catch {}
  }

  function tone(freq, dur, type = "triangle", vol = 0.06, delay = 0, bus = "sfx") {
    const c = getCtx();
    if (!c) return;
    const now = c.currentTime + delay;
    const o = c.createOscillator();
    const g = c.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, now);
    g.gain.setValueAtTime(0.0001, now);
    g.gain.exponentialRampToValueAtTime(vol, now + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    o.connect(g);
    g.connect(bus === "bgm" ? (bgmGain || c.destination) : (sfxGain || c.destination));
    o.onended = () => { try { o.disconnect(); g.disconnect(); } catch {} };
    o.start(now);
    o.stop(now + dur + 0.03);
  }

  function glide(f1, f2, dur, type = "sine", vol = 0.05, delay = 0) {
    const c = getCtx();
    if (!c) return;
    const now = c.currentTime + delay;
    const o = c.createOscillator();
    const g = c.createGain();
    o.type = type;
    o.frequency.setValueAtTime(f1, now);
    o.frequency.exponentialRampToValueAtTime(f2, now + dur);
    g.gain.setValueAtTime(0.0001, now);
    g.gain.exponentialRampToValueAtTime(vol, now + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    o.connect(g);
    g.connect(sfxGain || c.destination);
    o.onended = () => { try { o.disconnect(); g.disconnect(); } catch {} };
    o.start(now);
    o.stop(now + dur + 0.02);
  }

  // ==================== 四时段治愈五声背景音乐调度器 ====================
  // 极轻柔低频慢节奏治愈背景音（低音量正弦波，绝不刺耳吵闹）
  const MOOD_SCALES = [
    { notes: [261.63, 293.66, 329.63, 392.0, 440.0, 523.25], bass: [130.81, 146.83, 110.0, 98.0],  wave: "sine", tempo: 1150, vol: 0.0085 },
    { notes: [293.66, 329.63, 392.0, 440.0, 523.25, 587.33], bass: [146.83, 164.81, 130.81, 110.0], wave: "sine", tempo: 1050, vol: 0.008  },
    { notes: [220.0, 261.63, 293.66, 329.63, 392.0, 440.0],  bass: [110.0, 130.81, 98.0, 87.31],    wave: "sine", tempo: 1320, vol: 0.0085 },
    { notes: [196.0, 220.0, 261.63, 293.66, 329.63, 392.0],  bass: [98.0, 110.0, 130.81, 87.31],    wave: "sine", tempo: 1550, vol: 0.0075 }
  ];

  const MELODY_PATTERN = [0, 2, 4, 3, 2, 5, 4, -1, 1, 3, 4, 2, 0, 2, 1, -1];

  function scheduleBgmTick() {
    if (bgmTimer) { clearTimeout(bgmTimer); bgmTimer = null; }
    if (!musicOn || muted) return;
    const cfg = MOOD_SCALES[musicMood] || MOOD_SCALES[0];
    if (ctx && ctx.state === "running") {
      const idx = MELODY_PATTERN[bgmStep % MELODY_PATTERN.length];
      if (idx >= 0) {
        const f = cfg.notes[idx % cfg.notes.length];
        tone(f, (cfg.tempo / 1000) * 1.45, cfg.wave, cfg.vol, 0, "bgm");
      }
      if (bgmStep % 4 === 0) {
        const bf = cfg.bass[(bgmStep / 4) % cfg.bass.length];
        tone(bf, (cfg.tempo / 1000) * 3.4, "sine", cfg.vol * 0.72, 0, "bgm");
      }
      bgmStep++;
    }
    bgmTimer = setTimeout(scheduleBgmTick, cfg.tempo);
  }

  function startBgmLoop() {
    if (!musicOn || muted) return;
    if (!bgmTimer) scheduleBgmTick();
  }

  function stopBgmLoop() {
    if (bgmTimer) { clearTimeout(bgmTimer); bgmTimer = null; }
  }

  window.TownSound = {
    setMuted(v) {
      muted = Boolean(v);
      saveAudioPrefs();
      if (muted) {
        stopBgmLoop();
        if (ambGain && ctx) ambGain.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.05);
      } else if (musicOn) {
        getCtx();
        startBgmLoop();
      }
    },
    isMuted() { return muted; },
    setMusicOn(v) {
      musicOn = Boolean(v);
      saveAudioPrefs();
      if (musicOn && !muted) { getCtx(); startBgmLoop(); }
      else { stopBgmLoop(); }
    },
    isMusicOn() { return musicOn; },
    setMusicMood(timeIdx) {
      musicMood = Math.max(0, Math.min(3, Number(timeIdx) || 0));
      if (musicOn && !muted) startBgmLoop();
    },
    click() { getCtx(); tone(520, 0.05, "triangle", 0.05); },
    step() { tone(140 + Math.random() * 35, 0.032, "sine", 0.022); },
    jump() { glide(260, 520, 0.12, "sine", 0.055); },
    bump() { glide(180, 90, 0.11, "triangle", 0.065); },
    clatter() { tone(260, 0.05, "square", 0.035, 0); tone(185, 0.07, "triangle", 0.04, 0.05); tone(310, 0.04, "square", 0.025, 0.1); },
    splash() { glide(480, 960, 0.08, "sine", 0.032, 0); tone(720, 0.06, "triangle", 0.024, 0.04); },
    flutter() { [520, 640, 580, 720].forEach((f, i) => tone(f, 0.04, "sine", 0.02, i * 0.035)); },
    horn() { tone(392, 0.11, "sawtooth", 0.032, 0); tone(493.88, 0.11, "sawtooth", 0.028, 0); tone(392, 0.14, "sawtooth", 0.032, 0.15); tone(493.88, 0.14, "sawtooth", 0.028, 0.15); },
    shutter() { tone(980, 0.03, "square", 0.04, 0); tone(420, 0.05, "triangle", 0.04, 0.045); },
    emote() { tone(620, 0.07, "sine", 0.045, 0); tone(840, 0.1, "sine", 0.045, 0.06); },
    cook() { [440, 554, 659, 880].forEach((f, i) => tone(f, 0.11, "triangle", 0.048, i * 0.06)); },
    firework() {
      glide(320, 920, 0.28, "sine", 0.038, 0);
      [580, 740, 980, 660].forEach((f, i) => tone(f, 0.18, "triangle", 0.042, 0.32 + i * 0.03));
    },
    talk() { getCtx(); tone(360 + Math.random() * 120, 0.055, "square", 0.025); },
    good() { tone(523, 0.1, "triangle", 0.06, 0); tone(659, 0.14, "triangle", 0.06, 0.07); },
    achieve() {
      [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.16, "triangle", 0.055, i * 0.075));
    },
    bad() { tone(240, 0.12, "sawtooth", 0.035, 0); tone(190, 0.16, "sawtooth", 0.035, 0.08); },
    year() { tone(440, 0.12, "sine", 0.05, 0); tone(554, 0.15, "sine", 0.05, 0.08); },
    end() { [392, 349, 293].forEach((f, i) => tone(f, 0.28, "sine", 0.05, i * 0.12)); },
    updateAmbient(riverProximity, isRain) {
      if (muted) {
        if (ambGain && ctx) ambGain.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.1);
        return;
      }
      if (!ctx || ctx.state !== "running") return;
      ensureAmbient();
      if (!ambGain || !ambFilter) return;
      const targetVol = isRain ? 0.036 : Math.max(0.0001, riverProximity * 0.028);
      const targetFreq = isRain ? 1150 : 480;
      ambFilter.frequency.setTargetAtTime(targetFreq, ctx.currentTime, 0.25);
      ambGain.gain.setTargetAtTime(targetVol, ctx.currentTime, 0.25);
    }
  };
})();
