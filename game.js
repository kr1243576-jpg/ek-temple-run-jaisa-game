/* Surya Run 3D — WebGL Three.js Sacred Temple Endless Runner by Surya Studios */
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
        best: Number(raw.best) || 0,
        totalCoins: Number(raw.totalCoins) || 0,
        muted: Boolean(raw.muted),
        musicMuted: Boolean(raw.musicMuted),
        ownedSkins: owned,
        activeSkin: owned.includes(raw.activeSkin) ? raw.activeSkin : "explorer"
      };
    } catch {
      return { best: 0, totalCoins: 0, muted: false, musicMuted: false, ownedSkins: ["explorer"], activeSkin: "explorer" };
    }
  }
  const save = loadSave();
  function persistSave() {
    try { localStorage.setItem(STORE_KEY, JSON.stringify(save)); } catch {}
  }

  // ---------- Web Audio SFX & Procedural Jungle Music ----------
  let audioCtx = null, noiseBuffer = null;
  function getAudioCtx() {
    if (!audioCtx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) audioCtx = new AC();
    }
    if (audioCtx && audioCtx.state === "suspended") audioCtx.resume().catch(() => {});
    return audioCtx;
  }
  function ensureNoise(ac) {
    if (noiseBuffer) return noiseBuffer;
    const len = Math.floor(ac.sampleRate * 0.12);
    const buf = ac.createBuffer(1, len, ac.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    return (noiseBuffer = buf);
  }
  function playTone(f, fEnd, dur, type = "sine", vol = 0.11) {
    if (save.muted) return;
    const ac = getAudioCtx(); if (!ac) return;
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
    crash() { playTone(140, 38, 0.42, "sawtooth", 0.19); }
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
        if (this.melody[s]) {
          const oct = Math.floor(this.step / 16) % 2 === 1 ? 1.5 : 1;
          this.marimba(ac, this.melody[s] * oct, 0.05);
        }
        this.step++;
      }
      const bpm = Math.min(150, 124 + distance * 0.028);
      this.timer = setTimeout(() => this.schedule(), (60 / bpm / 4) * 1000);
    },
    start() { if (!save.musicMuted && !this.timer) this.schedule(); },
    stop() { if (this.timer) { clearTimeout(this.timer); this.timer = null; } }
  };

  function updateAudioBtns() {
    muteBtn.textContent = save.muted ? "🔇" : "🔊";
    muteBtn.classList.toggle("off", save.muted);
    const m = save.musicMuted ? "🔕" : "🎵";
    musicBtn.textContent = m; musicBtn.classList.toggle("off", save.musicMuted);
    menuMusicBtn.textContent = m; menuMusicBtn.classList.toggle("off", save.musicMuted);
  }
  updateAudioBtns();
  function toggleMusic() {
    save.musicMuted = !save.musicMuted; persistSave(); updateAudioBtns();
    if (save.musicMuted) jungleMusic.stop();
    else if (mode === "playing") { getAudioCtx(); jungleMusic.start(); }
  }

  // ---------- Procedural PBR Texture Factory ----------
  function makeStoneTexture(baseHex, crackHex, mossHex, tileX = 4, tileY = 6) {
    const c = document.createElement("canvas"); c.width = 512; c.height = 512;
    const x = c.getContext("2d");
    x.fillStyle = baseHex; x.fillRect(0, 0, 512, 512);
    // Subtle grain noise
    for (let i = 0; i < 6500; i++) {
      const a = Math.random() * 0.14;
      x.fillStyle = Math.random() < 0.5 ? `rgba(255,240,200,${a})` : `rgba(20,10,4,${a * 1.2})`;
      x.fillRect(Math.random() * 512, Math.random() * 512, 2 + Math.random() * 3, 2 + Math.random() * 3);
    }
    const bw = 512 / tileX, bh = 512 / tileY;
    for (let r = 0; r < tileY; r++) {
      const off = (r % 2) * (bw * 0.5);
      for (let col = -1; col <= tileX; col++) {
        const bx = col * bw + off, by = r * bh;
        // Individual stone shade variance
        const v = (Math.random() - 0.5) * 28;
        x.fillStyle = v > 0 ? `rgba(255,220,165,${v / 255})` : `rgba(25,12,5,${-v / 220})`;
        x.fillRect(bx + 3, by + 3, bw - 6, bh - 6);
        // Top bevel highlight
        x.fillStyle = "rgba(255,232,185,0.22)";
        x.fillRect(bx + 3, by + 3, bw - 6, 4);
        // Mortar gap shadow
        x.strokeStyle = crackHex; x.lineWidth = 4;
        x.strokeRect(bx + 1, by + 1, bw - 2, bh - 2);
        // Occasional weathering crack
        if (Math.random() < 0.35) {
          x.strokeStyle = "rgba(28,14,6,0.45)"; x.lineWidth = 2;
          x.beginPath();
          const sx = bx + 14 + Math.random() * (bw - 28), sy = by + 10 + Math.random() * (bh - 20);
          x.moveTo(sx, sy); x.lineTo(sx + (Math.random() - 0.5) * 38, sy + 18 + Math.random() * 24);
          x.stroke();
        }
        // Crevice moss
        if (mossHex && Math.random() < 0.4) {
          x.fillStyle = mossHex;
          x.beginPath();
          x.ellipse(bx + Math.random() * bw, by + 3, 12 + Math.random() * 22, 4 + Math.random() * 7, 0, 0, Math.PI * 2);
          x.fill();
        }
      }
    }
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.anisotropy = 4;
    return tex;
  }

  function makeBumpTexture() {
    const c = document.createElement("canvas"); c.width = 256; c.height = 256;
    const x = c.getContext("2d");
    x.fillStyle = "#888"; x.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 4200; i++) {
      const g = Math.floor(80 + Math.random() * 110);
      x.fillStyle = `rgb(${g},${g},${g})`;
      x.fillRect(Math.random() * 256, Math.random() * 256, 2 + Math.random() * 3, 2 + Math.random() * 3);
    }
    x.strokeStyle = "#1a1a1a"; x.lineWidth = 5;
    for (let r = 0; r < 6; r++) {
      const y = r * (256 / 6);
      x.beginPath(); x.moveTo(0, y); x.lineTo(256, y); x.stroke();
    }
    const t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    return t;
  }

  function makeWoodTexture() {
    const c = document.createElement("canvas"); c.width = 256; c.height = 128;
    const x = c.getContext("2d");
    x.fillStyle = "#5c3318"; x.fillRect(0, 0, 256, 128);
    for (let i = 0; i < 80; i++) {
      x.fillStyle = i % 2 ? "rgba(255,190,110,0.08)" : "rgba(20,8,2,0.22)";
      x.fillRect(0, Math.random() * 128, 256, 2 + Math.random() * 5);
    }
    // Bright amber warning bands so players immediately recognize JUMP!
    x.fillStyle = "#ffca45";
    for (let k = 0; k < 4; k++) x.fillRect(k * 64 + 14, 0, 14, 128);
    return new THREE.CanvasTexture(c);
  }

  function makeJungleFloorTexture() {
    const c = document.createElement("canvas"); c.width = 256; c.height = 256;
    const x = c.getContext("2d");
    x.fillStyle = "#1f3018"; x.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 4000; i++) {
      x.fillStyle = Math.random() < 0.5 ? "rgba(72,112,44,0.3)" : "rgba(18,28,12,0.38)";
      x.fillRect(Math.random() * 256, Math.random() * 256, 3 + Math.random() * 5, 3 + Math.random() * 5);
    }
    const t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(6, 12);
    return t;
  }

  // ---------- Three.js Scene Setup ----------
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.15;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0xd96f32);
  scene.fog = new THREE.FogExp2(0xc46830, 0.0115);

  const camera = new THREE.PerspectiveCamera(62, window.innerWidth / window.innerHeight, 0.1, 220);
  camera.position.set(0, 5.2, 8.8);
  camera.lookAt(0, 2.0, -14);

  window.addEventListener("resize", () => {
    const w = window.innerWidth, h = window.innerHeight;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h);
  });

  // Lighting
  const hemiLight = new THREE.HemisphereLight(0xffcf8a, 0x263820, 0.9);
  scene.add(hemiLight);

  const sunLight = new THREE.DirectionalLight(0xffe09c, 2.1);
  sunLight.position.set(16, 26, 10);
  sunLight.castShadow = true;
  sunLight.shadow.mapSize.set(1024, 1024);
  sunLight.shadow.camera.near = 2;
  sunLight.shadow.camera.far = 95;
  sunLight.shadow.camera.left = -18;
  sunLight.shadow.camera.right = 18;
  sunLight.shadow.camera.top = 28;
  sunLight.shadow.camera.bottom = -20;
  sunLight.shadow.bias = -0.001;
  scene.add(sunLight);

  // Subtle rim backlight so runner pops from the background
  const rimLight = new THREE.DirectionalLight(0xff8e42, 0.65);
  rimLight.position.set(-10, 8, -28);
  scene.add(rimLight);

  // Dynamic torch point lights near the runner
  const torchLights = [];
  for (let i = 0; i < 4; i++) {
    const pl = new THREE.PointLight(0xff8a2b, 2.4, 22, 1.5);
    scene.add(pl);
    torchLights.push(pl);
  }

  // Textures & shared PBR materials
  const roadTex = makeStoneTexture("#9e7a4e", "rgba(42,24,10,0.68)", "rgba(58,92,42,0.34)", 3, 6);
  const bumpTex = makeBumpTexture();
  const wallTex = makeStoneTexture("#6e4c2e", "rgba(28,15,6,0.75)", "rgba(52,82,36,0.42)", 3, 3);
  const woodTex = makeWoodTexture();
  const jungleTex = makeJungleFloorTexture();

  const roadMat = new THREE.MeshStandardMaterial({ map: roadTex, bumpMap: bumpTex, bumpScale: 0.14, roughness: 0.86, metalness: 0.08 });
  const wallMat = new THREE.MeshStandardMaterial({ map: wallTex, bumpMap: bumpTex, bumpScale: 0.22, roughness: 0.88, metalness: 0.05 });
  const mossMat = new THREE.MeshStandardMaterial({ color: 0x2a4d22, roughness: 0.95 });
  const woodMat = new THREE.MeshStandardMaterial({ map: woodTex, bumpMap: bumpTex, bumpScale: 0.1, roughness: 0.82 });
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xffc83b, emissive: 0x6b4100, emissiveIntensity: 0.45, metalness: 0.92, roughness: 0.18 });
  const shieldMat = new THREE.MeshStandardMaterial({ color: 0x38d39f, emissive: 0x16a374, emissiveIntensity: 0.85, roughness: 0.15, metalness: 0.4 });
  const magnetMat = new THREE.MeshStandardMaterial({ color: 0xff5e2b, emissive: 0xb82e0a, emissiveIntensity: 0.75, roughness: 0.2, metalness: 0.5 });
  const runeGlowMat = new THREE.MeshBasicMaterial({ color: 0xff7c2e });
  const spikeMat = new THREE.MeshStandardMaterial({ color: 0xd93829, emissive: 0x5c0e06, metalness: 0.72, roughness: 0.25 });
  const darkIronMat = new THREE.MeshStandardMaterial({ color: 0x261d17, metalness: 0.75, roughness: 0.4 });
  const jungleMat = new THREE.MeshStandardMaterial({ map: jungleTex, roughness: 0.98 });

  // ---------- Sky Backdrop, Sun & Volumetric God Rays ----------
  const skyGroup = new THREE.Group();
  const sunDisc = new THREE.Mesh(
    new THREE.SphereGeometry(14, 24, 24),
    new THREE.MeshBasicMaterial({ color: 0xffe49e, fog: false })
  );
  sunDisc.position.set(0, 26, -135);
  skyGroup.add(sunDisc);

  const sunHalo = new THREE.Mesh(
    new THREE.CircleGeometry(30, 32),
    new THREE.MeshBasicMaterial({ color: 0xff9d3b, transparent: true, opacity: 0.28, fog: false, depthWrite: false })
  );
  sunHalo.position.set(0, 26, -138);
  skyGroup.add(sunHalo);

  // Volumetric god-ray light shafts
  const rayMat = new THREE.MeshBasicMaterial({
    color: 0xffd27a, transparent: true, opacity: 0.085,
    side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false, fog: false
  });
  const godRays = [];
  for (let i = 0; i < 6; i++) {
    const ray = new THREE.Mesh(new THREE.PlaneGeometry(5.5 + Math.random() * 4, 58), rayMat);
    ray.position.set(-22 + i * 9, 20, -45 - (i % 2) * 18);
    ray.rotation.z = -0.34 + (i - 2.5) * 0.08;
    skyGroup.add(ray);
    godRays.push(ray);
  }
  scene.add(skyGroup);

  // Distant stepped pyramid silhouette on the horizon
  const pyramid = new THREE.Group();
  for (let t = 0; t < 5; t++) {
    const w = 36 - t * 6.4;
    const tier = new THREE.Mesh(new THREE.BoxGeometry(w, 5.5, w * 0.65), new THREE.MeshStandardMaterial({ color: 0x4b2416, roughness: 0.95 }));
    tier.position.set(0, 2 + t * 5.2, -108);
    pyramid.add(tier);
  }
  const shrineLight = new THREE.Mesh(new THREE.BoxGeometry(4.2, 6, 1), new THREE.MeshBasicMaterial({ color: 0xffc04d }));
  shrineLight.position.set(0, 4, -95.5);
  pyramid.add(shrineLight);
  scene.add(pyramid);

  // ---------- Environment Track Segments (Seamless Scrolling!) ----------
  const LANE_W = 2.6;
  const SEG_LEN = 18;
  const SEG_COUNT = 8;
  const segments = [];

  function buildTrackSegment() {
    const g = new THREE.Group();

    // Main weathered stone road
    const road = new THREE.Mesh(new THREE.BoxGeometry(LANE_W * 3.15, 1.2, SEG_LEN), roadMat);
    road.position.y = -0.6;
    road.receiveShadow = true;
    g.add(road);

    // Subtle carved stone lane strips
    for (const lx of [-LANE_W * 0.5, LANE_W * 0.5]) {
      const strip = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.04, SEG_LEN), new THREE.MeshStandardMaterial({ color: 0x4d311a, roughness: 0.95 }));
      strip.position.set(lx, 0.01, 0);
      strip.receiveShadow = true;
      g.add(strip);
    }

    // Side parapet walls + mossy jungle banks
    for (const side of [-1, 1]) {
      const wall = new THREE.Mesh(new THREE.BoxGeometry(1.15, 2.2, SEG_LEN), wallMat);
      wall.position.set(side * (LANE_W * 1.57 + 0.55), 0.35, 0);
      wall.castShadow = true; wall.receiveShadow = true;
      g.add(wall);

      const trim = new THREE.Mesh(new THREE.BoxGeometry(1.38, 0.28, SEG_LEN), wallMat);
      trim.position.set(side * (LANE_W * 1.57 + 0.55), 1.5, 0);
      trim.receiveShadow = true;
      g.add(trim);

      // Wide mossy jungle ground beyond wall
      const bank = new THREE.Mesh(new THREE.PlaneGeometry(36, SEG_LEN), jungleMat);
      bank.rotation.x = -Math.PI / 2;
      bank.position.set(side * 22.8, -0.3, 0);
      g.add(bank);

      // Carved stone pillar + flickering torch brazier
      const pillar = new THREE.Mesh(new THREE.BoxGeometry(1.5, 6.2, 1.5), wallMat);
      pillar.position.set(side * 5.2, 2.9, 0);
      pillar.castShadow = true; pillar.receiveShadow = true;
      g.add(pillar);

      const cap = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.5, 1.9), wallMat);
      cap.position.set(side * 5.2, 6.1, 0);
      g.add(cap);

      // Torch bowl & animated flame
      const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.25, 0.5, 8), darkIronMat);
      bowl.position.set(side * 4.25, 3.6, 0);
      g.add(bowl);

      const flame = new THREE.Mesh(
        new THREE.ConeGeometry(0.32, 0.95, 7),
        new THREE.MeshBasicMaterial({ color: 0xffa62b })
      );
      flame.position.set(side * 4.25, 4.2, 0);
      g.userData.flames = g.userData.flames || [];
      g.userData.flames.push(flame);
      g.add(flame);

      // Stylized 3D jungle palm tree behind wall
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.48, 8.8, 7), new THREE.MeshStandardMaterial({ color: 0x422a16, roughness: 0.95 }));
      trunk.position.set(side * (9.5 + Math.random() * 5), 3.6, -4 + Math.random() * 8);
      trunk.rotation.z = side * 0.14;
      g.add(trunk);

      const crown = new THREE.Group();
      crown.position.copy(trunk.position);
      crown.position.y += 4.3;
      crown.position.x -= side * 0.6;
      for (let f = 0; f < 6; f++) {
        const frond = new THREE.Mesh(new THREE.ConeGeometry(0.9, 4.2, 4), mossMat);
        frond.rotation.z = Math.PI * 0.38;
        frond.rotation.y = (f / 6) * Math.PI * 2;
        frond.position.set(Math.cos((f / 6) * Math.PI * 2) * 1.4, 0, Math.sin((f / 6) * Math.PI * 2) * 1.4);
        crown.add(frond);
      }
      g.add(crown);
    }

    // Grand overhanging temple archway on every other segment
    if (Math.random() < 0.45) {
      const arch = new THREE.Mesh(new THREE.BoxGeometry(11.6, 1.5, 1.8), wallMat);
      arch.position.set(0, 6.9, 0);
      arch.castShadow = true;
      g.add(arch);
      const ornament = new THREE.Mesh(new THREE.BoxGeometry(2.6, 1.0, 2.0), goldMat);
      ornament.position.set(0, 7.6, 0);
      g.add(ornament);
    }

    return g;
  }

  for (let i = 0; i < SEG_COUNT; i++) {
    const seg = buildTrackSegment();
    seg.position.z = 12 - i * SEG_LEN;
    scene.add(seg);
    segments.push(seg);
  }

  // ---------- Articulated 3D Runner Character ----------
  const runner = new THREE.Group();
  const bodyPivot = new THREE.Group();
  runner.add(bodyPivot);

  const skinMat = {
    jacket: new THREE.MeshStandardMaterial({ roughness: 0.55, metalness: 0.15 }),
    pack: new THREE.MeshStandardMaterial({ roughness: 0.72 }),
    buckle: new THREE.MeshStandardMaterial({ metalness: 0.85, roughness: 0.2 }),
    pants: new THREE.MeshStandardMaterial({ roughness: 0.75 }),
    bandana: new THREE.MeshStandardMaterial({ roughness: 0.5 }),
    hair: new THREE.MeshStandardMaterial({ roughness: 0.85 }),
    flesh: new THREE.MeshStandardMaterial({ color: 0xe6b08a, roughness: 0.65 })
  };

  function applyRunnerSkin(id) {
    const sk = getSkin(id);
    skinMat.jacket.color.setHex(sk.jacket);
    skinMat.pack.color.setHex(sk.pack);
    skinMat.buckle.color.setHex(sk.buckle);
    skinMat.buckle.emissive.setHex(sk.trail || 0x000000);
    skinMat.buckle.emissiveIntensity = sk.trail ? 0.5 : 0;
    skinMat.pants.color.setHex(sk.pants);
    skinMat.bandana.color.setHex(sk.bandana);
    skinMat.bandana.emissive.setHex(sk.trail || 0x000000);
    skinMat.bandana.emissiveIntensity = sk.trail ? 0.35 : 0;
    skinMat.hair.color.setHex(sk.hair);
  }
  applyRunnerSkin(save.activeSkin);

  // Torso + Explorer Backpack
  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.92, 1.15, 0.52), skinMat.jacket);
  torso.position.y = 1.68; torso.castShadow = true;
  bodyPivot.add(torso);

  const pack = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.76, 0.38), skinMat.pack);
  pack.position.set(0, 1.72, 0.4); pack.castShadow = true;
  bodyPivot.add(pack);

  const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.24, 0.08), skinMat.buckle);
  buckle.position.set(0, 1.72, 0.61);
  bodyPivot.add(buckle);

  // Head + Hair + Flowing Bandana
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.38, 16, 14), skinMat.flesh);
  head.position.y = 2.66; head.castShadow = true;
  bodyPivot.add(head);

  const hair = new THREE.Mesh(new THREE.SphereGeometry(0.39, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.6), skinMat.hair);
  hair.position.set(0, 2.71, 0.02);
  bodyPivot.add(hair);

  const headband = new THREE.Mesh(new THREE.TorusGeometry(0.38, 0.075, 8, 18), skinMat.bandana);
  headband.rotation.x = Math.PI / 2; headband.position.y = 2.74;
  bodyPivot.add(headband);

  const tailPivot = new THREE.Group();
  tailPivot.position.set(0.08, 2.72, 0.38);
  const tail1 = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.06, 0.65), skinMat.bandana);
  tail1.position.z = 0.32;
  tailPivot.add(tail1);
  const tail2 = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.05, 0.55), skinMat.bandana);
  tail2.position.set(0, 0, 0.85);
  tailPivot.add(tail2);
  bodyPivot.add(tailPivot);

  // Articulated limbs
  function makeLimb(w, h, d, mat) {
    const p = new THREE.Group();
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.y = -h / 2; m.castShadow = true;
    p.add(m);
    return p;
  }
  const armL = makeLimb(0.28, 0.92, 0.28, skinMat.flesh); armL.position.set(-0.62, 2.15, 0); bodyPivot.add(armL);
  const armR = makeLimb(0.28, 0.92, 0.28, skinMat.flesh); armR.position.set(0.62, 2.15, 0); bodyPivot.add(armR);
  const legL = makeLimb(0.34, 1.08, 0.34, skinMat.pants); legL.position.set(-0.24, 1.12, 0); bodyPivot.add(legL);
  const legR = makeLimb(0.34, 1.08, 0.34, skinMat.pants); legR.position.set(0.24, 1.12, 0); bodyPivot.add(legR);

  // Shield force-field bubble
  const shieldBubble = new THREE.Mesh(
    new THREE.SphereGeometry(1.75, 20, 18),
    new THREE.MeshBasicMaterial({ color: 0x38d39f, transparent: true, opacity: 0.24, wireframe: true })
  );
  shieldBubble.position.y = 1.6;
  shieldBubble.visible = false;
  runner.add(shieldBubble);

  runner.position.set(0, 0, 0);
  scene.add(runner);

  // ---------- 3D Chasing Shadow Demon Guardian ----------
  const demon = new THREE.Group();
  const demonMat = new THREE.MeshStandardMaterial({ color: 0x160b0a, roughness: 0.9, metalness: 0.2 });
  const demonTorso = new THREE.Mesh(new THREE.BoxGeometry(1.7, 1.85, 1.1), demonMat);
  demonTorso.position.y = 1.9; demonTorso.castShadow = true; demon.add(demonTorso);
  const demonHead = new THREE.Mesh(new THREE.SphereGeometry(0.65, 12, 12), demonMat);
  demonHead.position.set(0, 3.15, -0.15); demon.add(demonHead);
  const eyeMat = new THREE.MeshBasicMaterial({ color: 0xff2a1a });
  for (const ex of [-0.24, 0.24]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 8), eyeMat);
    eye.position.set(ex, 3.2, -0.72); demon.add(eye);
  }
  for (const sx of [-1, 1]) {
    const horn = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.72, 6), demonMat);
    horn.position.set(sx * 0.42, 3.72, -0.1); horn.rotation.z = sx * -0.45; demon.add(horn);
  }
  const dArmL = makeLimb(0.45, 1.45, 0.45, demonMat); dArmL.position.set(-1.12, 2.6, 0); demon.add(dArmL);
  const dArmR = makeLimb(0.45, 1.45, 0.45, demonMat); dArmR.position.set(1.12, 2.6, 0); demon.add(dArmR);
  demon.position.set(0, 0, 5.6);
  scene.add(demon);

  // ---------- 3D Ambient Ember/Firefly Dust Field ----------
  const emberCount = 120;
  const emberPos = new Float32Array(emberCount * 3);
  for (let i = 0; i < emberCount; i++) {
    emberPos[i * 3] = (Math.random() - 0.5) * 26;
    emberPos[i * 3 + 1] = 0.5 + Math.random() * 14;
    emberPos[i * 3 + 2] = -Math.random() * 85 + 8;
  }
  const emberGeo = new THREE.BufferGeometry();
  emberGeo.setAttribute("position", new THREE.BufferAttribute(emberPos, 3));
  const emberPoints = new THREE.Points(emberGeo, new THREE.PointsMaterial({ color: 0xffd27a, size: 0.28, transparent: true, opacity: 0.85 }));
  scene.add(emberPoints);

  // ---------- Dynamic 3D Burst Particles ----------
  const burstParticles = [];
  const sparkGeo = new THREE.BoxGeometry(0.18, 0.18, 0.18);
  function spawnBurst(pos, colorHex, count = 10, spread = 5.5) {
    const mat = new THREE.MeshBasicMaterial({ color: colorHex });
    for (let i = 0; i < count; i++) {
      const m = new THREE.Mesh(sparkGeo, mat);
      m.position.copy(pos);
      scene.add(m);
      burstParticles.push({
        mesh: m,
        vx: (Math.random() - 0.5) * spread,
        vy: 1.8 + Math.random() * spread * 0.75,
        vz: (Math.random() - 0.5) * spread,
        life: 0.35 + Math.random() * 0.32,
        maxLife: 0.65
      });
    }
  }

  // ---------- 3D Obstacle & Pickup Builders ----------
  function makeObstacleMesh(kind) {
    const g = new THREE.Group();
    if (kind === "pillar") {
      const base = new THREE.Mesh(new THREE.BoxGeometry(2.05, 0.55, 1.55), wallMat);
      base.position.y = 0.28; base.castShadow = true; base.receiveShadow = true; g.add(base);
      const body = new THREE.Mesh(new THREE.BoxGeometry(1.75, 3.6, 1.3), wallMat);
      body.position.y = 2.1; body.castShadow = true; body.receiveShadow = true; g.add(body);
      const cap = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.45, 1.6), wallMat);
      cap.position.y = 4.0; cap.castShadow = true; g.add(cap);
      // Glowing ancient idol eyes
      for (const ex of [-0.36, 0.36]) {
        const e = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.18, 0.08), runeGlowMat);
        e.position.set(ex, 2.75, 0.67); g.add(e);
      }
      const trim = new THREE.Mesh(new THREE.BoxGeometry(1.85, 0.14, 1.36), goldMat);
      trim.position.y = 1.1; g.add(trim);
    } else if (kind === "barrier") {
      const log = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 2.45, 12), woodMat);
      log.rotation.z = Math.PI / 2; log.position.y = 0.58; log.castShadow = true; g.add(log);
    } else if (kind === "fire") {
      const rim = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.25, 0.26, 12), darkIronMat);
      rim.position.y = 0.13; g.add(rim);
      const coals = new THREE.Mesh(new THREE.CircleGeometry(0.98, 12), new THREE.MeshBasicMaterial({ color: 0xff4500 }));
      coals.rotation.x = -Math.PI / 2; coals.position.y = 0.27; g.add(coals);
      g.userData.flames = [];
      for (let k = -1; k <= 1; k++) {
        const fl = new THREE.Mesh(new THREE.ConeGeometry(0.36, 1.45, 6), new THREE.MeshBasicMaterial({ color: k === 0 ? 0xffdd44 : 0xff6600 }));
        fl.position.set(k * 0.45, 0.85, 0); g.add(fl);
        g.userData.flames.push(fl);
      }
    } else if (kind === "arch") {
      for (const sx of [-1.15, 1.15]) {
        const post = new THREE.Mesh(new THREE.BoxGeometry(0.42, 4.3, 0.72), wallMat);
        post.position.set(sx, 2.15, 0); post.castShadow = true; g.add(post);
      }
      const beam = new THREE.Mesh(new THREE.BoxGeometry(2.75, 1.75, 0.86), wallMat);
      beam.position.y = 3.15; beam.castShadow = true; g.add(beam);
      for (let k = -2; k <= 2; k++) {
        const sp = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.55, 6), spikeMat);
        sp.rotation.x = Math.PI; sp.position.set(k * 0.44, 2.02, 0.12); g.add(sp);
      }
      const bar = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.18, 0.9), goldMat);
      bar.position.y = 2.45; g.add(bar);
    }
    return g;
  }

  const coinGeo = new THREE.CylinderGeometry(0.42, 0.42, 0.13, 16);
  function makePickupMesh(kind) {
    if (kind === "coin") {
      const m = new THREE.Mesh(coinGeo, goldMat);
      m.rotation.x = Math.PI / 2; m.castShadow = true; return m;
    }
    if (kind === "shield") {
      const m = new THREE.Mesh(new THREE.OctahedronGeometry(0.55, 0), shieldMat);
      return m;
    }
    const m = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.14, 8, 16), magnetMat);
    return m;
  }

  // ---------- Biomes (Dynamic Environment Transitions!) ----------
  const BIOMES = [
    { name: "DAWN", bg: 0xd96f32, fog: 0xc86e34, fogD: 0.011, sun: 0xffe09c, sunI: 2.1, hemiS: 0xffd28f, hemiG: 0x263820, sunC: 0xffe7a8 },
    { name: "SUNSET", bg: 0x993524, fog: 0x8f3320, fogD: 0.0125, sun: 0xff9b54, sunI: 1.9, hemiS: 0xff8b5e, hemiG: 0x221614, sunC: 0xff8a3d },
    { name: "NIGHT", bg: 0x11172a, fog: 0x141b30, fogD: 0.0155, sun: 0x8aa8ff, sunI: 0.95, hemiS: 0x5c75b8, hemiG: 0x0e1410, sunC: 0xd4e2ff },
    { name: "LAVA", bg: 0x3b120c, fog: 0x45140c, fogD: 0.0138, sun: 0xff6e2b, sunI: 1.65, hemiS: 0xff7b42, hemiG: 0x2b0b06, sunC: 0xffb347 }
  ];
  const curBg = new THREE.Color(BIOMES[0].bg);
  const curFog = new THREE.Color(BIOMES[0].fog);
  const curSun = new THREE.Color(BIOMES[0].sun);
  const curHemiS = new THREE.Color(BIOMES[0].hemiS);
  const curHemiG = new THREE.Color(BIOMES[0].hemiG);
  const curDisc = new THREE.Color(BIOMES[0].sunC);
  const tmpCol = new THREE.Color();

  // ---------- Game State ----------
  let mode = "menu", shopReturnTo = "menu";
  let distance = 0, score = 0, coins = 0, speed = 26, time = 0;
  let spawnTimer = 0.6, trailTimer = 0, dustTimer = 0, shake = 0, flash = 0, coinCombo = 0, comboTimer = 0;
  let biomeIdx = 0;

  const player = {
    lane: 0, x: 0, y: 0, vy: 0,
    sliding: false, slideT: 0, shield: 0, magnet: 0, stumble: 0, tilt: 0
  };
  let obstacles = [], pickups = [];

  function syncMenuStats() {
    startBest.textContent = save.best.toLocaleString();
    startCoins.textContent = save.totalCoins.toLocaleString();
    shopCoins.textContent = save.totalCoins.toLocaleString();
    finalTotalCoins.textContent = save.totalCoins.toLocaleString();
    activeSkinLabel.textContent = getSkin(save.activeSkin).name;
  }
  syncMenuStats();

  function renderShop() {
    syncMenuStats();
    skinGrid.innerHTML = "";
    for (const sk of SKINS) {
      const owned = save.ownedSkins.includes(sk.id);
      const equipped = save.activeSkin === sk.id;
      const card = document.createElement("div");
      card.className = "skin-card" + (equipped ? " equipped" : "");
      const swatch = document.createElement("div");
      swatch.className = "skin-swatch"; swatch.style.background = sk.bg;
      if (sk.glow) swatch.style.boxShadow = `0 0 12px ${sk.glow}`;
      swatch.innerHTML = `<div class="swatch-head"><div class="swatch-band" style="background:${hex(sk.bandana)}"></div></div><div class="swatch-body" style="background:${hex(sk.jacket)}; border-top:2px solid ${hex(sk.buckle)}"></div>`;
      const name = document.createElement("div"); name.className = "skin-name"; name.textContent = sk.name;
      const btn = document.createElement("button"); btn.type = "button";
      if (equipped) { btn.className = "skin-btn active"; btn.textContent = "✓ EQUIPPED"; }
      else if (owned) {
        btn.className = "skin-btn equip"; btn.textContent = "EQUIP";
        btn.addEventListener("click", () => { save.activeSkin = sk.id; applyRunnerSkin(sk.id); persistSave(); sfx.equip(); renderShop(); });
      } else {
        btn.className = "skin-btn buy"; btn.textContent = `🪙 ${sk.price}`; btn.disabled = save.totalCoins < sk.price;
        btn.addEventListener("click", () => {
          if (save.totalCoins < sk.price) return;
          save.totalCoins -= sk.price; save.ownedSkins.push(sk.id); save.activeSkin = sk.id;
          applyRunnerSkin(sk.id); persistSave(); sfx.buy(); renderShop();
        });
      }
      card.append(swatch, name, btn); skinGrid.appendChild(card);
    }
  }
  function openShop(from) {
    shopReturnTo = from; startOverlay.classList.add("hidden"); overOverlay.classList.add("hidden");
    shopOverlay.classList.remove("hidden"); renderShop();
  }
  function closeShop() {
    shopOverlay.classList.add("hidden"); syncMenuStats();
    (shopReturnTo === "over" ? overOverlay : startOverlay).classList.remove("hidden");
  }

  function clearEntities() {
    for (const o of obstacles) scene.remove(o.mesh);
    for (const p of pickups) scene.remove(p.mesh);
    obstacles = []; pickups = [];
  }

  function resetGame() {
    clearEntities();
    distance = 0; score = 0; coins = 0; speed = 26; spawnTimer = 0.7;
    trailTimer = 0; dustTimer = 0; shake = 0; flash = 0; coinCombo = 0; comboTimer = 0;
    biomeIdx = 0; biomeBadge.textContent = "DAWN";
    player.lane = 0; player.x = 0; player.y = 0; player.vy = 0;
    player.sliding = false; player.slideT = 0; player.shield = 0; player.magnet = 0; player.stumble = 0; player.tilt = 0;
    demon.position.set(0, 0, 5.4);
    for (let i = 0; i < 6; i++) addPickup(0, 1.0, -24 - i * 3.8, "coin");
    updateHud();
  }

  function addObstacle(lane, z, kind) {
    const mesh = makeObstacleMesh(kind);
    mesh.position.set(lane * LANE_W, 0, z);
    scene.add(mesh);
    obstacles.push({ lane, z, kind, mesh, hit: false });
  }
  function addPickup(lane, y, z, kind) {
    const mesh = makePickupMesh(kind);
    mesh.position.set(lane * LANE_W, y, z);
    scene.add(mesh);
    pickups.push({ lane, x: lane * LANE_W, y, z, kind, mesh });
  }

  function spawnWave() {
    const zBase = -88;
    const diff = Math.min(1, distance / 1400);
    const lanes = [-1, 0, 1];
    const r = Math.random();
    if (r < 0.27) {
      const kind = Math.random() < 0.5 ? "barrier" : "fire";
      const l = lanes[Math.floor(Math.random() * 3)];
      addObstacle(l, zBase, kind);
      for (let i = -1; i <= 1; i++) addPickup(l, 2.3 - Math.abs(i) * 0.7, zBase + i * 3.2, "coin");
      if (diff > 0.25 && Math.random() < 0.55) addObstacle(lanes.filter(a => a !== l)[Math.floor(Math.random() * 2)], zBase, "pillar");
    } else if (r < 0.52) {
      const l = lanes[Math.floor(Math.random() * 3)];
      addObstacle(l, zBase, "arch");
      for (let i = -1; i <= 1; i++) addPickup(l, 0.75, zBase + i * 3.0, "coin");
      if (Math.random() < 0.45 + diff * 0.3) addObstacle(lanes.filter(a => a !== l)[Math.floor(Math.random() * 2)], zBase, "pillar");
    } else if (r < 0.8) {
      const safe = lanes[Math.floor(Math.random() * 3)];
      const blocked = lanes.filter(a => a !== safe);
      const count = Math.random() < 0.38 + diff * 0.42 ? 2 : 1;
      for (let i = 0; i < count; i++) addObstacle(blocked[i], zBase, "pillar");
      for (let i = 0; i < 4; i++) addPickup(safe, 1.0, zBase + 6 - i * 3.6, "coin");
    } else {
      const kind = Math.random() < 0.55 ? "barrier" : "arch";
      for (const l of lanes) addObstacle(l, zBase, kind);
      const cl = lanes[Math.floor(Math.random() * 3)];
      addPickup(cl, kind === "barrier" ? 2.5 : 0.75, zBase, "coin");
    }
    if (Math.random() < 0.18 && distance > 35) {
      addPickup(lanes[Math.floor(Math.random() * 3)], 1.35, zBase - 8, Math.random() < 0.5 ? "shield" : "magnet");
    }
  }

  function startGame() {
    getAudioCtx(); resetGame(); mode = "playing";
    startOverlay.classList.add("hidden"); shopOverlay.classList.add("hidden");
    pauseOverlay.classList.add("hidden"); overOverlay.classList.add("hidden");
    hud.classList.remove("hidden"); touchHint.classList.remove("hidden"); biomeBadge.classList.remove("hidden");
    jungleMusic.start();
  }
  function pauseGame() { if (mode === "playing") { mode = "paused"; jungleMusic.stop(); pauseOverlay.classList.remove("hidden"); } }
  function resumeGame() { if (mode === "paused") { mode = "playing"; pauseOverlay.classList.add("hidden"); lastTs = performance.now(); jungleMusic.start(); } }
  function gameOver() {
    mode = "over"; jungleMusic.stop(); sfx.crash(); shake = 1.4;
    spawnBurst(new THREE.Vector3(player.x * LANE_W, 1.6, 0), 0xff6e2b, 24, 9);
    const isBest = score > save.best; if (isBest) save.best = score;
    save.totalCoins += coins; persistSave(); syncMenuStats();
    finalScore.textContent = score.toLocaleString();
    finalCoins.textContent = coins.toLocaleString();
    finalDist.textContent = Math.floor(distance) + "m";
    finalBest.textContent = save.best.toLocaleString();
    newBestBadge.classList.toggle("hidden", !isBest);
    hud.classList.add("hidden"); touchHint.classList.add("hidden"); biomeBadge.classList.add("hidden");
    speedLines.style.opacity = "0";
    setTimeout(() => { if (mode === "over") overOverlay.classList.remove("hidden"); }, 340);
  }

  function moveLane(dir) {
    if (mode !== "playing") return;
    const next = Math.max(-1, Math.min(1, player.lane + dir));
    if (next !== player.lane) { player.lane = next; player.tilt = -dir * 0.34; sfx.lane(); }
  }
  function doJump() {
    if (mode !== "playing") return;
    if (player.y <= 0.03) {
      player.vy = 16.5; player.sliding = false; player.slideT = 0; sfx.jump();
      spawnBurst(new THREE.Vector3(player.x * LANE_W, 0.25, 0.2), 0xd6b078, 8, 4);
    }
  }
  function doSlide() {
    if (mode !== "playing") return;
    if (player.y > 0.1) player.vy = -28;
    player.sliding = true; player.slideT = 0.68; sfx.slide();
    spawnBurst(new THREE.Vector3(player.x * LANE_W, 0.2, 0.5), 0xd6b078, 7, 3.8);
  }
  function handleAction(act) {
    if (act === "left") moveLane(-1);
    else if (act === "right") moveLane(1);
    else if (act === "jump") doJump();
    else if (act === "slide") doSlide();
  }

  function updateHud() {
    scoreVal.textContent = score.toLocaleString();
    coinVal.textContent = coins.toLocaleString();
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

    // Flicker torch flames & ambient torch lights
    const runSpd = mode === "playing" ? speed : (mode === "menu" ? 9 : 0);
    for (let i = 0; i < segments.length; i++) {
      const seg = segments[i];
      seg.position.z += runSpd * dt;
      if (seg.position.z > 22) seg.position.z -= SEG_COUNT * SEG_LEN;
      if (seg.userData.flames) {
        seg.userData.flames.forEach((f, idx) => {
          f.scale.y = 0.8 + Math.sin(time * 16 + i * 2 + idx) * 0.28;
          f.scale.x = 0.88 + Math.cos(time * 14 + idx) * 0.14;
        });
      }
    }

    // Position flickering point lights along nearest walls
    for (let i = 0; i < torchLights.length; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      torchLights[i].position.set(side * 4.1, 4.1, -6 - Math.floor(i / 2) * 20 + ((distance * 1.4) % 20));
      torchLights[i].intensity = 2.0 + Math.sin(time * 15 + i * 2.1) * 0.55;
    }

    // Float god rays gently & drift ambient embers
    godRays.forEach((r, i) => {
      r.material.opacity = biomeIdx === 2 ? 0.025 : 0.065 + Math.sin(time * 0.8 + i) * 0.025;
    });
    const ep = emberGeo.attributes.position.array;
    for (let i = 0; i < emberCount; i++) {
      ep[i * 3 + 1] += (0.8 + (i % 3) * 0.35) * dt;
      ep[i * 3 + 2] += runSpd * 0.65 * dt;
      if (ep[i * 3 + 1] > 16) ep[i * 3 + 1] = 0.5;
      if (ep[i * 3 + 2] > 12) ep[i * 3 + 2] = -78;
    }
    emberGeo.attributes.position.needsUpdate = true;

    // Update burst particles
    for (let i = burstParticles.length - 1; i >= 0; i--) {
      const pt = burstParticles[i];
      pt.life -= dt;
      pt.vy -= 14 * dt;
      pt.mesh.position.x += pt.vx * dt;
      pt.mesh.position.y += pt.vy * dt;
      pt.mesh.position.z += pt.vz * dt;
      const sc = Math.max(0.01, pt.life / pt.maxLife);
      pt.mesh.scale.setScalar(sc);
      if (pt.life <= 0) { scene.remove(pt.mesh); burstParticles.splice(i, 1); }
    }

    if (mode === "playing") {
      speed = Math.min(54, 26 + distance * 0.018);
      distance += speed * dt * 0.45;
      score = Math.floor(distance * 4 + coins * 15);

      // Smooth biome transitions every 300m
      const newBiome = Math.floor(distance / 300) % BIOMES.length;
      if (newBiome !== biomeIdx) { biomeIdx = newBiome; biomeBadge.textContent = BIOMES[biomeIdx].name; }
      const b = BIOMES[biomeIdx];
      curBg.lerp(tmpCol.setHex(b.bg), dt * 0.6); scene.background.copy(curBg);
      curFog.lerp(tmpCol.setHex(b.fog), dt * 0.6); scene.fog.color.copy(curFog);
      scene.fog.density += (b.fogD - scene.fog.density) * dt * 0.6;
      curSun.lerp(tmpCol.setHex(b.sun), dt * 0.6); sunLight.color.copy(curSun);
      sunLight.intensity += (b.sunI - sunLight.intensity) * dt * 0.6;
      curHemiS.lerp(tmpCol.setHex(b.hemiS), dt * 0.6); hemiLight.color.copy(curHemiS);
      curHemiG.lerp(tmpCol.setHex(b.hemiG), dt * 0.6); hemiLight.groundColor.copy(curHemiG);
      curDisc.lerp(tmpCol.setHex(b.sunC), dt * 0.6); sunDisc.material.color.copy(curDisc);

      // Player physics
      player.x += (player.lane - player.x) * Math.min(1, dt * 14);
      player.tilt *= Math.pow(0.04, dt);
      if (player.y > 0 || player.vy > 0) {
        player.vy -= 42 * dt; player.y += player.vy * dt;
        if (player.y <= 0) { player.y = 0; player.vy = 0; spawnBurst(new THREE.Vector3(player.x * LANE_W, 0.15, 0.2), 0xd6b078, 6, 3.2); }
      }
      if (player.sliding) { player.slideT -= dt; if (player.slideT <= 0) player.sliding = false; }
      if (player.shield > 0) player.shield = Math.max(0, player.shield - dt);
      if (player.magnet > 0) player.magnet = Math.max(0, player.magnet - dt);
      if (player.stumble > 0) player.stumble = Math.max(0, player.stumble - dt);
      if (comboTimer > 0) { comboTimer -= dt; if (comboTimer <= 0) coinCombo = 0; }

      // Footstep dust puffs & skin trail
      dustTimer -= dt;
      if (dustTimer <= 0 && player.y <= 0.05 && !player.sliding) {
        dustTimer = 0.16;
        spawnBurst(new THREE.Vector3(player.x * LANE_W + (Math.random() - 0.5) * 0.4, 0.1, 0.35), 0xb89668, 2, 1.8);
      }
      const sk = getSkin(save.activeSkin);
      if (sk.trail) {
        trailTimer -= dt;
        if (trailTimer <= 0) {
          trailTimer = 0.07;
          spawnBurst(new THREE.Vector3(player.x * LANE_W, player.y + 1.4, 0.55), sk.trail, 1, 1.4);
        }
      }

      // Spawn waves
      spawnTimer -= dt;
      if (spawnTimer <= 0) {
        spawnWave();
        spawnTimer = Math.max(0.72, 1.45 - distance * 0.0005) * (0.9 + Math.random() * 0.2);
      }

      // Update obstacles & collisions
      for (let i = obstacles.length - 1; i >= 0; i--) {
        const o = obstacles[i];
        o.z += speed * dt; o.mesh.position.z = o.z;
        if (o.mesh.userData.flames) {
          o.mesh.userData.flames.forEach((f, idx) => { f.scale.y = 0.78 + Math.sin(time * 20 + idx * 1.9 + i) * 0.35; });
        }
        if (!o.hit && Math.abs(o.z) < 1.15 && Math.abs(player.x - o.lane) < 0.55) {
          let hit = false;
          if (o.kind === "pillar") hit = true;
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

      // Update pickups & magnet
      for (let i = pickups.length - 1; i >= 0; i--) {
        const p = pickups[i];
        p.z += speed * dt;
        if (p.kind === "coin" && player.magnet > 0 && p.z > -26 && p.z < 2) {
          p.x += (player.x * LANE_W - p.x) * Math.min(1, dt * 11);
          p.y += (player.y + 1.4 - p.y) * Math.min(1, dt * 11);
        }
        p.mesh.position.set(p.x, p.y + Math.sin(time * 5 + i) * 0.14, p.z);
        p.mesh.rotation.y += dt * (p.kind === "coin" ? 4.2 : 2.6);
        if (Math.abs(p.z) < 1.6 && Math.abs(p.x - player.x * LANE_W) < 1.45 && Math.abs(p.y - (player.sliding ? 0.7 : player.y + 1.4)) < 1.85) {
          if (p.kind === "coin") { coins++; coinCombo++; comboTimer = 1.4; sfx.coin(coinCombo); spawnBurst(p.mesh.position, 0xffd36b, 5, 4); }
          else if (p.kind === "shield") { player.shield = 8; sfx.power(); spawnBurst(p.mesh.position, 0x38d39f, 14, 6); }
          else { player.magnet = 8; sfx.power(); spawnBurst(p.mesh.position, 0xff6e2b, 14, 6); }
          scene.remove(p.mesh); pickups.splice(i, 1); continue;
        }
        if (p.z > 12) { scene.remove(p.mesh); pickups.splice(i, 1); }
      }

      // Dynamic speed lines
      const spdNorm = Math.max(0, (speed - 33) / 21);
      speedLines.style.opacity = (spdNorm * 0.65).toFixed(2);
      updateHud();
    }

    // Animate 3D Runner limbs, bandana & pose
    const phase = time * (mode === "playing" ? speed * 0.52 : 7.5);
    const swing = player.y > 0.08 ? 0.6 : Math.sin(phase);
    runner.position.set(player.x * LANE_W, player.y, 0);
    bodyPivot.rotation.z = player.tilt + (player.stumble > 0 ? Math.sin(time * 36) * 0.16 : 0);
    if (player.sliding) {
      bodyPivot.position.y = -0.78;
      bodyPivot.rotation.x = 1.05;
      legL.rotation.x = 0.2; legR.rotation.x = 0.5;
      armL.rotation.x = -0.6; armR.rotation.x = -0.6;
    } else {
      bodyPivot.position.y = player.y > 0.08 ? 0 : Math.abs(Math.sin(phase)) * 0.14;
      bodyPivot.rotation.x = 0.16;
      legL.rotation.x = swing * 0.95; legR.rotation.x = -swing * 0.95;
      armL.rotation.x = -swing * 0.85; armR.rotation.x = swing * 0.85;
    }
    tailPivot.rotation.x = 0.2 + Math.sin(time * 18) * 0.18;
    tailPivot.rotation.y = Math.cos(time * 13) * 0.26;
    shieldBubble.visible = player.shield > 0;
    if (shieldBubble.visible) shieldBubble.rotation.y += dt * 2.2;

    // Looming Shadow Demon chase behind runner
    const demonDist = player.stumble > 0 ? 3.2 : (distance < 50 ? 4.4 : 6.4);
    demon.position.x += (player.x * LANE_W * 0.88 - demon.position.x) * Math.min(1, dt * 6);
    demon.position.z += (demonDist - demon.position.z) * Math.min(1, dt * 3);
    demon.position.y = Math.abs(Math.sin(time * 9.5)) * 0.22;
    dArmL.rotation.x = Math.sin(time * 9.5) * 0.8 - 0.5;
    dArmR.rotation.x = -Math.sin(time * 9.5) * 0.8 - 0.5;

    // Dynamic 3D Camera (FOV warp + lane bank + running bob + shake)
    if (shake > 0) shake = Math.max(0, shake - dt * 3.4);
    const sx = (Math.random() - 0.5) * shake * 0.45;
    const sy = (Math.random() - 0.5) * shake * 0.35;
    const targetFov = mode === "playing" ? 62 + Math.max(0, (speed - 26) * 0.36) : 60;
    camera.fov += (targetFov - camera.fov) * dt * 4;
    camera.updateProjectionMatrix();
    camera.position.set(
      player.x * LANE_W * 0.62 + sx,
      5.2 + player.y * 0.38 + (mode === "playing" ? Math.sin(phase * 2) * 0.06 : 0) + sy,
      mode === "menu" ? 9.6 : 8.6
    );
    camera.lookAt(player.x * LANE_W * 0.35, 2.0 + player.y * 0.22, -16);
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
    if (Math.hypot(dx, dy) >= 26) {
      swiped = true;
      if (Math.abs(dx) > Math.abs(dy)) handleAction(dx > 0 ? "right" : "left");
      else handleAction(dy > 0 ? "slide" : "jump");
    }
  }, { passive: true });

  document.querySelectorAll(".ctrl-btn").forEach(btn => {
    const fn = e => { e.preventDefault(); handleAction(btn.dataset.act); };
    btn.addEventListener("touchstart", fn, { passive: false });
    btn.addEventListener("mousedown", fn);
  });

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
