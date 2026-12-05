/**
 * 轻量合成音效（脚步、跳跃、对话、成就、拍照快门 + 清溪河/细雨空间环境音）
 * 零外部音频文件，纯 Web Audio API 实时合成
 */
(function () {
  let ctx = null;
  let muted = false;
  let ambGain = null;
  let ambFilter = null;
  let ambStarted = false;

  function getCtx() {
    if (muted) return null;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    if (!ctx) ctx = new AC();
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
      ambGain.connect(c.destination);
      src.start();
    } catch {}
  }

  function tone(freq, dur, type = "triangle", vol = 0.06, delay = 0) {
    const c = getCtx();
    if (!c) return;
    const now = c.currentTime + delay;
    const o = c.createOscillator();
    const g = c.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, now);
    g.gain.setValueAtTime(0.0001, now);
    g.gain.exponentialRampToValueAtTime(vol, now + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    o.connect(g);
    g.connect(c.destination);
    o.start(now);
    o.stop(now + dur + 0.02);
  }

  function glide(f1, f2, dur, type = "sine", vol = 0.05) {
    const c = getCtx();
    if (!c) return;
    const now = c.currentTime;
    const o = c.createOscillator();
    const g = c.createGain();
    o.type = type;
    o.frequency.setValueAtTime(f1, now);
    o.frequency.exponentialRampToValueAtTime(f2, now + dur);
    g.gain.setValueAtTime(0.0001, now);
    g.gain.exponentialRampToValueAtTime(vol, now + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    o.connect(g);
    g.connect(c.destination);
    o.start(now);
    o.stop(now + dur + 0.02);
  }

  window.TownSound = {
    setMuted(v) {
      muted = Boolean(v);
      if (ambGain && ctx) {
        ambGain.gain.setTargetAtTime(muted ? 0.0001 : ambGain.gain.value, ctx.currentTime, 0.08);
        if (muted) ambGain.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.05);
      }
    },
    isMuted() { return muted; },
    click() { tone(520, 0.05, "triangle", 0.05); },
    step() { tone(140 + Math.random() * 35, 0.032, "sine", 0.022); },
    jump() { glide(260, 520, 0.12, "sine", 0.055); },
    shutter() { tone(980, 0.03, "square", 0.04, 0); tone(420, 0.05, "triangle", 0.04, 0.045); },
    talk() { tone(360 + Math.random() * 120, 0.055, "square", 0.025); },
    good() { tone(523, 0.1, "triangle", 0.06, 0); tone(659, 0.14, "triangle", 0.06, 0.07); },
    achieve() {
      [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.16, "triangle", 0.055, i * 0.075));
    },
    bad() { tone(240, 0.12, "sawtooth", 0.035, 0); tone(190, 0.16, "sawtooth", 0.035, 0.08); },
    year() { tone(440, 0.12, "sine", 0.05, 0); tone(554, 0.15, "sine", 0.05, 0.08); },
    end() { [392, 349, 293].forEach((f, i) => tone(f, 0.28, "sine", 0.05, i * 0.12)); },
    // 依据靠近清溪河的距离与是否下雨动态调节轻柔环境音
    updateAmbient(riverProximity, isRain) {
      if (muted) {
        if (ambGain && ctx) ambGain.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.1);
        return;
      }
      if (!ctx || ctx.state !== "running") return;
      ensureAmbient();
      if (!ambGain || !ambFilter) return;
      const targetVol = isRain ? 0.038 : Math.max(0.0001, riverProximity * 0.03);
      const targetFreq = isRain ? 1150 : 480;
      ambFilter.frequency.setTargetAtTime(targetFreq, ctx.currentTime, 0.25);
      ambGain.gain.setTargetAtTime(targetVol, ctx.currentTime, 0.25);
    }
  };
})();
