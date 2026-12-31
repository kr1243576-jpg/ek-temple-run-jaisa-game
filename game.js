/* Surya Run 3D — Temple Run 2 Inspired 6-Zone PBR Edition (Three.js) by Surya Studios */
(() => {
  const canvas = document.getElementById("gameCanvas");
  const hud = document.getElementById("hud");
  const touchHint = document.getElementById("touchHint");
  const scoreVal = document.getElementById("scoreVal");
  const coinVal = document.getElementById("coinVal");
  const powerupsEl = document.getElementById("powerups");
  const biomeBadge = document.getElementById("biomeBadge");
  const speedLines = document.getElementById("speedLines");
  const startOverlay = document.getElementById("startOverlay");
  const shopOverlay = document.getElementById("shopOverlay");
  const pauseOverlay = document.getElementById("pauseOverlay");
  const overOverlay = document.getElementById("overOverlay");
  const startBest = document.getElementById("startBest");
  const startCoins = document.getElementById("startCoins");
  const shopCoins = document.getElementById("shopCoins");
  const skinGrid = document.getElementById("skinGrid");
  const activeSkinLabel = document.getElementById("activeSkinLabel");
  const finalScore = document.getElementById("finalScore");
  const finalCoins = document.getElementById("finalCoins");
  const finalDist = document.getElementById("finalDist");
  const finalBest = document.getElementById("finalBest");
  const finalTotalCoins = document.getElementById("finalTotalCoins");
  const newBestBadge = document.getElementById("newBestBadge");
  const muteBtn = document.getElementById("muteBtn");
  const musicBtn = document.getElementById("musicBtn");
  const menuMusicBtn = document.getElementById("menuMusicBtn");
  const pauseBtn = document.getElementById("pauseBtn");

  // ---------- Skins Catalog ----------
  const SKINS = [
    { id: "explorer", name: "Explorer", price: 0, bg: "#3b2314", jacket: 0xd95b2b, pack: 0x6e3f1d, buckle: 0xf5be4f, pants: 0x223047, bandana: 0xff4e32, hair: 0x2b1a0e, trail: null, glow: null },
    { id: "ninja", name: "Shadow Ninja", price: 60, bg: "#161f38", jacket: 0x232f4f, pack: 0x11182c, buckle: 0x38d9ff, pants: 0x0f1526, bandana: 0x38d9ff, hair: 0x0e111b, trail: 0x38d9ff, glow: "rgba(56,217,255,0.3)" },
    { id: "ranger", name: "Jungle Ranger", price: 120, bg: "#183321", jacket: 0x2b7a4b, pack: 0x6b4726, buckle: 0xf5be4f, pants: 0x2b251c, bandana: 0xf5be4f, hair: 0x3c2411, trail: 0x7ef09e, glow: null },
    { id: "pharaoh", name: "Sun Pharaoh", price: 220, bg: "#3b2c10", jacket: 0xe6b432, pack: 0x1f6f78, buckle: 0xfff2a6, pants: 0x1d3d4a, bandana: 0x27c2c7, hair: 0x261c0f, trail: 0xffd36b, glow: "rgba(255,211,107,0.35)" },
    { id: "lava", name: "Lava Runner", price: 350, bg: "#38120c", jacket: 0xb8251e, pack: 0x2e1110, buckle: 0xff9b38, pants: 0x240d0c, bandana: 0xff7e1a, hair: 0x1a0a09, trail: 0xff6e2b, glow: "rgba(255,110,43,0.4)" },
    { id: "jade", name: "Jade Spirit", price: 500, bg: "#0e332c", jacket: 0x22a885, pack: 0x145749, buckle: 0xfff2b2, pants: 0x103a34, bandana: 0x9effde, hair: 0x15473e, trail: 0x5cffc7, glow: "rgba(56,211,159,0.42)" }
  ];
  const hex = n => "#" + n.toString(16).padStart(6, "0");
  const getSkin = id => SKINS.find(s => s.id === id) || SKINS[0];

  // ---------- Storage ----------
  const STORE_KEY = "temple_dash_save_v1";
  function loadSave() {
    try {
      const raw = JSON.parse(localStorage.getItem(STORE_KEY) || "{}");
      const owned = Array.isArray(raw.ownedSkins) && raw.ownedSkins.length
        ? Array.from(new Set(["explorer", ...raw.ownedSkins])) : ["explorer"];
      return {
        best: Number(raw.best) || 0, totalCoins: Number(raw.totalCoins) || 0,
        muted: Boolean(raw.muted), musicMuted: Boolean(raw.musicMuted),
        ownedSkins: owned, activeSkin: owned.includes(raw.activeSkin) ? raw.activeSkin : "explorer"
      };
    } catch {
      return { best: 0, totalCoins: 0, muted: false, musicMuted: false, ownedSkins: ["explorer"], activeSkin: "explorer" };
    }
  }
  const save = loadSave();
  function persistSave() { try { localStorage.setItem(STORE_KEY, JSON.stringify(save)); } catch {} }

  // ---------- Web Audio SFX & Procedural Jungle Music ----------
  let audioCtx = null, noiseBuffer = null;
  function getAudioCtx() {
    if (!audioCtx) { const AC = window.AudioContext || window.webkitAudioContext; if (AC) audioCtx = new AC(); }
    if (audioCtx && audioCtx.state === "suspended") audioCtx.resume().catch(() => {});
    return audioCtx;
  }
  function ensureNoise(ac) {
    if (noiseBuffer) return noiseBuffer;
    const len = Math.floor(ac.sampleRate * 0.12), buf = ac.createBuffer(1, len, ac.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    return (noiseBuffer = buf);
  }
  function playTone(f, fEnd, dur, type = "sine", vol = 0.11) {
    if (save.muted) return; const ac = getAudioCtx(); if (!ac) return;
    const now = ac.currentTime, osc = ac.createOscillator(), g = ac.createGain();
    osc.type = type; osc.frequency.setValueAtTime(f, now);
    if (fEnd !== f) osc.frequency.exponentialRampToValueAtTime(Math.max(30, fEnd), now + dur);
    g.gain.setValueAtTime(vol, now); g.gain.exponentialRampToValueAtTime(0.001, now + dur);
    osc.connect(g); g.connect(ac.destination); osc.start(now); osc.stop(now + dur);
  }
  const sfx = {
    coin(c = 0) { const b = 660 + Math.min(c, 12) * 42; playTone(b, b * 1.45, 0.11, "triangle", 0.1); },
    jump() { playTone(200, 540, 0.14, "sine", 0.11); },
    slide() { playTone(260, 100, 0.16, "sawtooth", 0.055); },
    lane() { playTone(310, 420, 0.055, "triangle", 0.065); },
    buy() { playTone(523, 659, 0.12, "triangle", 0.12); setTimeout(() => playTone(659, 1046, 0.22, "sine", 0.12), 80); },
    equip() { playTone(440, 660, 0.1, "triangle", 0.09); },
    power() { playTone(440, 880, 0.16, "triangle", 0.12); setTimeout(() => playTone(660, 1200, 0.2, "sine", 0.1), 80); },
    shieldBreak() { playTone(520, 110, 0.3, "sawtooth", 0.14); },
    rockWarn() { playTone(180, 95, 0.18, "triangle", 0.09); },
    zone() { playTone(392, 587, 0.22, "triangle", 0.11); setTimeout(() => playTone(587, 784, 0.28, "sine", 0.1), 110); },
    crash() { playTone(140, 38, 0.42, "sawtooth", 0.19); },
    footstep(zIdx) {
      if (save.muted) return;
      const ac = getAudioCtx(); if (!ac || ac.state !== "running") return;
      const now = ac.currentTime;
      const src = ac.createBufferSource(); src.buffer = ensureNoise(ac);
      const bp = ac.createBiquadFilter();
      const g = ac.createGain();
      if (zIdx === 3) { bp.type = "bandpass"; bp.frequency.value = 1850; bp.Q.value = 3; g.gain.setValueAtTime(0.05, now); } // Mine rail clang
      else if (zIdx === 4) { bp.type = "bandpass"; bp.frequency.value = 1100; bp.Q.value = 1.2; g.gain.setValueAtTime(0.055, now); } // Waterfall splash
      else if (zIdx === 0) { bp.type = "lowpass"; bp.frequency.value = 480; g.gain.setValueAtTime(0.05, now); } // Soft jungle earth
      else { bp.type = "bandpass"; bp.frequency.value = 720; bp.Q.value = 1.5; g.gain.setValueAtTime(0.048, now); } // Stone tap
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.065);
      src.connect(bp); bp.connect(g); g.connect(ac.destination); src.start(now);
    },
    bird() {
      if (save.muted) return;
      const ac = getAudioCtx(); if (!ac || ac.state !== "running") return;
      const base = 1900 + Math.random() * 900;
      playTone(base, base * 1.28, 0.09, "sine", 0.028);
      setTimeout(() => playTone(base * 1.15, base * 0.92, 0.11, "sine", 0.024), 105);
    }
  };

  // Continuous Ambient Audio Bed (Wind + Rushing Waterfall!)
  const ambience = {
    started: false, windGain: null, waterGain: null, birdTimer: 2.5,
    start() {
      if (this.started || save.muted) return;
      const ac = getAudioCtx(); if (!ac) return;
      this.started = true;
      const len = ac.sampleRate * 2, buf = ac.createBuffer(1, len, ac.sampleRate), d = buf.getChannelData(0);
      let lastOut = 0;
      for (let i = 0; i < len; i++) { const w = Math.random() * 2 - 1; d[i] = (lastOut + 0.03 * w) / 1.03; lastOut = d[i]; d[i] *= 2.4; }
      const makeBed = (type, freq, q) => {
        const s = ac.createBufferSource(); s.buffer = buf; s.loop = true;
        const f = ac.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q;
        const g = ac.createGain(); g.gain.value = 0.0;
        s.connect(f); f.connect(g); g.connect(ac.destination); s.start();
        return g;
      };
      this.windGain = makeBed("lowpass", 420, 0.8);
      this.waterGain = makeBed("bandpass", 920, 0.6);
    },
    update(dt, zIdx, playing) {
      if (!this.started) return;
      const active = playing && !save.muted;
      const wTarget = active ? (zIdx === 2 || zIdx === 0 ? 0.075 : 0.04) : 0;
      const rTarget = active ? (zIdx === 4 ? 0.115 : (zIdx === 0 ? 0.03 : 0.01)) : 0;
      this.windGain.gain.value += (wTarget - this.windGain.gain.value) * Math.min(1, dt * 2);
      this.waterGain.gain.value += (rTarget - this.waterGain.gain.value) * Math.min(1, dt * 2);
      if (active && (zIdx === 0 || zIdx === 4)) {
        this.birdTimer -= dt;
        if (this.birdTimer <= 0) { sfx.bird(); this.birdTimer = 3.5 + Math.random() * 4.5; }
      }
    }
  };
  const jungleMusic = {
    timer: null, step: 0,
    melody: [293.66, 0, 349.23, 0, 392, 440, 0, 392, 349.23, 0, 293.66, 392, 0, 523.25, 440, 0],
    bass: [110, 0, 0, 140, 0, 110, 0, 0, 110, 0, 140, 0, 110, 0, 165, 0],
    conga: [0, 0, 220, 0, 0, 260, 220, 0, 0, 195, 0, 260, 0, 0, 290, 220],
    drum(ac, fs, fe, d, v) {
      const n = ac.currentTime, o = ac.createOscillator(), g = ac.createGain();
      o.type = "sine"; o.frequency.setValueAtTime(fs, n); o.frequency.exponentialRampToValueAtTime(Math.max(35, fe), n + d);
      g.gain.setValueAtTime(v, n); g.gain.exponentialRampToValueAtTime(0.001, n + d);
      o.connect(g); g.connect(ac.destination); o.start(n); o.stop(n + d);
    },
    shaker(ac, v) {
      const n = ac.currentTime, s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
      s.buffer = ensureNoise(ac); f.type = "highpass"; f.frequency.value = 5400;
      g.gain.setValueAtTime(v, n); g.gain.exponentialRampToValueAtTime(0.001, n + 0.05);
      s.connect(f); f.connect(g); g.connect(ac.destination); s.start(n);
    },
    marimba(ac, freq, v) {
      const n = ac.currentTime, o = ac.createOscillator(), g = ac.createGain();
      o.type = "triangle"; o.frequency.setValueAtTime(freq, n);
      g.gain.setValueAtTime(v, n); g.gain.exponentialRampToValueAtTime(0.001, n + 0.16);
      o.connect(g); g.connect(ac.destination); o.start(n); o.stop(n + 0.17);
    },
    schedule() {
      if (this.timer) clearTimeout(this.timer);
      if (mode !== "playing" || save.musicMuted) { this.timer = null; return; }
      const ac = getAudioCtx();
      if (ac && ac.state === "running") {
        const s = this.step % 16;
        if (this.bass[s]) this.drum(ac, this.bass[s], 52, 0.18, 0.14);
        if (this.conga[s]) this.drum(ac, this.conga[s], this.conga[s] * 0.62, 0.09, 0.06);
        this.shaker(ac, s % 2 ? 0.03 : 0.018);
        if (this.melody[s]) this.marimba(ac, this.melody[s] * (Math.floor(this.step / 16) % 2 === 1 ? 1.5 : 1), 0.05);
        this.step++;
      }
      const bpm = Math.min(152, 124 + distance * 0.028);
      this.timer = setTimeout(() => this.schedule(), (60 / bpm / 4) * 1000);
    },
    start() { if (!save.musicMuted && !this.timer) this.schedule(); },
    stop() { if (this.timer) { clearTimeout(this.timer); this.timer = null; } }
  };
  function updateAudioBtns() {
    muteBtn.textContent = save.muted ? "🔇" : "🔊"; muteBtn.classList.toggle("off", save.muted);
    const m = save.musicMuted ? "🔕" : "🎵";
    musicBtn.textContent = m; musicBtn.classList.toggle("off", save.musicMuted);
    menuMusicBtn.textContent = m; menuMusicBtn.classList.toggle("off", save.musicMuted);
  }
  updateAudioBtns();
  function toggleMusic() {
    save.musicMuted = !save.musicMuted; persistSave(); updateAudioBtns();
    if (save.musicMuted) jungleMusic.stop(); else if (mode === "playing") { getAudioCtx(); jungleMusic.start(); }
  }

  // ---------- FULL PBR TEXTURE GENERATOR (Albedo + Normal + Roughness + AO!) ----------
  function buildNormalFromHeight(heightCanvas, strength = 2.6) {
    const w = heightCanvas.width, h = heightCanvas.height;
    const src = heightCanvas.getContext("2d").getImageData(0, 0, w, h).data;
    const out = document.createElement("canvas"); out.width = w; out.height = h;
    const octx = out.getContext("2d"), img = octx.createImageData(w, h), dst = img.data;
    const hAt = (x, y) => src[(((y + h) % h) * w + ((x + w) % w)) * 4] / 255;
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const dx = (hAt(x - 1, y) - hAt(x + 1, y)) * strength;
        const dy = (hAt(x, y - 1) - hAt(x, y + 1)) * strength;
        const len = Math.hypot(dx, dy, 1);
        const i = (y * w + x) * 4;
        dst[i] = Math.round(((dx / len) * 0.5 + 0.5) * 255);
        dst[i + 1] = Math.round(((dy / len) * 0.5 + 0.5) * 255);
        dst[i + 2] = Math.round(((1 / len) * 0.5 + 0.5) * 255);
        dst[i + 3] = 255;
      }
    }
    octx.putImageData(img, 0, 0);
    const t = new THREE.CanvasTexture(out); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; return t;
  }

  function makeStonePBR(baseHex, mortarHex, mossChance = 0.45, tileX = 3, tileY = 5) {
    const S = 512;
    const alb = document.createElement("canvas"); alb.width = alb.height = S;
    const hgt = document.createElement("canvas"); hgt.width = hgt.height = S;
    const rgh = document.createElement("canvas"); rgh.width = rgh.height = S;
    const ax = alb.getContext("2d"), hx = hgt.getContext("2d"), rx = rgh.getContext("2d");

    ax.fillStyle = baseHex; ax.fillRect(0, 0, S, S);
    hx.fillStyle = "#c8c8c8"; hx.fillRect(0, 0, S, S);
    rx.fillStyle = "#c0c0c0"; rx.fillRect(0, 0, S, S);

    // Fine rock speckle across albedo, height & roughness
    for (let i = 0; i < 8000; i++) {
      const px = Math.random() * S, py = Math.random() * S, sz = 1 + Math.random() * 3.5;
      ax.fillStyle = Math.random() < 0.5 ? "rgba(255,240,200,0.12)" : "rgba(20,10,4,0.16)";
      ax.fillRect(px, py, sz, sz);
      const hv = Math.floor(155 + Math.random() * 85);
      hx.fillStyle = `rgb(${hv},${hv},${hv})`; hx.fillRect(px, py, sz, sz);
      const rv = Math.floor(140 + Math.random() * 105);
      rx.fillStyle = `rgb(${rv},${rv},${rv})`; rx.fillRect(px, py, sz, sz);
    }

    const bw = S / tileX, bh = S / tileY;
    for (let r = 0; r < tileY; r++) {
      const off = (r % 2) * (bw * 0.5);
      for (let col = -1; col <= tileX; col++) {
        const bx = col * bw + off, by = r * bh;
        const delta = (Math.random() - 0.5) * 44;
        ax.fillStyle = delta > 0 ? `rgba(255,232,185,${delta / 255})` : `rgba(22,12,5,${-delta / 210})`;
        ax.fillRect(bx + 5, by + 5, bw - 10, bh - 10);
        // Ambient occlusion dark rim near mortar + deep mortar trench in heightmap
        ax.strokeStyle = "rgba(12,6,2,0.55)"; ax.lineWidth = 10; ax.strokeRect(bx + 2, by + 2, bw - 4, bh - 4);
        ax.strokeStyle = mortarHex; ax.lineWidth = 5; ax.strokeRect(bx + 1, by + 1, bw - 2, bh - 2);
        ax.fillStyle = "rgba(255,240,198,0.28)"; ax.fillRect(bx + 6, by + 6, bw - 12, 4);
        hx.strokeStyle = "#181818"; hx.lineWidth = 10; hx.strokeRect(bx + 1, by + 1, bw - 2, bh - 2);
        rx.strokeStyle = "#f2f2f2"; rx.lineWidth = 10; rx.strokeRect(bx + 1, by + 1, bw - 2, bh - 2);

        // Chiseled cracks across heightmap & albedo
        if (Math.random() < 0.55) {
          let px = bx + 18 + Math.random() * (bw - 36), py = by + 14 + Math.random() * (bh - 28);
          ax.strokeStyle = "rgba(20,10,4,0.62)"; ax.lineWidth = 2.4;
          hx.strokeStyle = "#222"; hx.lineWidth = 3.5;
          ax.beginPath(); hx.beginPath(); ax.moveTo(px, py); hx.moveTo(px, py);
          for (let s = 0; s < 3; s++) { px += (Math.random() - 0.5) * 32; py += 12 + Math.random() * 18; ax.lineTo(px, py); hx.lineTo(px, py); }
          ax.stroke(); hx.stroke();
        }
        // Wet mossy patches (smooth lower roughness + green albedo!)
        if (Math.random() < mossChance) {
          const mx = bx + Math.random() * bw, my = by + (Math.random() < 0.65 ? 6 : bh - 6);
          for (let k = 0; k < 5; k++) {
            const ox = mx + (Math.random() - 0.5) * 26, oy = my + (Math.random() - 0.5) * 12, rad = 5 + Math.random() * 9;
            ax.fillStyle = Math.random() < 0.5 ? "rgba(56,118,38,0.72)" : "rgba(38,88,26,0.68)";
            ax.beginPath(); ax.arc(ox, oy, rad, 0, Math.PI * 2); ax.fill();
            rx.fillStyle = "#e8e8e8"; rx.beginPath(); rx.arc(ox, oy, rad, 0, Math.PI * 2); rx.fill();
          }
        }
      }
    }
    const map = new THREE.CanvasTexture(alb); map.wrapS = map.wrapT = THREE.RepeatWrapping; map.anisotropy = 4;
    const roughnessMap = new THREE.CanvasTexture(rgh); roughnessMap.wrapS = roughnessMap.wrapT = THREE.RepeatWrapping;
    const normalMap = buildNormalFromHeight(hgt, 3.0);
    return { map, normalMap, roughnessMap };
  }

  function makeBarkTexture() {
    const c = document.createElement("canvas"); c.width = c.height = 256;
    const x = c.getContext("2d"); x.fillStyle = "#4d2f18"; x.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 200; i++) {
      x.fillStyle = Math.random() < 0.45 ? "rgba(110,72,38,0.48)" : "rgba(24,12,4,0.58)";
      x.fillRect(Math.random() * 256, Math.random() * 256, 4 + Math.random() * 6, 18 + Math.random() * 44);
    }
    for (let i = 0; i < 24; i++) {
      x.fillStyle = "rgba(52,102,36,0.45)";
      x.beginPath(); x.ellipse(Math.random() * 256, Math.random() * 256, 8 + Math.random() * 12, 16 + Math.random() * 24, 0, 0, Math.PI * 2); x.fill();
    }
    const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
  }

  function makeWoodPlankTexture() {
    const c = document.createElement("canvas"); c.width = 256; c.height = 256;
    const x = c.getContext("2d"); x.fillStyle = "#5f391b"; x.fillRect(0, 0, 256, 256);
    for (let r = 0; r < 6; r++) {
      const y = r * (256 / 6);
      x.fillStyle = r % 2 ? "rgba(255,205,130,0.08)" : "rgba(18,8,2,0.16)";
      x.fillRect(0, y, 256, 256 / 6 - 3);
      x.fillStyle = "#241106"; x.fillRect(0, y + 256 / 6 - 4, 256, 4);
      x.fillStyle = "#3a2518";
      x.fillRect(22, y + 14, 7, 7); x.fillRect(228, y + 14, 7, 7);
    }
    const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(1, 2); return t;
  }

  function makeLogBarrierTexture() {
    const c = document.createElement("canvas"); c.width = 256; c.height = 128;
    const x = c.getContext("2d"); x.fillStyle = "#563015"; x.fillRect(0, 0, 256, 128);
    for (let i = 0; i < 120; i++) { x.fillStyle = i % 2 ? "rgba(255,196,120,0.09)" : "rgba(18,8,2,0.28)"; x.fillRect(0, Math.random() * 128, 256, 2 + Math.random() * 5); }
    x.fillStyle = "#ffd14a"; for (let k = 0; k < 4; k++) x.fillRect(k * 64 + 18, 0, 12, 128);
    return new THREE.CanvasTexture(c);
  }

  function makePalmFrondTexture() {
    const c = document.createElement("canvas"); c.width = 256; c.height = 128;
    const x = c.getContext("2d"); x.clearRect(0, 0, 256, 128);
    x.strokeStyle = "#4d7822"; x.lineWidth = 6; x.beginPath(); x.moveTo(0, 64); x.quadraticCurveTo(130, 56, 254, 68); x.stroke();
    for (let i = 8; i < 248; i += 8) {
      const len = Math.sin((i / 256) * Math.PI) * 56 + 6;
      x.fillStyle = i % 16 === 0 ? "#2f7a24" : "#3f942c";
      x.beginPath(); x.moveTo(i, 62); x.quadraticCurveTo(i + 12, 62 - len * 0.65, i + 26, 62 - len); x.quadraticCurveTo(i + 8, 62 - len * 0.35, i + 6, 64); x.closePath(); x.fill();
      x.beginPath(); x.moveTo(i, 66); x.quadraticCurveTo(i + 12, 66 + len * 0.65, i + 26, 66 + len); x.quadraticCurveTo(i + 8, 66 + len * 0.35, i + 6, 64); x.closePath(); x.fill();
    }
    const t = new THREE.CanvasTexture(c); t.anisotropy = 4; return t;
  }

  function makeVineTexture() {
    const c = document.createElement("canvas"); c.width = 128; c.height = 256;
    const x = c.getContext("2d"); x.clearRect(0, 0, 128, 256);
    for (let v = 0; v < 4; v++) {
      let vx = 18 + v * 30; const maxLen = 130 + Math.random() * 120;
      x.strokeStyle = "#2c5e20"; x.lineWidth = 4; x.beginPath(); x.moveTo(vx, 0);
      for (let y = 12; y < maxLen; y += 14) {
        vx += (Math.random() - 0.5) * 10; x.lineTo(vx, y);
        for (const side of [-1, 1]) if (Math.random() < 0.72) {
          x.fillStyle = Math.random() < 0.5 ? "#388a2a" : "#4ea634";
          x.save(); x.translate(vx + side * 8, y); x.rotate(side * 0.5); x.beginPath(); x.ellipse(0, 0, 9, 5, 0, 0, Math.PI * 2); x.fill(); x.restore();
        }
      }
      x.stroke();
    }
    return new THREE.CanvasTexture(c);
  }

  function makeWaterfallTexture() {
    const c = document.createElement("canvas"); c.width = 128; c.height = 256;
    const x = c.getContext("2d");
    const g = x.createLinearGradient(0, 0, 128, 0);
    g.addColorStop(0, "rgba(180,240,255,0.2)"); g.addColorStop(0.5, "rgba(95,195,225,0.88)"); g.addColorStop(1, "rgba(180,240,255,0.2)");
    x.fillStyle = g; x.fillRect(0, 0, 128, 256);
    for (let i = 0; i < 65; i++) {
      x.fillStyle = "rgba(255,255,255,0.52)";
      x.fillRect(Math.random() * 120, Math.random() * 256, 3 + Math.random() * 6, 18 + Math.random() * 48);
    }
    const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
  }

  function makeWaterTexture() {
    const c = document.createElement("canvas"); c.width = c.height = 256;
    const x = c.getContext("2d"); x.fillStyle = "#1d5d6b"; x.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 65; i++) {
      x.fillStyle = i % 2 ? "rgba(180,245,255,0.28)" : "rgba(12,52,66,0.35)";
      x.fillRect(Math.random() * 256, Math.random() * 256, 24 + Math.random() * 52, 4 + Math.random() * 8);
    }
    const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(1, 3); return t;
  }

  function makeSkyTexture(topCol, midCol, botCol) {
    const c = document.createElement("canvas"); c.width = 32; c.height = 256;
    const x = c.getContext("2d");
    const g = x.createLinearGradient(0, 0, 0, 256);
    g.addColorStop(0.0, topCol); g.addColorStop(0.42, midCol); g.addColorStop(0.72, botCol); g.addColorStop(1.0, "#1c2814");
    x.fillStyle = g; x.fillRect(0, 0, 32, 256);
    return new THREE.CanvasTexture(c);
  }

  // ---------- Three.js Scene & Renderer ----------
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.24;

  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0xd98a45, 0.0092);

  const camera = new THREE.PerspectiveCamera(64, window.innerWidth / window.innerHeight, 0.1, 260);
  camera.position.set(0, 4.3, 7.6);
  camera.lookAt(0, 2.0, -18);
  window.addEventListener("resize", () => {
    const w = window.innerWidth, h = window.innerHeight;
    camera.aspect = w / h; camera.updateProjectionMatrix(); renderer.setSize(w, h);
  });

  // Dynamic Lights
  const hemiLight = new THREE.HemisphereLight(0xffe1a8, 0x24421c, 1.05); scene.add(hemiLight);
  const sunLight = new THREE.DirectionalLight(0xffe7ad, 2.35);
  sunLight.position.set(18, 28, 12); sunLight.castShadow = true;
  sunLight.shadow.mapSize.set(1024, 1024);
  sunLight.shadow.camera.near = 2; sunLight.shadow.camera.far = 95;
  sunLight.shadow.camera.left = -20; sunLight.shadow.camera.right = 20;
  sunLight.shadow.camera.top = 30; sunLight.shadow.camera.bottom = -20;
  sunLight.shadow.bias = -0.0008; scene.add(sunLight);
  const rimLight = new THREE.DirectionalLight(0xff9f45, 0.85); rimLight.position.set(-12, 10, -28); scene.add(rimLight);

  const torchLights = [];
  for (let i = 0; i < 4; i++) { const pl = new THREE.PointLight(0xff8e2b, 2.9, 24, 1.45); scene.add(pl); torchLights.push(pl); }

  // Full PBR Materials — upgraded with REAL Photographic Textures!
  const texLoader = new THREE.TextureLoader();
  function loadTiledTex(path, rx, ry) {
    const t = texLoader.load(path);
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); t.anisotropy = 4; return t;
  }
  const realStoneDiff = loadTiledTex("./assets/stone_diff.jpg", 2, 4);
  const realStoneBump = loadTiledTex("./assets/stone_bump.jpg", 2, 4);
  const realStoneRough = loadTiledTex("./assets/stone_rough.jpg", 2, 4);
  const realWoodDiff = loadTiledTex("./assets/wood_diff.jpg", 2, 3);
  const realGrassDiff = loadTiledTex("./assets/grass_diff.jpg", 6, 4);

  // Real HDRI Environment Map for realistic armor, gold & wet stone reflections!
  if (THREE.RGBELoader) {
    const pmrem = new THREE.PMREMGenerator(renderer);
    pmrem.compileEquirectangularShader();
    new THREE.RGBELoader().load("./assets/sunset.hdr", hdr => {
      const envMap = pmrem.fromEquirectangular(hdr).texture;
      scene.environment = envMap;
      hdr.dispose(); pmrem.dispose();
    }, undefined, () => {});
  }

  const barkTex = makeBarkTexture();
  const logTex = makeLogBarrierTexture();
  const frondTex = makePalmFrondTexture();
  const vineTex = makeVineTexture();
  const waterTex = makeWaterTexture();
  const waterfallTex = makeWaterfallTexture();

  const roadMat = new THREE.MeshStandardMaterial({ map: realStoneDiff, bumpMap: realStoneBump, bumpScale: 0.18, roughnessMap: realStoneRough, color: 0xe6c8a2, roughness: 0.85, metalness: 0.12 });
  const wallMat = new THREE.MeshStandardMaterial({ map: realStoneDiff, bumpMap: realStoneBump, bumpScale: 0.28, roughnessMap: realStoneRough, color: 0xb88f6a, roughness: 0.9, metalness: 0.08 });
  const bridgeMat = new THREE.MeshStandardMaterial({ map: realWoodDiff, bumpMap: realStoneBump, bumpScale: 0.08, roughness: 0.78, metalness: 0.06 });
  const barkMat = new THREE.MeshStandardMaterial({ map: barkTex, roughness: 0.94 });
  const frondMat = new THREE.MeshStandardMaterial({ map: frondTex, alphaTest: 0.35, side: THREE.DoubleSide, roughness: 0.7 });
  const vineMat = new THREE.MeshStandardMaterial({ map: vineTex, alphaTest: 0.35, side: THREE.DoubleSide, roughness: 0.84 });
  const bushMat = new THREE.MeshStandardMaterial({ map: realGrassDiff, color: 0x5da642, roughness: 0.86 });
  const bushLightMat = new THREE.MeshStandardMaterial({ map: realGrassDiff, color: 0x7ac752, roughness: 0.84 });
  const rockMat = new THREE.MeshStandardMaterial({ map: realStoneDiff, bumpMap: realStoneBump, bumpScale: 0.26, color: 0x80786e, roughness: 0.94 });
  const waterMat = new THREE.MeshStandardMaterial({ map: waterTex, color: 0x298fa3, emissive: 0x0b333d, emissiveIntensity: 0.35, roughness: 0.14, metalness: 0.65 });
  const waterfallMat = new THREE.MeshBasicMaterial({ map: waterfallTex, transparent: true, opacity: 0.88, side: THREE.DoubleSide });
  const mistMat = new THREE.MeshBasicMaterial({ color: 0xe6fbff, transparent: true, opacity: 0.34, depthWrite: false });
  const logMat = new THREE.MeshStandardMaterial({ map: logTex, roughness: 0.82 });
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xffcc3d, emissive: 0x754500, emissiveIntensity: 0.45, metalness: 0.94, roughness: 0.16 });
  const shieldMat = new THREE.MeshStandardMaterial({ color: 0x38d39f, emissive: 0x16a374, emissiveIntensity: 0.85, roughness: 0.14, metalness: 0.4 });
  const magnetMat = new THREE.MeshStandardMaterial({ color: 0xff5e2b, emissive: 0xb82e0a, emissiveIntensity: 0.75, roughness: 0.2, metalness: 0.5 });
  const runeGlowMat = new THREE.MeshBasicMaterial({ color: 0x42ffd8 });
  const spikeMat = new THREE.MeshStandardMaterial({ color: 0xe6452e, emissive: 0x6b1206, metalness: 0.75, roughness: 0.22 });
  const ironMat = new THREE.MeshStandardMaterial({ color: 0x2c241e, metalness: 0.82, roughness: 0.32 });
  const railMat = new THREE.MeshStandardMaterial({ color: 0x8f8a84, metalness: 0.9, roughness: 0.28 });

  // ---------- 6 ChatGPT-Recommended ZONES ----------
  // Jungle -> Ancient Temple -> Mountain -> Mine -> Waterfall -> Volcano
  const ZONES = [
    { name: "JUNGLE ZONE", top: "#2b4f7a", mid: "#e69043", bot: "#ffe19e", fog: 0xd98a45, fogD: 0.009, sun: 0xffe7ad, sunI: 2.35, hemiS: 0xffe1a8, hemiG: 0x24421c, sunC: 0xfff0b8, water: 0x298fa3, waterE: 0x0b333d, roadTint: 0xffffff },
    { name: "ANCIENT TEMPLE", top: "#3b2c52", mid: "#c96e32", bot: "#ffcf82", fog: 0xbf6f36, fogD: 0.010, sun: 0xffd28a, sunI: 2.2, hemiS: 0xffcc88, hemiG: 0x2e2116, sunC: 0xffe09c, water: 0x25788a, waterE: 0x0a2b33, roadTint: 0xffe0b2 },
    { name: "MOUNTAIN ZONE", top: "#2c4c6b", mid: "#7da2bf", bot: "#dcebf7", fog: 0x9ab3c7, fogD: 0.0115, sun: 0xeef5ff, sunI: 2.1, hemiS: 0xc2d8ed, hemiG: 0x2e3338, sunC: 0xffffff, water: 0x3b86a8, waterE: 0x103547, roadTint: 0xd9dce0 },
    { name: "MINE ZONE", top: "#0f0d12", mid: "#2b201b", bot: "#593b26", fog: 0x1c1410, fogD: 0.0155, sun: 0xffae52, sunI: 1.25, hemiS: 0x6e5440, hemiG: 0x140e0a, sunC: 0xffc275, water: 0x1f3640, waterE: 0x091317, roadTint: 0x9e8268 },
    { name: "WATERFALL ZONE", top: "#1c5a7a", mid: "#4ca8bf", bot: "#c9f4ff", fog: 0x6cc2d4, fogD: 0.0105, sun: 0xf2fdff, sunI: 2.3, hemiS: 0xc4f0ff, hemiG: 0x1a4734, sunC: 0xffffff, water: 0x2db8d4, waterE: 0x0d5c6e, roadTint: 0xd8eef0 },
    { name: "VOLCANO ZONE", top: "#1f0805", mid: "#7a1c0c", bot: "#ff661c", fog: 0x5c190c, fogD: 0.0125, sun: 0xff7b33, sunI: 1.9, hemiS: 0xff8245, hemiG: 0x330d06, sunC: 0xffba52, water: 0xff4e0a, waterE: 0xc22200, roadTint: 0x8c7066 }
  ];
  const curFog = new THREE.Color(ZONES[0].fog), curSun = new THREE.Color(ZONES[0].sun);
  const curHemiS = new THREE.Color(ZONES[0].hemiS), curHemiG = new THREE.Color(ZONES[0].hemiG);
  const curDisc = new THREE.Color(ZONES[0].sunC), curWater = new THREE.Color(ZONES[0].water);
  const curWaterE = new THREE.Color(ZONES[0].waterE), curRoadT = new THREE.Color(ZONES[0].roadTint);
  const tmpCol = new THREE.Color();

  // ---------- Sky Dome, Sun, Clouds, God Rays & Horizon Mountains ----------
  const skyDomeMat = new THREE.MeshBasicMaterial({ map: makeSkyTexture(ZONES[0].top, ZONES[0].mid, ZONES[0].bot), side: THREE.BackSide, fog: false });
  scene.add(new THREE.Mesh(new THREE.SphereGeometry(185, 24, 18), skyDomeMat));
  const sunDisc = new THREE.Mesh(new THREE.SphereGeometry(15, 24, 24), new THREE.MeshBasicMaterial({ color: 0xfff0b8, fog: false }));
  sunDisc.position.set(0, 28, -148); scene.add(sunDisc);
  const sunHalo = new THREE.Mesh(new THREE.CircleGeometry(38, 32), new THREE.MeshBasicMaterial({ color: 0xffa63d, transparent: true, opacity: 0.32, fog: false, depthWrite: false }));
  sunHalo.position.set(0, 28, -152); scene.add(sunHalo);

  const cloudMat = new THREE.MeshBasicMaterial({ color: 0xffe4b8, transparent: true, opacity: 0.32, fog: false });
  const clouds = [];
  for (let i = 0; i < 8; i++) {
    const cg = new THREE.Group();
    for (let k = 0; k < 3; k++) {
      const puff = new THREE.Mesh(new THREE.SphereGeometry(5 + Math.random() * 5, 10, 8), cloudMat);
      puff.scale.set(2.4, 0.52, 1.0); puff.position.set((k - 1) * 9, (Math.random() - 0.5) * 2, 0); cg.add(puff);
    }
    cg.position.set(-85 + i * 24, 40 + Math.random() * 20, -130 - Math.random() * 20);
    scene.add(cg); clouds.push(cg);
  }
  const rayMat = new THREE.MeshBasicMaterial({ color: 0xffdc8a, transparent: true, opacity: 0.085, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false, fog: false });
  const godRays = [];
  for (let i = 0; i < 7; i++) {
    const ray = new THREE.Mesh(new THREE.PlaneGeometry(5 + Math.random() * 4.5, 62), rayMat);
    ray.position.set(-24 + i * 8, 22, -38 - (i % 2) * 18); ray.rotation.z = -0.32 + (i - 3) * 0.08;
    scene.add(ray); godRays.push(ray);
  }
  for (let i = 0; i < 12; i++) {
    const h = 26 + Math.random() * 34;
    const peak = new THREE.Mesh(new THREE.ConeGeometry(18 + Math.random() * 14, h, 7), new THREE.MeshStandardMaterial({ color: i % 2 ? 0x264428 : 0x354d2b, roughness: 1 }));
    peak.position.set((i < 6 ? -1 : 1) * (24 + (i % 6) * 18), h * 0.35 - 4, -108 - (i % 3) * 14);
    scene.add(peak);
  }
  const pyramid = new THREE.Group();
  for (let t = 0; t < 5; t++) {
    const w = 38 - t * 6.6;
    const tier = new THREE.Mesh(new THREE.BoxGeometry(w, 5.8, w * 0.6), new THREE.MeshStandardMaterial({ color: 0x522e1d, roughness: 0.94 }));
    tier.position.set(0, 2.2 + t * 5.4, -112); pyramid.add(tier);
  }
  const shrine = new THREE.Mesh(new THREE.BoxGeometry(4.6, 6.2, 1.2), new THREE.MeshBasicMaterial({ color: 0xffcb57 }));
  shrine.position.set(0, 4.2, -99.5); pyramid.add(shrine); scene.add(pyramid);

  // ---------- Organic Jungle Tree, Bridge, Mine & Waterfall Builders ----------
  function makeCurvedPalm(height, side) {
    const g = new THREE.Group(); let cx = 0, cy = 0;
    for (let i = 0; i < 5; i++) {
      const h = height / 5, lean = -side * (0.08 + i * 0.055);
      const p = new THREE.Mesh(new THREE.CylinderGeometry(0.44 * (1 - (i + 1) * 0.11), 0.44 * (1 - i * 0.11), h + 0.15, 7), barkMat);
      p.position.set(cx + Math.sin(lean) * h * 0.5, cy + h * 0.5, 0); p.rotation.z = -lean; p.castShadow = true; g.add(p);
      cx += Math.sin(lean) * h; cy += Math.cos(lean) * h;
    }
    const crown = new THREE.Group(); crown.position.set(cx, cy, 0);
    for (let f = 0; f < 9; f++) {
      const fr = new THREE.Group(); fr.rotation.y = (f / 9) * Math.PI * 2;
      const leaf = new THREE.Mesh(new THREE.PlaneGeometry(5.2, 2.3), frondMat);
      leaf.position.set(2.4, -0.15, 0); leaf.rotation.x = -Math.PI * 0.24; leaf.rotation.z = -0.35 - (f % 2) * 0.18;
      fr.add(leaf); crown.add(fr);
    }
    g.add(crown); g.userData.crown = crown; return g;
  }
  function makeJungleBush(scale = 1) {
    const g = new THREE.Group();
    for (let i = 0; i < 4; i++) {
      const r = (0.75 + Math.random() * 0.55) * scale;
      const p = new THREE.Mesh(new THREE.DodecahedronGeometry(r, 1), i % 2 ? bushMat : bushLightMat);
      p.position.set((Math.random() - 0.5) * 1.3 * scale, r * 0.55, (Math.random() - 0.5) * 1.1 * scale); p.scale.y = 0.72; p.castShadow = true; g.add(p);
    }
    for (let f = 0; f < 4; f++) {
      const fern = new THREE.Mesh(new THREE.PlaneGeometry(2.2 * scale, 1.0 * scale), frondMat);
      fern.rotation.y = (f / 4) * Math.PI * 2 + Math.random() * 0.5; fern.rotation.x = -0.55; fern.position.y = 0.45 * scale; g.add(fern);
    }
    return g;
  }

  // Track segments with toggleable Stone Road / Wooden Rope Bridge / Iron Mine Rails / Waterfalls!
  const LANE_W = 2.6, SEG_LEN = 18, SEG_COUNT = 8;
  const segments = [], swayingCrowns = [], swayingVines = [], mineRails = [], waterfalls = [];

  function buildTrackSegment(idx) {
    const g = new THREE.Group(); g.userData.flames = [];
    const isBridge = idx % 4 === 2;
    const road = new THREE.Mesh(new THREE.BoxGeometry(LANE_W * 3.16, 1.2, SEG_LEN), isBridge ? bridgeMat : roadMat);
    road.position.y = -0.6; road.receiveShadow = true; g.add(road);

    // Subtle stone grooves
    for (const lx of [-LANE_W * 0.5, LANE_W * 0.5]) {
      const s = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.04, SEG_LEN), ironMat);
      s.position.set(lx, 0.015, 0); g.add(s);
    }

    // Mine Track Iron Rails (visible in Mine Zone!)
    const railGroup = new THREE.Group();
    for (const lx of [-LANE_W, 0, LANE_W]) {
      for (const ox of [-0.52, 0.52]) {
        const rail = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.14, SEG_LEN), railMat);
        rail.position.set(lx + ox, 0.07, 0); railGroup.add(rail);
      }
    }
    for (let z = -SEG_LEN / 2 + 1; z < SEG_LEN / 2; z += 2.2) {
      const tie = new THREE.Mesh(new THREE.BoxGeometry(LANE_W * 3.1, 0.06, 0.34), barkMat);
      tie.position.set(0, 0.02, z); railGroup.add(tie);
    }
    railGroup.visible = false; g.add(railGroup); mineRails.push(railGroup);

    for (const side of [-1, 1]) {
      // Rope bridge posts vs carved stone parapet walls
      if (isBridge) {
        const rope = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, SEG_LEN, 6), goldMat);
        rope.rotation.x = Math.PI / 2; rope.position.set(side * 4.25, 1.45, 0); g.add(rope);
        for (const pz of [-6, 0, 6]) {
          const post = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.18, 2.2, 6), barkMat);
          post.position.set(side * 4.25, 0.85, pz); post.castShadow = true; g.add(post);
        }
      } else {
        const wall = new THREE.Mesh(new THREE.BoxGeometry(1.1, 2.0, SEG_LEN), wallMat);
        wall.position.set(side * 4.6, 0.25, 0); wall.castShadow = true; wall.receiveShadow = true; g.add(wall);
        const ledge = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.3, SEG_LEN), wallMat);
        ledge.position.set(side * 4.6, 1.32, 0); g.add(ledge);
      }

      // River / Lava trench
      const river = new THREE.Mesh(new THREE.PlaneGeometry(6.0, SEG_LEN), waterMat);
      river.rotation.x = -Math.PI / 2; river.position.set(side * 8.0, -0.58, 0); g.add(river);
      const cliff = new THREE.Mesh(new THREE.BoxGeometry(28, 3.2, SEG_LEN), bushMat);
      cliff.position.set(side * 24.5, -1.3, 0); g.add(cliff);

      // Cascading Waterfall curtain + mist foam (prominent in Waterfall Zone!)
      const wfGroup = new THREE.Group();
      const wf = new THREE.Mesh(new THREE.PlaneGeometry(6.5, 16), waterfallMat);
      wf.position.set(side * 12.2, 7.2, 0); wf.rotation.y = side * -Math.PI * 0.5; wfGroup.add(wf);
      const mist = new THREE.Mesh(new THREE.SphereGeometry(2.6, 10, 8), mistMat);
      mist.scale.set(1.3, 0.55, 2.2); mist.position.set(side * 10.6, 0.1, 0); wfGroup.add(mist);
      wfGroup.visible = false; g.add(wfGroup); waterfalls.push(wfGroup);

      // Mossy boulders
      for (let b = 0; b < 2; b++) {
        const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(0.9 + Math.random() * 0.8, 0), rockMat);
        rock.position.set(side * (9.5 + Math.random() * 2.5), -0.1, -6 + b * 10); rock.scale.y = 0.65; g.add(rock);
      }

      // Carved pillar + flickering fire brazier + vines
      const pillar = new THREE.Mesh(new THREE.BoxGeometry(1.38, 6.2, 1.38), wallMat);
      pillar.position.set(side * 5.2, 3.4, 0); pillar.castShadow = true; g.add(pillar);
      const bandP = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.22, 1.5), goldMat);
      bandP.position.set(side * 5.2, 4.9, 0); g.add(bandP);
      const cap = new THREE.Mesh(new THREE.BoxGeometry(1.85, 0.55, 1.85), wallMat);
      cap.position.set(side * 5.2, 6.55, 0); g.add(cap);
      const vine = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 3.2), vineMat);
      vine.position.set(side * 4.45, 5.0, 0.2); vine.rotation.y = side * Math.PI * 0.5; g.add(vine); swayingVines.push(vine);

      const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.26, 0.52, 8), ironMat);
      bowl.position.set(side * 4.18, 3.55, 0); g.add(bowl);
      const fO = new THREE.Mesh(new THREE.ConeGeometry(0.4, 1.25, 7), new THREE.MeshBasicMaterial({ color: 0xff5e14 }));
      fO.position.set(side * 4.18, 4.3, 0); g.add(fO);
      const fI = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.85, 6), new THREE.MeshBasicMaterial({ color: 0xffe46b }));
      fI.position.set(side * 4.18, 4.2, 0); g.add(fI); g.userData.flames.push(fO, fI);

      // Dense tropical palms & bushes
      const p1 = makeCurvedPalm(9.5 + Math.random() * 2.5, side); p1.position.set(side * 9.8, -0.3, -4.5); g.add(p1); swayingCrowns.push(p1.userData.crown);
      const p2 = makeCurvedPalm(8.2 + Math.random() * 2.5, side); p2.position.set(side * 12.2, -0.3, 5.0); p2.rotation.y = Math.random() * Math.PI; g.add(p2); swayingCrowns.push(p2.userData.crown);
      for (let b = 0; b < 3; b++) {
        const bush = makeJungleBush(0.85 + Math.random() * 0.5);
        bush.position.set(side * (5.9 + (b % 2) * 3.8), 0.9 - (b % 2) * 1.1, -6.5 + b * 6.2); g.add(bush);
      }
    }

    if (idx % 2 === 0) {
      const lintel = new THREE.Mesh(new THREE.BoxGeometry(11.8, 1.5, 1.9), wallMat);
      lintel.position.set(0, 7.1, 0); lintel.castShadow = true; g.add(lintel);
      const crest = new THREE.Mesh(new THREE.BoxGeometry(4.2, 1.1, 2.1), wallMat);
      crest.position.set(0, 8.2, 0); g.add(crest);
      const sunE = new THREE.Mesh(new THREE.TorusGeometry(0.65, 0.14, 8, 18), goldMat);
      sunE.position.set(0, 8.1, 1.08); g.add(sunE);
      for (const vx of [-3.2, -1.6, 1.6, 3.2]) {
        const av = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 2.6 + Math.random() * 1.2), vineMat);
        av.position.set(vx, 5.5, 0.96); g.add(av); swayingVines.push(av);
      }
    }
    return g;
  }
  for (let i = 0; i < SEG_COUNT; i++) { const seg = buildTrackSegment(i); seg.position.z = 12 - i * SEG_LEN; scene.add(seg); segments.push(seg); }

  // ---------- Hero Articulated 3D Runner ----------
  const runner = new THREE.Group(), bodyPivot = new THREE.Group(); runner.add(bodyPivot);
  const skinMat = {
    jacket: new THREE.MeshStandardMaterial({ roughness: 0.48, metalness: 0.18 }),
    pack: new THREE.MeshStandardMaterial({ map: barkTex, roughness: 0.72 }),
    buckle: new THREE.MeshStandardMaterial({ metalness: 0.88, roughness: 0.18 }),
    pants: new THREE.MeshStandardMaterial({ roughness: 0.75 }),
    boots: new THREE.MeshStandardMaterial({ color: 0x3b2210, roughness: 0.82 }),
    bandana: new THREE.MeshStandardMaterial({ roughness: 0.45 }),
    hair: new THREE.MeshStandardMaterial({ roughness: 0.85 }),
    flesh: new THREE.MeshStandardMaterial({ color: 0xe6ad84, roughness: 0.62 })
  };
  function applyRunnerSkin(id) {
    const sk = getSkin(id);
    skinMat.jacket.color.setHex(sk.jacket); skinMat.pack.color.setHex(sk.pack);
    skinMat.buckle.color.setHex(sk.buckle); skinMat.buckle.emissive.setHex(sk.trail || 0); skinMat.buckle.emissiveIntensity = sk.trail ? 0.55 : 0;
    skinMat.pants.color.setHex(sk.pants); skinMat.bandana.color.setHex(sk.bandana); skinMat.bandana.emissive.setHex(sk.trail || 0); skinMat.bandana.emissiveIntensity = sk.trail ? 0.4 : 0;
    skinMat.hair.color.setHex(sk.hair);
  }
  applyRunnerSkin(save.activeSkin);

  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.36, 1.18, 10), skinMat.jacket); torso.position.y = 1.68; torso.scale.z = 0.65; torso.castShadow = true; bodyPivot.add(torso);
  const shoulders = new THREE.Mesh(new THREE.SphereGeometry(0.48, 12, 10), skinMat.jacket); shoulders.position.y = 2.12; shoulders.scale.set(1.22, 0.55, 0.65); bodyPivot.add(shoulders);
  const pack = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.78, 0.38), skinMat.pack); pack.position.set(0, 1.74, 0.36); pack.castShadow = true; bodyPivot.add(pack);
  const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.24, 0.08), skinMat.buckle); buckle.position.set(0, 1.74, 0.57); bodyPivot.add(buckle);
  const rope = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.055, 6, 14), goldMat); rope.position.set(0.18, 2.08, 0.42); bodyPivot.add(rope);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.39, 16, 14), skinMat.flesh); head.position.y = 2.68; head.castShadow = true; bodyPivot.add(head);
  const hair = new THREE.Mesh(new THREE.SphereGeometry(0.41, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.62), skinMat.hair); hair.position.set(0, 2.72, 0.02); bodyPivot.add(hair);
  const headband = new THREE.Mesh(new THREE.TorusGeometry(0.39, 0.075, 8, 18), skinMat.bandana); headband.rotation.x = Math.PI / 2; headband.position.y = 2.76; bodyPivot.add(headband);
  const tailPivot = new THREE.Group(); tailPivot.position.set(0.06, 2.72, 0.4);
  const tail1 = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.06, 0.68), skinMat.bandana); tail1.position.z = 0.34; tailPivot.add(tail1);
  const tail2 = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.05, 0.62), skinMat.bandana); tail2.position.set(0, 0, 0.88); tailPivot.add(tail2); bodyPivot.add(tailPivot);

  function makeLimb(r, h, mat, bootMat) {
    const p = new THREE.Group(), m = new THREE.Mesh(new THREE.CylinderGeometry(r, r * 0.85, h, 9), mat); m.position.y = -h / 2; m.castShadow = true; p.add(m);
    if (bootMat) { const b = new THREE.Mesh(new THREE.BoxGeometry(r * 2.1, 0.28, r * 3.1), bootMat); b.position.set(0, -h, -0.08); b.castShadow = true; p.add(b); }
    return p;
  }
  const armL = makeLimb(0.14, 0.94, skinMat.flesh, null); armL.position.set(-0.62, 2.15, 0); bodyPivot.add(armL);
  const armR = makeLimb(0.14, 0.94, skinMat.flesh, null); armR.position.set(0.62, 2.15, 0); bodyPivot.add(armR);
  const legL = makeLimb(0.18, 1.02, skinMat.pants, skinMat.boots); legL.position.set(-0.24, 1.12, 0); bodyPivot.add(legL);
  const legR = makeLimb(0.18, 1.02, skinMat.pants, skinMat.boots); legR.position.set(0.24, 1.12, 0); bodyPivot.add(legR);
  const shieldBubble = new THREE.Mesh(new THREE.SphereGeometry(1.85, 22, 18), new THREE.MeshBasicMaterial({ color: 0x38d39f, transparent: true, opacity: 0.24, wireframe: true }));
  shieldBubble.position.y = 1.6; shieldBubble.visible = false; runner.add(shieldBubble); scene.add(runner);

  // ---------- REAL RIGGED HUMANOID TACTICAL SOLDIER (Soldier.glb!) ----------
  let glbMixer = null, glbModel = null, glbRunAction = null, glbIdleAction = null;
  const glbMats = [];
  function tintGlbSkin(id) {
    if (!glbMats.length) return;
    const sk = getSkin(id);
    // Tint tactical suit subtly per equipped skin while keeping realistic fabric detail!
    const tint = id === "explorer" ? 0xffffff : sk.jacket;
    for (const m of glbMats) { m.color.setHex(tint); m.needsUpdate = true; }
  }
  const origApplySkin = applyRunnerSkin;
  applyRunnerSkin = function(id) { origApplySkin(id); tintGlbSkin(id); };

  if (THREE.GLTFLoader) {
    new THREE.GLTFLoader().load("./assets/Soldier.glb", gltf => {
      glbModel = gltf.scene;
      glbModel.scale.setScalar(1.92);
      glbModel.rotation.y = 0; // Back to camera, running forward down -Z!
      glbModel.traverse(child => {
        if (child.isMesh) {
          child.castShadow = true; child.receiveShadow = true;
          if (child.material && child.material.isMeshStandardMaterial) {
            child.material = child.material.clone();
            glbMats.push(child.material);
          }
        }
      });
      bodyPivot.visible = false; // Hide procedural fallback once real soldier arrives!
      runner.add(glbModel);
      tintGlbSkin(save.activeSkin);

      glbMixer = new THREE.AnimationMixer(glbModel);
      const clips = gltf.animations || [];
      const runClip = clips.find(c => /run/i.test(c.name)) || clips[1];
      const idleClip = clips.find(c => /idle/i.test(c.name)) || clips[0];
      if (runClip) { glbRunAction = glbMixer.clipAction(runClip); glbRunAction.play(); }
      if (idleClip) { glbIdleAction = glbMixer.clipAction(idleClip); }
    }, undefined, () => {
      // Fallback stays visible if GLB fails to load
    });
  }

  // ---------- Demon Guardian ----------
  const demon = new THREE.Group(), demonMat = new THREE.MeshStandardMaterial({ color: 0x160b0a, roughness: 0.85, metalness: 0.25 });
  const dBody = new THREE.Mesh(new THREE.DodecahedronGeometry(1.1, 1), demonMat); dBody.position.y = 1.95; dBody.scale.set(1.15, 1.25, 0.9); dBody.castShadow = true; demon.add(dBody);
  const dHead = new THREE.Mesh(new THREE.SphereGeometry(0.68, 14, 12), demonMat); dHead.position.set(0, 3.25, -0.2); demon.add(dHead);
  for (const ex of [-0.25, 0.25]) { const e = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 8), new THREE.MeshBasicMaterial({ color: 0xff2814 })); e.position.set(ex, 3.3, -0.78); demon.add(e); }
  for (const sx of [-1, 1]) { const horn = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.92, 7), new THREE.MeshStandardMaterial({ color: 0xd9c7a3, roughness: 0.5 })); horn.position.set(sx * 0.46, 3.88, -0.1); horn.rotation.z = sx * -0.5; demon.add(horn); }
  const dArmL = makeLimb(0.24, 1.5, demonMat, null); dArmL.position.set(-1.15, 2.65, 0); demon.add(dArmL);
  const dArmR = makeLimb(0.24, 1.5, demonMat, null); dArmR.position.set(1.15, 2.65, 0); demon.add(dArmR);
  demon.position.set(0, 0, 5.2); scene.add(demon);

  // ---------- Particles ----------
  const emberCount = 150, emberPos = new Float32Array(emberCount * 3);
  for (let i = 0; i < emberCount; i++) { emberPos[i * 3] = (Math.random() - 0.5) * 30; emberPos[i * 3 + 1] = 0.5 + Math.random() * 14; emberPos[i * 3 + 2] = -Math.random() * 88 + 8; }
  const emberGeo = new THREE.BufferGeometry(); emberGeo.setAttribute("position", new THREE.BufferAttribute(emberPos, 3));
  scene.add(new THREE.Points(emberGeo, new THREE.PointsMaterial({ color: 0xffdf8c, size: 0.3, transparent: true, opacity: 0.88 })));

  const burstParticles = [], sparkGeo = new THREE.DodecahedronGeometry(0.14, 0);
  function spawnBurst(pos, colorHex, count = 10, spread = 5.5) {
    const mat = new THREE.MeshBasicMaterial({ color: colorHex });
    for (let i = 0; i < count; i++) {
      const m = new THREE.Mesh(sparkGeo, mat); m.position.copy(pos); scene.add(m);
      burstParticles.push({ mesh: m, vx: (Math.random() - 0.5) * spread, vy: 1.8 + Math.random() * spread * 0.72, vz: (Math.random() - 0.5) * spread, life: 0.36 + Math.random() * 0.32, maxLife: 0.68 });
    }
  }

  // ---------- Obstacles (incl. NEW Falling Rocks!) ----------
  function makeObstacleMesh(kind) {
    const g = new THREE.Group();
    if (kind === "pillar") {
      const base = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.6, 1.65), wallMat); base.position.y = 0.3; base.castShadow = true; base.receiveShadow = true; g.add(base);
      const body = new THREE.Mesh(new THREE.BoxGeometry(1.75, 3.6, 1.35), wallMat); body.position.y = 2.15; body.castShadow = true; body.receiveShadow = true; g.add(body);
      const cap = new THREE.Mesh(new THREE.BoxGeometry(2.15, 0.5, 1.7), wallMat); cap.position.y = 4.08; g.add(cap);
      const mossCap = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.25, 1.45), bushMat); mossCap.position.y = 4.4; g.add(mossCap);
      for (const ex of [-0.36, 0.36]) { const e = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.2, 0.08), runeGlowMat); e.position.set(ex, 2.8, 0.7); g.add(e); }
      const trim = new THREE.Mesh(new THREE.BoxGeometry(1.88, 0.16, 1.42), goldMat); trim.position.y = 1.15; g.add(trim);
    } else if (kind === "barrier") {
      const log = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.52, 2.5, 12), logMat); log.rotation.z = Math.PI / 2; log.position.y = 0.58; log.castShadow = true; g.add(log);
      const stub = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.2, 0.5, 7), barkMat); stub.position.set(-0.75, 1.1, 0.18); stub.rotation.z = 0.55; g.add(stub);
    } else if (kind === "fire") {
      const rim = new THREE.Mesh(new THREE.CylinderGeometry(1.18, 1.28, 0.28, 12), ironMat); rim.position.y = 0.14; g.add(rim);
      const coals = new THREE.Mesh(new THREE.CircleGeometry(1.0, 12), new THREE.MeshBasicMaterial({ color: 0xff4500 })); coals.rotation.x = -Math.PI / 2; coals.position.y = 0.29; g.add(coals);
      g.userData.flames = [];
      for (let k = -1; k <= 1; k++) { const fl = new THREE.Mesh(new THREE.ConeGeometry(0.38, 1.55, 6), new THREE.MeshBasicMaterial({ color: k === 0 ? 0xffe455 : 0xff6200 })); fl.position.set(k * 0.45, 0.9, 0); g.add(fl); g.userData.flames.push(fl); }
    } else if (kind === "rock") {
      // Dramatic falling boulder + red warning shadow ring!
      const ring = new THREE.Mesh(new THREE.RingGeometry(0.75, 1.18, 20), new THREE.MeshBasicMaterial({ color: 0xff4020, side: THREE.DoubleSide, transparent: true, opacity: 0.72 }));
      ring.rotation.x = -Math.PI / 2; ring.position.y = 0.05; g.add(ring);
      const boulder = new THREE.Mesh(new THREE.DodecahedronGeometry(1.05, 1), rockMat);
      boulder.position.y = 14; boulder.castShadow = true; g.add(boulder);
      g.userData.boulder = boulder; g.userData.ring = ring;
    } else if (kind === "arch") {
      for (const sx of [-1.18, 1.18]) { const post = new THREE.Mesh(new THREE.BoxGeometry(0.45, 4.4, 0.78), wallMat); post.position.set(sx, 2.2, 0); post.castShadow = true; g.add(post); }
      const beam = new THREE.Mesh(new THREE.BoxGeometry(2.8, 1.75, 0.92), wallMat); beam.position.y = 3.18; beam.castShadow = true; g.add(beam);
      for (let k = -2; k <= 2; k++) { const sp = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.62, 6), spikeMat); sp.rotation.x = Math.PI; sp.position.set(k * 0.44, 2.02, 0.14); g.add(sp); }
      const bar = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.18, 0.94), goldMat); bar.position.y = 2.45; g.add(bar);
      const v = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 1.1), vineMat); v.position.set(0, 3.8, 0.5); g.add(v);
    }
    return g;
  }

  const coinGeo = new THREE.CylinderGeometry(0.42, 0.42, 0.14, 16);
  function makePickupMesh(kind) {
    if (kind === "coin") { const m = new THREE.Mesh(coinGeo, goldMat); m.rotation.x = Math.PI / 2; m.castShadow = true; return m; }
    if (kind === "shield") return new THREE.Mesh(new THREE.OctahedronGeometry(0.56, 0), shieldMat);
    return new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.14, 8, 16), magnetMat);
  }

  // ---------- Game State ----------
  let mode = "menu", shopReturnTo = "menu";
  let distance = 0, score = 0, coins = 0, speed = 26, time = 0;
  let spawnTimer = 0.6, trailTimer = 0, dustTimer = 0, shake = 0, coinCombo = 0, comboTimer = 0, zoneIdx = 0;
  const player = { lane: 0, x: 0, y: 0, vy: 0, sliding: false, slideT: 0, shield: 0, magnet: 0, stumble: 0, tilt: 0 };
  let obstacles = [], pickups = [];

  function syncMenuStats() {
    startBest.textContent = save.best.toLocaleString(); startCoins.textContent = save.totalCoins.toLocaleString();
    shopCoins.textContent = save.totalCoins.toLocaleString(); finalTotalCoins.textContent = save.totalCoins.toLocaleString();
    activeSkinLabel.textContent = getSkin(save.activeSkin).name;
  }
  syncMenuStats();

  function renderShop() {
    syncMenuStats(); skinGrid.innerHTML = "";
    for (const sk of SKINS) {
      const owned = save.ownedSkins.includes(sk.id), equipped = save.activeSkin === sk.id;
      const card = document.createElement("div"); card.className = "skin-card" + (equipped ? " equipped" : "");
      const swatch = document.createElement("div"); swatch.className = "skin-swatch"; swatch.style.background = sk.bg;
      if (sk.glow) swatch.style.boxShadow = `0 0 12px ${sk.glow}`;
      swatch.innerHTML = `<div class="swatch-head"><div class="swatch-band" style="background:${hex(sk.bandana)}"></div></div><div class="swatch-body" style="background:${hex(sk.jacket)}; border-top:2px solid ${hex(sk.buckle)}"></div>`;
      const name = document.createElement("div"); name.className = "skin-name"; name.textContent = sk.name;
      const btn = document.createElement("button"); btn.type = "button";
      if (equipped) { btn.className = "skin-btn active"; btn.textContent = "✓ EQUIPPED"; }
      else if (owned) { btn.className = "skin-btn equip"; btn.textContent = "EQUIP"; btn.addEventListener("click", () => { save.activeSkin = sk.id; applyRunnerSkin(sk.id); persistSave(); sfx.equip(); renderShop(); }); }
      else {
        btn.className = "skin-btn buy"; btn.textContent = `🪙 ${sk.price}`; btn.disabled = save.totalCoins < sk.price;
        btn.addEventListener("click", () => { if (save.totalCoins < sk.price) return; save.totalCoins -= sk.price; save.ownedSkins.push(sk.id); save.activeSkin = sk.id; applyRunnerSkin(sk.id); persistSave(); sfx.buy(); renderShop(); });
      }
      card.append(swatch, name, btn); skinGrid.appendChild(card);
    }
  }
  function openShop(from) { shopReturnTo = from; startOverlay.classList.add("hidden"); overOverlay.classList.add("hidden"); shopOverlay.classList.remove("hidden"); renderShop(); }
  function closeShop() { shopOverlay.classList.add("hidden"); syncMenuStats(); (shopReturnTo === "over" ? overOverlay : startOverlay).classList.remove("hidden"); }

  function clearEntities() { for (const o of obstacles) scene.remove(o.mesh); for (const p of pickups) scene.remove(p.mesh); obstacles = []; pickups = []; }
  function addObstacle(lane, z, kind) { const mesh = makeObstacleMesh(kind); mesh.position.set(lane * LANE_W, 0, z); scene.add(mesh); obstacles.push({ lane, z, kind, mesh, hit: false, dropped: false }); }
  function addPickup(lane, y, z, kind) { const mesh = makePickupMesh(kind); mesh.position.set(lane * LANE_W, y, z); scene.add(mesh); pickups.push({ lane, x: lane * LANE_W, y, z, kind, mesh }); }

  function applyZoneVisuals(idx) {
    const z = ZONES[idx];
    biomeBadge.textContent = z.name;
    skyDomeMat.map = makeSkyTexture(z.top, z.mid, z.bot); skyDomeMat.needsUpdate = true;
    const isMine = idx === 3;
    const isWaterfall = idx === 4;
    for (const r of mineRails) r.visible = isMine;
    for (const w of waterfalls) w.visible = isWaterfall;
  }

  function resetGame() {
    clearEntities();
    distance = 0; score = 0; coins = 0; speed = 26; spawnTimer = 0.7;
    trailTimer = 0; dustTimer = 0; shake = 0; coinCombo = 0; comboTimer = 0;
    zoneIdx = 0; applyZoneVisuals(0);
    player.lane = 0; player.x = 0; player.y = 0; player.vy = 0;
    player.sliding = false; player.slideT = 0; player.shield = 0; player.magnet = 0; player.stumble = 0; player.tilt = 0;
    demon.position.set(0, 0, 5.2);
    for (let i = 0; i < 6; i++) addPickup(0, 1.0, -24 - i * 3.8, "coin");
    updateHud();
  }

  function spawnWave() {
    const zBase = -88, diff = Math.min(1, distance / 1400), lanes = [-1, 0, 1], r = Math.random();
    if (r < 0.16 && distance > 180) {
      // Dramatic falling rock boulder in Mountain / Mine / Volcano zones!
      const l = lanes[Math.floor(Math.random() * 3)];
      addObstacle(l, zBase, "rock"); sfx.rockWarn();
      const safe = lanes.filter(a => a !== l)[0];
      for (let i = 0; i < 3; i++) addPickup(safe, 1.0, zBase + 3 - i * 3.4, "coin");
    } else if (r < 0.36) {
      const kind = Math.random() < 0.5 ? "barrier" : "fire", l = lanes[Math.floor(Math.random() * 3)];
      addObstacle(l, zBase, kind);
      for (let i = -1; i <= 1; i++) addPickup(l, 2.3 - Math.abs(i) * 0.7, zBase + i * 3.2, "coin");
      if (diff > 0.25 && Math.random() < 0.55) addObstacle(lanes.filter(a => a !== l)[Math.floor(Math.random() * 2)], zBase, "pillar");
    } else if (r < 0.58) {
      const l = lanes[Math.floor(Math.random() * 3)];
      addObstacle(l, zBase, "arch");
      for (let i = -1; i <= 1; i++) addPickup(l, 0.75, zBase + i * 3.0, "coin");
      if (Math.random() < 0.45 + diff * 0.3) addObstacle(lanes.filter(a => a !== l)[Math.floor(Math.random() * 2)], zBase, "pillar");
    } else if (r < 0.84) {
      const safe = lanes[Math.floor(Math.random() * 3)], blocked = lanes.filter(a => a !== safe);
      const count = Math.random() < 0.38 + diff * 0.42 ? 2 : 1;
      for (let i = 0; i < count; i++) addObstacle(blocked[i], zBase, "pillar");
      for (let i = 0; i < 4; i++) addPickup(safe, 1.0, zBase + 6 - i * 3.6, "coin");
    } else {
      const kind = Math.random() < 0.55 ? "barrier" : "arch";
      for (const l of lanes) addObstacle(l, zBase, kind);
      addPickup(lanes[Math.floor(Math.random() * 3)], kind === "barrier" ? 2.5 : 0.75, zBase, "coin");
    }
    if (Math.random() < 0.18 && distance > 35) addPickup(lanes[Math.floor(Math.random() * 3)], 1.35, zBase - 8, Math.random() < 0.5 ? "shield" : "magnet");
  }

  function startGame() {
    getAudioCtx(); ambience.start(); resetGame(); mode = "playing";
    startOverlay.classList.add("hidden"); shopOverlay.classList.add("hidden"); pauseOverlay.classList.add("hidden"); overOverlay.classList.add("hidden");
    hud.classList.remove("hidden"); touchHint.classList.remove("hidden"); biomeBadge.classList.remove("hidden"); jungleMusic.start();
  }
  function pauseGame() { if (mode === "playing") { mode = "paused"; jungleMusic.stop(); pauseOverlay.classList.remove("hidden"); } }
  function resumeGame() { if (mode === "paused") { mode = "playing"; pauseOverlay.classList.add("hidden"); lastTs = performance.now(); jungleMusic.start(); } }
  function gameOver() {
    mode = "over"; jungleMusic.stop(); sfx.crash(); shake = 1.4;
    spawnBurst(new THREE.Vector3(player.x * LANE_W, 1.6, 0), 0xff6e2b, 24, 9);
    const isBest = score > save.best; if (isBest) save.best = score;
    save.totalCoins += coins; persistSave(); syncMenuStats();
    finalScore.textContent = score.toLocaleString(); finalCoins.textContent = coins.toLocaleString();
    finalDist.textContent = Math.floor(distance) + "m"; finalBest.textContent = save.best.toLocaleString();
    newBestBadge.classList.toggle("hidden", !isBest);
    hud.classList.add("hidden"); touchHint.classList.add("hidden"); biomeBadge.classList.add("hidden");
    speedLines.style.opacity = "0";
    setTimeout(() => { if (mode === "over") overOverlay.classList.remove("hidden"); }, 340);
  }
  function moveLane(dir) { if (mode !== "playing") return; const n = Math.max(-1, Math.min(1, player.lane + dir)); if (n !== player.lane) { player.lane = n; player.tilt = -dir * 0.34; sfx.lane(); } }
  function doJump() { if (mode !== "playing") return; if (player.y <= 0.03) { player.vy = 16.5; player.sliding = false; player.slideT = 0; sfx.jump(); spawnBurst(new THREE.Vector3(player.x * LANE_W, 0.25, 0.2), 0xd6b078, 8, 4); } }
  function doSlide() { if (mode !== "playing") return; if (player.y > 0.1) player.vy = -28; player.sliding = true; player.slideT = 0.68; sfx.slide(); spawnBurst(new THREE.Vector3(player.x * LANE_W, 0.2, 0.5), 0xd6b078, 7, 3.8); }
  function handleAction(act) { if (act === "left") moveLane(-1); else if (act === "right") moveLane(1); else if (act === "jump") doJump(); else if (act === "slide") doSlide(); }
  function updateHud() {
    scoreVal.textContent = score.toLocaleString(); coinVal.textContent = coins.toLocaleString();
    const badges = [];
    if (player.shield > 0) badges.push(`<div class="pup-badge">🛡 ${Math.ceil(player.shield)}s</div>`);
    if (player.magnet > 0) badges.push(`<div class="pup-badge magnet">🧲 ${Math.ceil(player.magnet)}s</div>`);
    powerupsEl.innerHTML = badges.join("");
  }

  // ---------- Main 3D Simulation Loop ----------
  let lastTs = performance.now();
  function animate(ts) {
    requestAnimationFrame(animate);
    const dt = Math.min(0.05, Math.max(0.001, (ts - lastTs) / 1000));
    lastTs = ts; time += dt;

    const runSpd = mode === "playing" ? speed : (mode === "menu" ? 8 : 0);
    waterTex.offset.y -= runSpd * dt * 0.055;
    waterfallTex.offset.y += dt * 1.15;

    for (let i = 0; i < segments.length; i++) {
      const seg = segments[i]; seg.position.z += runSpd * dt;
      if (seg.position.z > 22) seg.position.z -= SEG_COUNT * SEG_LEN;
      if (seg.userData.flames) seg.userData.flames.forEach((f, idx) => { f.scale.y = 0.8 + Math.sin(time * 18 + i * 2 + idx) * 0.3; f.scale.x = 0.88 + Math.cos(time * 15 + idx) * 0.14; });
    }
    for (let i = 0; i < swayingCrowns.length; i++) { swayingCrowns[i].rotation.z = Math.sin(time * 1.4 + i) * 0.055; swayingCrowns[i].rotation.x = Math.cos(time * 1.1 + i * 0.7) * 0.04; }
    for (let i = 0; i < swayingVines.length; i++) swayingVines[i].rotation.z = Math.sin(time * 1.8 + i * 1.3) * 0.09;
    for (let i = 0; i < clouds.length; i++) { clouds[i].position.x += dt * 0.8; if (clouds[i].position.x > 105) clouds[i].position.x = -105; }
    for (let i = 0; i < torchLights.length; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      torchLights[i].position.set(side * 4.1, 4.1, -6 - Math.floor(i / 2) * 20 + ((distance * 1.4) % 20));
      torchLights[i].intensity = (zoneIdx === 3 ? 3.8 : 2.4) + Math.sin(time * 16 + i * 2.1) * 0.65;
    }
    godRays.forEach((r, i) => { r.material.opacity = (zoneIdx === 3 || zoneIdx === 5) ? 0.025 : 0.07 + Math.sin(time * 0.85 + i) * 0.025; });

    const ep = emberGeo.attributes.position.array;
    for (let i = 0; i < emberCount; i++) {
      ep[i * 3 + 1] += (0.85 + (i % 3) * 0.35) * dt; ep[i * 3 + 2] += runSpd * 0.65 * dt;
      if (ep[i * 3 + 1] > 16) ep[i * 3 + 1] = 0.5; if (ep[i * 3 + 2] > 12) ep[i * 3 + 2] = -80;
    }
    emberGeo.attributes.position.needsUpdate = true;

    for (let i = burstParticles.length - 1; i >= 0; i--) {
      const pt = burstParticles[i]; pt.life -= dt; pt.vy -= 14 * dt;
      pt.mesh.position.x += pt.vx * dt; pt.mesh.position.y += pt.vy * dt; pt.mesh.position.z += pt.vz * dt;
      pt.mesh.scale.setScalar(Math.max(0.01, pt.life / pt.maxLife));
      if (pt.life <= 0) { scene.remove(pt.mesh); burstParticles.splice(i, 1); }
    }

    if (mode === "playing") {
      speed = Math.min(54, 26 + distance * 0.018);
      distance += speed * dt * 0.45;
      score = Math.floor(distance * 4 + coins * 15);

      // Cycle all 6 ChatGPT Temple Run 2 zones every 180m!
      const newZone = Math.floor(distance / 180) % ZONES.length;
      if (newZone !== zoneIdx) { zoneIdx = newZone; applyZoneVisuals(zoneIdx); sfx.zone(); }
      const z = ZONES[zoneIdx];
      curFog.lerp(tmpCol.setHex(z.fog), dt * 0.8); scene.fog.color.copy(curFog);
      scene.fog.density += (z.fogD - scene.fog.density) * dt * 0.8;
      curSun.lerp(tmpCol.setHex(z.sun), dt * 0.8); sunLight.color.copy(curSun);
      sunLight.intensity += (z.sunI - sunLight.intensity) * dt * 0.8;
      curHemiS.lerp(tmpCol.setHex(z.hemiS), dt * 0.8); hemiLight.color.copy(curHemiS);
      curHemiG.lerp(tmpCol.setHex(z.hemiG), dt * 0.8); hemiLight.groundColor.copy(curHemiG);
      curDisc.lerp(tmpCol.setHex(z.sunC), dt * 0.8); sunDisc.material.color.copy(curDisc);
      curWater.lerp(tmpCol.setHex(z.water), dt * 0.8); waterMat.color.copy(curWater);
      curWaterE.lerp(tmpCol.setHex(z.waterE), dt * 0.8); waterMat.emissive.copy(curWaterE);
      curRoadT.lerp(tmpCol.setHex(z.roadTint), dt * 0.8); roadMat.color.copy(curRoadT);

      player.x += (player.lane - player.x) * Math.min(1, dt * 14); player.tilt *= Math.pow(0.04, dt);
      if (player.y > 0 || player.vy > 0) {
        player.vy -= 42 * dt; player.y += player.vy * dt;
        if (player.y <= 0) { player.y = 0; player.vy = 0; spawnBurst(new THREE.Vector3(player.x * LANE_W, 0.15, 0.2), 0xd6b078, 6, 3.2); }
      }
      if (player.sliding) { player.slideT -= dt; if (player.slideT <= 0) player.sliding = false; }
      if (player.shield > 0) player.shield = Math.max(0, player.shield - dt);
      if (player.magnet > 0) player.magnet = Math.max(0, player.magnet - dt);
      if (player.stumble > 0) player.stumble = Math.max(0, player.stumble - dt);
      if (comboTimer > 0) { comboTimer -= dt; if (comboTimer <= 0) coinCombo = 0; }

      dustTimer -= dt;
      if (dustTimer <= 0 && player.y <= 0.05 && !player.sliding) {
        dustTimer = 0.22;
        sfx.footstep(zoneIdx);
        spawnBurst(new THREE.Vector3(player.x * LANE_W + (Math.random() - 0.5) * 0.4, 0.1, 0.35), 0xb89668, 2, 1.8);
      }
      const sk = getSkin(save.activeSkin); if (sk.trail) { trailTimer -= dt; if (trailTimer <= 0) { trailTimer = 0.07; spawnBurst(new THREE.Vector3(player.x * LANE_W, player.y + 1.4, 0.55), sk.trail, 1, 1.4); } }

      spawnTimer -= dt; if (spawnTimer <= 0) { spawnWave(); spawnTimer = Math.max(0.72, 1.45 - distance * 0.0005) * (0.9 + Math.random() * 0.2); }

      for (let i = obstacles.length - 1; i >= 0; i--) {
        const o = obstacles[i]; o.z += speed * dt; o.mesh.position.z = o.z;
        if (o.mesh.userData.flames) o.mesh.userData.flames.forEach((f, idx) => { f.scale.y = 0.78 + Math.sin(time * 20 + idx * 1.9 + i) * 0.35; });
        if (o.kind === "rock" && o.mesh.userData.boulder) {
          const b = o.mesh.userData.boulder;
          if (o.z > -46 && b.position.y > 1.0) {
            b.position.y = Math.max(1.0, b.position.y - 34 * dt);
            b.rotation.x += dt * 4;
            if (b.position.y <= 1.0 && !o.dropped) {
              o.dropped = true; shake = Math.max(shake, 0.38);
              spawnBurst(new THREE.Vector3(o.lane * LANE_W, 0.5, o.z), 0xa89278, 12, 5.5);
            }
          }
          if (o.mesh.userData.ring) o.mesh.userData.ring.scale.setScalar(0.85 + Math.sin(time * 12) * 0.14);
        }
        if (!o.hit && Math.abs(o.z) < 1.15 && Math.abs(player.x - o.lane) < 0.55) {
          let hit = false;
          if (o.kind === "pillar" || o.kind === "rock") hit = true;
          else if (o.kind === "barrier" || o.kind === "fire") hit = player.y < 1.05;
          else if (o.kind === "arch") hit = !player.sliding && player.y < 2.2;
          if (hit) {
            o.hit = true;
            if (player.shield > 0) {
              player.shield = 0; player.stumble = 0.75; shake = 0.9; sfx.shieldBreak();
              spawnBurst(new THREE.Vector3(player.x * LANE_W, 1.6, 0), 0x38d39f, 20, 8);
              scene.remove(o.mesh); obstacles.splice(i, 1); continue;
            } else { gameOver(); break; }
          }
        }
        if (o.z > 14) { scene.remove(o.mesh); obstacles.splice(i, 1); }
      }

      for (let i = pickups.length - 1; i >= 0; i--) {
        const p = pickups[i]; p.z += speed * dt;
        if (p.kind === "coin" && player.magnet > 0 && p.z > -26 && p.z < 2) { p.x += (player.x * LANE_W - p.x) * Math.min(1, dt * 11); p.y += (player.y + 1.4 - p.y) * Math.min(1, dt * 11); }
        p.mesh.position.set(p.x, p.y + Math.sin(time * 5 + i) * 0.14, p.z); p.mesh.rotation.y += dt * (p.kind === "coin" ? 4.2 : 2.6);
        if (Math.abs(p.z) < 1.6 && Math.abs(p.x - player.x * LANE_W) < 1.45 && Math.abs(p.y - (player.sliding ? 0.7 : player.y + 1.4)) < 1.85) {
          if (p.kind === "coin") { coins++; coinCombo++; comboTimer = 1.4; sfx.coin(coinCombo); spawnBurst(p.mesh.position, 0xffd36b, 5, 4); }
          else if (p.kind === "shield") { player.shield = 8; sfx.power(); spawnBurst(p.mesh.position, 0x38d39f, 14, 6); }
          else { player.magnet = 8; sfx.power(); spawnBurst(p.mesh.position, 0xff6e2b, 14, 6); }
          scene.remove(p.mesh); pickups.splice(i, 1); continue;
        }
        if (p.z > 12) { scene.remove(p.mesh); pickups.splice(i, 1); }
      }
      speedLines.style.opacity = (Math.max(0, (speed - 33) / 21) * 0.65).toFixed(2);
      updateHud();
    }

    const phase = time * (mode === "playing" ? speed * 0.52 : 7.5), swing = player.y > 0.08 ? 0.6 : Math.sin(phase);
    ambience.update(dt, zoneIdx, mode === "playing");
    runner.position.set(player.x * LANE_W, player.y, 0);
    if (glbModel && glbMixer) {
      glbMixer.update(dt * (mode === "playing" ? Math.max(0.85, speed / 22) : 0.72));
      glbModel.rotation.z = player.tilt * 0.8 + (player.stumble > 0 ? Math.sin(time * 36) * 0.16 : 0);
      glbModel.rotation.x = player.sliding ? 1.1 : (player.y > 0.1 ? -0.18 : 0.04);
      glbModel.position.y = player.sliding ? -0.68 : 0;
    } else {
      bodyPivot.rotation.z = player.tilt + (player.stumble > 0 ? Math.sin(time * 36) * 0.16 : 0);
      if (player.sliding) { bodyPivot.position.y = -0.78; bodyPivot.rotation.x = 1.05; legL.rotation.x = 0.2; legR.rotation.x = 0.5; armL.rotation.x = -0.6; armR.rotation.x = -0.6; }
      else { bodyPivot.position.y = player.y > 0.08 ? 0 : Math.abs(Math.sin(phase)) * 0.14; bodyPivot.rotation.x = 0.16; legL.rotation.x = swing * 0.95; legR.rotation.x = -swing * 0.95; armL.rotation.x = -swing * 0.85; armR.rotation.x = swing * 0.85; }
      tailPivot.rotation.x = 0.2 + Math.sin(time * 18) * 0.18; tailPivot.rotation.y = Math.cos(time * 13) * 0.26;
    }
    shieldBubble.visible = player.shield > 0; if (shieldBubble.visible) shieldBubble.rotation.y += dt * 2.2;

    const demonDist = player.stumble > 0 ? 3.2 : (distance < 50 ? 4.4 : 6.4);
    demon.position.x += (player.x * LANE_W * 0.88 - demon.position.x) * Math.min(1, dt * 6);
    demon.position.z += (demonDist - demon.position.z) * Math.min(1, dt * 3);
    demon.position.y = Math.abs(Math.sin(time * 9.5)) * 0.22;
    dArmL.rotation.x = Math.sin(time * 9.5) * 0.8 - 0.5; dArmR.rotation.x = -Math.sin(time * 9.5) * 0.8 - 0.5;

    if (shake > 0) shake = Math.max(0, shake - dt * 3.4);
    const targetFov = mode === "playing" ? 64 + Math.max(0, (speed - 26) * 0.34) : 64;
    camera.fov += (targetFov - camera.fov) * dt * 4; camera.updateProjectionMatrix();
    camera.position.set(player.x * LANE_W * 0.6 + (Math.random() - 0.5) * shake * 0.45, (mode === "menu" ? 4.0 : 4.35) + player.y * 0.38 + (mode === "playing" ? Math.sin(phase * 2) * 0.06 : 0) + (Math.random() - 0.5) * shake * 0.35, mode === "menu" ? 7.6 : 7.4);
    camera.lookAt(player.x * LANE_W * 0.32, 2.2 + player.y * 0.2, -18);
    camera.rotation.z = player.tilt * 0.14;
    renderer.render(scene, camera);
  }
  requestAnimationFrame(animate);

  // ---------- Controls ----------
  window.addEventListener("keydown", e => {
    if (["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", " "].includes(e.key)) e.preventDefault();
    if (e.key === "ArrowLeft" || e.key === "a" || e.key === "A") handleAction("left");
    else if (e.key === "ArrowRight" || e.key === "d" || e.key === "D") handleAction("right");
    else if (e.key === "ArrowUp" || e.key === "w" || e.key === "W" || e.key === " ") handleAction("jump");
    else if (e.key === "ArrowDown" || e.key === "s" || e.key === "S") handleAction("slide");
    else if (e.key === "p" || e.key === "P") { if (mode === "playing") pauseGame(); else if (mode === "paused") resumeGame(); }
    else if (e.key === "Enter" || e.key === "r" || e.key === "R") { if ((mode === "menu" || mode === "over") && shopOverlay.classList.contains("hidden")) startGame(); }
    else if (e.key === "m" || e.key === "M") { save.muted = !save.muted; persistSave(); updateAudioBtns(); }
    else if (e.key === "n" || e.key === "N") toggleMusic();
  });
  let tx = 0, ty = 0, swiped = false;
  canvas.addEventListener("touchstart", e => { const t = e.touches[0]; tx = t.clientX; ty = t.clientY; swiped = false; }, { passive: true });
  canvas.addEventListener("touchmove", e => {
    if (swiped || mode !== "playing") return;
    const t = e.touches[0], dx = t.clientX - tx, dy = t.clientY - ty;
    if (Math.hypot(dx, dy) >= 26) { swiped = true; if (Math.abs(dx) > Math.abs(dy)) handleAction(dx > 0 ? "right" : "left"); else handleAction(dy > 0 ? "slide" : "jump"); }
  }, { passive: true });
  document.querySelectorAll(".ctrl-btn").forEach(btn => { const fn = e => { e.preventDefault(); handleAction(btn.dataset.act); }; btn.addEventListener("touchstart", fn, { passive: false }); btn.addEventListener("mousedown", fn); });

  document.getElementById("playBtn").addEventListener("click", startGame);
  document.getElementById("retryBtn").addEventListener("click", startGame);
  document.getElementById("resumeBtn").addEventListener("click", resumeGame);
  document.getElementById("restartFromPauseBtn").addEventListener("click", startGame);
  document.getElementById("openShopBtn").addEventListener("click", () => openShop("menu"));
  document.getElementById("overShopBtn").addEventListener("click", () => openShop("over"));
  document.getElementById("closeShopBtn").addEventListener("click", closeShop);
  pauseBtn.addEventListener("click", () => { if (mode === "playing") pauseGame(); else if (mode === "paused") resumeGame(); });
  muteBtn.addEventListener("click", () => { save.muted = !save.muted; persistSave(); updateAudioBtns(); });
  musicBtn.addEventListener("click", toggleMusic);
  menuMusicBtn.addEventListener("click", toggleMusic);
  document.addEventListener("visibilitychange", () => { if (document.hidden && mode === "playing") pauseGame(); });
})();
