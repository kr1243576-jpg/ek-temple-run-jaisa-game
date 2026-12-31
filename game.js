/* Temple Dash — Pseudo-3D Endless Runner with Jungle Music & Skins Shop */
(() => {
  const canvas = document.getElementById("gameCanvas");
  const ctx = canvas.getContext("2d");

  // UI refs
  const hud = document.getElementById("hud");
  const touchHint = document.getElementById("touchHint");
  const scoreVal = document.getElementById("scoreVal");
  const coinVal = document.getElementById("coinVal");
  const powerupsEl = document.getElementById("powerups");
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

  // Skins catalog
  const SKINS = [
    {
      id: "explorer",
      name: "Explorer",
      price: 0,
      bg: "#3b2314",
      jacket: "#d95b2b",
      pack: "#70421e",
      buckle: "#f5be4f",
      pants: "#223047",
      bandana: "#ff4e32",
      hair: "#2b1a0e",
      trail: null,
      glow: null
    },
    {
      id: "ninja",
      name: "Shadow Ninja",
      price: 60,
      bg: "#161f38",
      jacket: "#232f4f",
      pack: "#11182c",
      buckle: "#38d9ff",
      pants: "#0f1526",
      bandana: "#38d9ff",
      hair: "#0e111b",
      trail: "#38d9ff",
      glow: "rgba(56, 217, 255, 0.25)"
    },
    {
      id: "ranger",
      name: "Jungle Ranger",
      price: 120,
      bg: "#183321",
      jacket: "#2b7a4b",
      pack: "#6b4726",
      buckle: "#f5be4f",
      pants: "#2b251c",
      bandana: "#f5be4f",
      hair: "#3c2411",
      trail: "#7ef09e",
      glow: null
    },
    {
      id: "pharaoh",
      name: "Sun Pharaoh",
      price: 220,
      bg: "#3b2c10",
      jacket: "#e6b432",
      pack: "#1f6f78",
      buckle: "#fff2a6",
      pants: "#1d3d4a",
      bandana: "#27c2c7",
      hair: "#261c0f",
      trail: "#ffd36b",
      glow: "rgba(255, 211, 107, 0.3)"
    },
    {
      id: "lava",
      name: "Lava Runner",
      price: 350,
      bg: "#38120c",
      jacket: "#b8251e",
      pack: "#2e1110",
      buckle: "#ff9b38",
      pants: "#240d0c",
      bandana: "#ff7e1a",
      hair: "#1a0a09",
      trail: "#ff6e2b",
      glow: "rgba(255, 110, 43, 0.35)"
    },
    {
      id: "jade",
      name: "Jade Spirit",
      price: 500,
      bg: "#0e332c",
      jacket: "#22a885",
      pack: "#145749",
      buckle: "#fff2b2",
      pants: "#103a34",
      bandana: "#9effde",
      hair: "#15473e",
      trail: "#5cffc7",
      glow: "rgba(56, 211, 159, 0.38)"
    }
  ];

  function getSkin(id) {
    return SKINS.find(s => s.id === id) || SKINS[0];
  }

  // Storage
  const STORE_KEY = "temple_dash_save_v1";
  function loadSave() {
    try {
      const raw = JSON.parse(localStorage.getItem(STORE_KEY) || "{}");
      const owned = Array.isArray(raw.ownedSkins) && raw.ownedSkins.length
        ? Array.from(new Set(["explorer", ...raw.ownedSkins]))
        : ["explorer"];
      const active = owned.includes(raw.activeSkin) ? raw.activeSkin : "explorer";
      return {
        best: Number(raw.best) || 0,
        totalCoins: Number(raw.totalCoins) || 0,
        muted: Boolean(raw.muted),
        musicMuted: Boolean(raw.musicMuted),
        ownedSkins: owned,
        activeSkin: active
      };
    } catch {
      return {
        best: 0,
        totalCoins: 0,
        muted: false,
        musicMuted: false,
        ownedSkins: ["explorer"],
        activeSkin: "explorer"
      };
    }
  }
  function persistSave() {
    try {
      localStorage.setItem(STORE_KEY, JSON.stringify(save));
    } catch {}
  }
  const save = loadSave();

  // Audio synthesizer (SFX + Procedural Jungle Music)
  let audioCtx = null;
  let noiseBuffer = null;
  function getAudioCtx() {
    if (!audioCtx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) audioCtx = new AC();
    }
    if (audioCtx && audioCtx.state === "suspended") {
      audioCtx.resume().catch(() => {});
    }
    return audioCtx;
  }

  function ensureNoiseBuffer(ac) {
    if (noiseBuffer) return noiseBuffer;
    const len = Math.floor(ac.sampleRate * 0.12);
    const buf = ac.createBuffer(1, len, ac.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    noiseBuffer = buf;
    return buf;
  }

  function playTone(freq, endFreq, dur, type = "sine", vol = 0.12, ignoreSfxMute = false) {
    if (!ignoreSfxMute && save.muted) return;
    const ac = getAudioCtx();
    if (!ac) return;
    const now = ac.currentTime;
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== freq) osc.frequency.exponentialRampToValueAtTime(Math.max(30, endFreq), now + dur);
    gain.gain.setValueAtTime(vol, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
    osc.connect(gain);
    gain.connect(ac.destination);
    osc.start(now);
    osc.stop(now + dur);
  }

  const sfx = {
    coin(combo = 0) {
      const base = 660 + Math.min(combo, 12) * 42;
      playTone(base, base * 1.45, 0.11, "triangle", 0.11);
    },
    jump() { playTone(210, 520, 0.14, "sine", 0.12); },
    slide() { playTone(260, 110, 0.16, "sawtooth", 0.06); },
    lane() { playTone(320, 410, 0.06, "triangle", 0.07); },
    buy() {
      playTone(523, 659, 0.12, "triangle", 0.13);
      setTimeout(() => playTone(659, 784, 0.14, "triangle", 0.12), 70);
      setTimeout(() => playTone(784, 1046, 0.22, "sine", 0.12), 140);
    },
    equip() { playTone(440, 660, 0.1, "triangle", 0.1); },
    power() {
      playTone(440, 880, 0.18, "triangle", 0.13);
      setTimeout(() => playTone(660, 1180, 0.2, "sine", 0.1), 80);
    },
    shieldBreak() { playTone(520, 120, 0.28, "sawtooth", 0.14); },
    crash() { playTone(160, 42, 0.38, "sawtooth", 0.18); }
  };

  // Procedural Jungle Drum + Bamboo Marimba Sequencer
  const jungleMusic = {
    timer: null,
    step: 0,
    // D minor pentatonic melody (Hz)
    melody: [
      293.66, 0, 349.23, 0, 392.00, 440.00, 0, 392.00,
      349.23, 0, 293.66, 392.00, 0, 523.25, 440.00, 0
    ],
    bass: [
      110, 0, 0, 140, 0, 110, 0, 0,
      110, 0, 140, 0, 110, 0, 165, 0
    ],
    conga: [
      0, 0, 220, 0, 0, 260, 220, 0,
      0, 195, 0, 260, 0, 0, 290, 220
    ],
    playDrum(ac, fStart, fEnd, dur, vol) {
      const now = ac.currentTime;
      const osc = ac.createOscillator();
      const gain = ac.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(fStart, now);
      osc.frequency.exponentialRampToValueAtTime(Math.max(35, fEnd), now + dur);
      gain.gain.setValueAtTime(vol, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
      osc.connect(gain);
      gain.connect(ac.destination);
      osc.start(now);
      osc.stop(now + dur);
    },
    playShaker(ac, vol) {
      const now = ac.currentTime;
      const src = ac.createBufferSource();
      src.buffer = ensureNoiseBuffer(ac);
      const hp = ac.createBiquadFilter();
      hp.type = "highpass";
      hp.frequency.value = 5200;
      const gain = ac.createGain();
      gain.gain.setValueAtTime(vol, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.055);
      src.connect(hp);
      hp.connect(gain);
      gain.connect(ac.destination);
      src.start(now);
    },
    playMarimba(ac, freq, vol) {
      const now = ac.currentTime;
      const osc = ac.createOscillator();
      const gain = ac.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(freq, now);
      gain.gain.setValueAtTime(vol, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
      osc.connect(gain);
      gain.connect(ac.destination);
      osc.start(now);
      osc.stop(now + 0.17);
    },
    tick() {
      if (mode !== "playing" || save.musicMuted) return;
      const ac = getAudioCtx();
      if (!ac || ac.state !== "running") return;

      const s = this.step % 16;
      const b = this.bass[s];
      if (b) this.playDrum(ac, b, 52, 0.18, 0.15);

      const c = this.conga[s];
      if (c) this.playDrum(ac, c, c * 0.62, 0.09, 0.065);

      // Gentle shaker groove on every 8th note, accented on off-beats
      if (s % 2 === 0) this.playShaker(ac, 0.02);
      else this.playShaker(ac, 0.032);

      // Marimba lead starts once running fast or immediately softly
      const m = this.melody[s];
      if (m) {
        const oct = Math.floor(this.step / 16) % 2 === 1 ? 1.5 : 1;
        this.playMarimba(ac, m * oct, 0.055);
      }

      this.step++;
    },
    scheduleNext() {
      if (this.timer) clearTimeout(this.timer);
      if (mode !== "playing" || save.musicMuted) {
        this.timer = null;
        return;
      }
      this.tick();
      const bpm = Math.min(148, 122 + distance * 0.03);
      const sixteenthMs = (60 / bpm / 4) * 1000;
      this.timer = setTimeout(() => this.scheduleNext(), sixteenthMs);
    },
    start() {
      if (save.musicMuted || this.timer) return;
      this.scheduleNext();
    },
    stop() {
      if (this.timer) {
        clearTimeout(this.timer);
        this.timer = null;
      }
    }
  };

  function updateAudioBtns() {
    muteBtn.textContent = save.muted ? "🔇" : "🔊";
    muteBtn.classList.toggle("off", save.muted);
    const mTxt = save.musicMuted ? "🔕" : "🎵";
    musicBtn.textContent = mTxt;
    musicBtn.classList.toggle("off", save.musicMuted);
    menuMusicBtn.textContent = mTxt;
    menuMusicBtn.classList.toggle("off", save.musicMuted);
  }
  updateAudioBtns();

  function toggleMusic() {
    save.musicMuted = !save.musicMuted;
    persistSave();
    updateAudioBtns();
    if (save.musicMuted) jungleMusic.stop();
    else if (mode === "playing") {
      getAudioCtx();
      jungleMusic.start();
    }
  }

  // Viewport sizing
  let W = 360, H = 640, DPR = 1;
  function resize() {
    DPR = Math.min(window.devicePixelRatio || 1, 2);
    W = window.innerWidth;
    H = window.innerHeight;
    canvas.width = Math.round(W * DPR);
    canvas.height = Math.round(H * DPR);
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  }
  window.addEventListener("resize", resize);
  resize();

  // Game constants
  const Z_MAX = 110;
  const Z_PLAYER = 6.5;
  const LANE_SPACING = 1.05;
  const BASE_SPEED = 30;
  const MAX_SPEED = 66;
  const GRAVITY = 52;
  const JUMP_VEL = 18.8;
  const SLIDE_TIME = 0.68;

  // Game state
  let mode = "menu"; // menu | playing | paused | over
  let shopReturnTo = "menu";
  let distance = 0;
  let score = 0;
  let coins = 0;
  let speed = BASE_SPEED;
  let time = 0;
  let spawnTimer = 0.4;
  let trailTimer = 0;
  let shake = 0;
  let flash = 0;
  let coinCombo = 0;
  let comboTimer = 0;

  const player = {
    lane: 0,
    x: 0,
    y: 0,
    vy: 0,
    sliding: false,
    slideT: 0,
    shield: 0,
    magnet: 0,
    stumble: 0,
    tilt: 0
  };

  let obstacles = [];
  let pickups = [];
  let particles = [];
  let dust = [];
  let decos = [];
  let curve = 0;
  let curveTarget = 0;
  let curveTimer = 0;

  for (let i = 0; i < 28; i++) {
    dust.push({
      x: Math.random(),
      y: Math.random() * 0.72,
      r: 1 + Math.random() * 2.2,
      s: 0.015 + Math.random() * 0.03,
      a: 0.2 + Math.random() * 0.55
    });
  }

  function seedDecos() {
    decos = [];
    for (let z = 12; z < Z_MAX; z += 11) {
      decos.push({ z, side: -1, kind: Math.random() < 0.55 ? "pillar" : "palm" });
      decos.push({ z, side: 1, kind: Math.random() < 0.55 ? "pillar" : "palm" });
    }
  }
  seedDecos();

  function project(laneX, y, z) {
    const horizonY = H * 0.30;
    const groundY = H * 0.90;
    const f = 9.5 / Math.max(0.7, z);
    const scale = Math.min(2.6, f);
    const roadHalfW = W * 0.44;
    const curveOffset = curve * (z * z) * 0.0028 * W * 0.25;
    const sx = W * 0.5 + laneX * roadHalfW * f * 0.55 + curveOffset;
    const sy = horizonY + (groundY - horizonY) * Math.min(1.4, f * 0.68) - y * (H * 0.145) * f;
    return { x: sx, y: sy, s: scale, f };
  }

  function syncMenuStats() {
    startBest.textContent = save.best.toLocaleString();
    startCoins.textContent = save.totalCoins.toLocaleString();
    shopCoins.textContent = save.totalCoins.toLocaleString();
    finalTotalCoins.textContent = save.totalCoins.toLocaleString();
    activeSkinLabel.textContent = getSkin(save.activeSkin).name;
  }
  syncMenuStats();

  // Skins Shop renderer
  function renderShop() {
    syncMenuStats();
    skinGrid.innerHTML = "";
    for (const sk of SKINS) {
      const owned = save.ownedSkins.includes(sk.id);
      const equipped = save.activeSkin === sk.id;
      const canAfford = save.totalCoins >= sk.price;

      const card = document.createElement("div");
      card.className = "skin-card" + (equipped ? " equipped" : "");

      const swatch = document.createElement("div");
      swatch.className = "skin-swatch";
      swatch.style.background = sk.bg;
      if (sk.glow) swatch.style.boxShadow = `0 0 12px ${sk.glow}`;
      swatch.innerHTML = `
        <div class="swatch-head">
          <div class="swatch-band" style="background:${sk.bandana}"></div>
        </div>
        <div class="swatch-body" style="background:${sk.jacket}; border-top: 2px solid ${sk.buckle}"></div>
      `;

      const name = document.createElement("div");
      name.className = "skin-name";
      name.textContent = sk.name;

      const btn = document.createElement("button");
      btn.type = "button";
      if (equipped) {
        btn.className = "skin-btn active";
        btn.textContent = "✓ EQUIPPED";
      } else if (owned) {
        btn.className = "skin-btn equip";
        btn.textContent = "EQUIP";
        btn.addEventListener("click", () => {
          save.activeSkin = sk.id;
          persistSave();
          sfx.equip();
          renderShop();
        });
      } else {
        btn.className = "skin-btn buy";
        btn.textContent = `🪙 ${sk.price}`;
        btn.disabled = !canAfford;
        btn.addEventListener("click", () => {
          if (save.totalCoins < sk.price) return;
          save.totalCoins -= sk.price;
          save.ownedSkins.push(sk.id);
          save.activeSkin = sk.id;
          persistSave();
          sfx.buy();
          renderShop();
        });
      }

      card.appendChild(swatch);
      card.appendChild(name);
      card.appendChild(btn);
      skinGrid.appendChild(card);
    }
  }

  function openShop(from) {
    shopReturnTo = from;
    startOverlay.classList.add("hidden");
    overOverlay.classList.add("hidden");
    shopOverlay.classList.remove("hidden");
    renderShop();
  }

  function closeShop() {
    shopOverlay.classList.add("hidden");
    syncMenuStats();
    if (shopReturnTo === "over") overOverlay.classList.remove("hidden");
    else startOverlay.classList.remove("hidden");
  }

  function resetGame() {
    distance = 0;
    score = 0;
    coins = 0;
    speed = BASE_SPEED;
    spawnTimer = 0.75;
    trailTimer = 0;
    shake = 0;
    flash = 0;
    coinCombo = 0;
    comboTimer = 0;
    curve = 0;
    curveTarget = 0;
    curveTimer = 4;

    player.lane = 0;
    player.x = 0;
    player.y = 0;
    player.vy = 0;
    player.sliding = false;
    player.slideT = 0;
    player.shield = 0;
    player.magnet = 0;
    player.stumble = 0;
    player.tilt = 0;

    obstacles = [];
    pickups = [];
    particles = [];
    seedDecos();

    for (let i = 0; i < 5; i++) {
      pickups.push({ lane: 0, x: 0, y: 0.2, z: 32 + i * 5.2, kind: "coin" });
    }
    updateHud();
  }

  function startGame() {
    getAudioCtx();
    resetGame();
    mode = "playing";
    startOverlay.classList.add("hidden");
    shopOverlay.classList.add("hidden");
    pauseOverlay.classList.add("hidden");
    overOverlay.classList.add("hidden");
    hud.classList.remove("hidden");
    touchHint.classList.remove("hidden");
    jungleMusic.start();
  }

  function pauseGame() {
    if (mode !== "playing") return;
    mode = "paused";
    jungleMusic.stop();
    pauseOverlay.classList.remove("hidden");
  }

  function resumeGame() {
    if (mode !== "paused") return;
    mode = "playing";
    pauseOverlay.classList.add("hidden");
    lastTs = performance.now();
    jungleMusic.start();
  }

  function gameOver() {
    mode = "over";
    jungleMusic.stop();
    sfx.crash();
    shake = 18;
    flash = 0.65;
    spawnBurst(W * 0.5 + player.x * W * 0.16, H * 0.78, "#ff6e2b", 26);

    const isNewBest = score > save.best;
    if (isNewBest) save.best = score;
    save.totalCoins += coins;
    persistSave();
    syncMenuStats();

    finalScore.textContent = score.toLocaleString();
    finalCoins.textContent = coins.toLocaleString();
    finalDist.textContent = Math.floor(distance) + "m";
    finalBest.textContent = save.best.toLocaleString();
    newBestBadge.classList.toggle("hidden", !isNewBest);

    hud.classList.add("hidden");
    touchHint.classList.add("hidden");
    setTimeout(() => {
      if (mode === "over") overOverlay.classList.remove("hidden");
    }, 320);
  }

  function moveLane(dir) {
    if (mode !== "playing") return;
    const next = Math.max(-1, Math.min(1, player.lane + dir));
    if (next !== player.lane) {
      player.lane = next;
      player.tilt = dir * 0.28;
      sfx.lane();
    }
  }

  function doJump() {
    if (mode !== "playing") return;
    if (player.y <= 0.02) {
      player.vy = JUMP_VEL;
      player.sliding = false;
      player.slideT = 0;
      sfx.jump();
      const p = project(player.x * LANE_SPACING, 0, Z_PLAYER);
      spawnBurst(p.x, p.y, "#f5be4f", 8);
    }
  }

  function doSlide() {
    if (mode !== "playing") return;
    if (player.y > 0.08) player.vy = -34;
    player.sliding = true;
    player.slideT = SLIDE_TIME;
    sfx.slide();
  }

  function handleAction(act) {
    if (act === "left") moveLane(-1);
    else if (act === "right") moveLane(1);
    else if (act === "jump") doJump();
    else if (act === "slide") doSlide();
  }

  function spawnWave() {
    const zBase = Z_MAX + 6;
    const diff = Math.min(1, distance / 1600);
    const lanes = [-1, 0, 1];
    const roll = Math.random();

    if (roll < 0.26) {
      const kind = Math.random() < 0.5 ? "barrier" : "fire";
      const lane = lanes[Math.floor(Math.random() * 3)];
      obstacles.push({ lane, z: zBase, kind, hit: false });
      for (let i = -1; i <= 1; i++) {
        pickups.push({
          lane,
          x: lane * LANE_SPACING,
          y: 0.95 - Math.abs(i) * 0.35,
          z: zBase + i * 3.8,
          kind: "coin"
        });
      }
      if (diff > 0.3 && Math.random() < 0.5) {
        const other = lanes.filter(l => l !== lane)[Math.floor(Math.random() * 2)];
        obstacles.push({ lane: other, z: zBase, kind: "pillar", hit: false });
      }
    } else if (roll < 0.50) {
      const lane = lanes[Math.floor(Math.random() * 3)];
      obstacles.push({ lane, z: zBase, kind: "arch", hit: false });
      for (let i = -1; i <= 1; i++) {
        pickups.push({ lane, x: lane * LANE_SPACING, y: 0.16, z: zBase + i * 3.6, kind: "coin" });
      }
      if (Math.random() < 0.45 + diff * 0.3) {
        const other = lanes.filter(l => l !== lane)[Math.floor(Math.random() * 2)];
        obstacles.push({ lane: other, z: zBase, kind: "pillar", hit: false });
      }
    } else if (roll < 0.78) {
      const safeLane = lanes[Math.floor(Math.random() * 3)];
      const blocked = lanes.filter(l => l !== safeLane);
      const count = Math.random() < (0.35 + diff * 0.45) ? 2 : 1;
      for (let i = 0; i < count; i++) {
        obstacles.push({ lane: blocked[i], z: zBase, kind: "pillar", hit: false });
      }
      for (let i = 0; i < 4; i++) {
        pickups.push({ lane: safeLane, x: safeLane * LANE_SPACING, y: 0.22, z: zBase - 6 + i * 4.5, kind: "coin" });
      }
    } else {
      const kind = Math.random() < 0.55 ? "barrier" : "arch";
      for (const l of lanes) obstacles.push({ lane: l, z: zBase, kind, hit: false });
      const coinLane = lanes[Math.floor(Math.random() * 3)];
      pickups.push({
        lane: coinLane,
        x: coinLane * LANE_SPACING,
        y: kind === "barrier" ? 1.15 : 0.18,
        z: zBase,
        kind: "coin"
      });
    }

    if (Math.random() < 0.16 && distance > 45) {
      const pLane = lanes[Math.floor(Math.random() * 3)];
      const pKind = Math.random() < 0.52 ? "shield" : "magnet";
      pickups.push({ lane: pLane, x: pLane * LANE_SPACING, y: 0.45, z: zBase + 12, kind: pKind });
    }
  }

  function spawnBurst(x, y, color, count = 10) {
    for (let i = 0; i < count; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = 40 + Math.random() * 140;
      particles.push({
        x, y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 40,
        r: 2.5 + Math.random() * 3.5,
        life: 0.35 + Math.random() * 0.35,
        maxLife: 0.7,
        color
      });
    }
  }

  function updateHud() {
    scoreVal.textContent = score.toLocaleString();
    coinVal.textContent = coins.toLocaleString();
    const badges = [];
    if (player.shield > 0) badges.push(`<div class="pup-badge">🛡 ${Math.ceil(player.shield)}s</div>`);
    if (player.magnet > 0) badges.push(`<div class="pup-badge magnet">🧲 ${Math.ceil(player.magnet)}s</div>`);
    powerupsEl.innerHTML = badges.join("");
  }

  function update(dt) {
    time += dt;
    dust.forEach(d => {
      d.y -= d.s * dt;
      d.x += Math.sin(time + d.y * 8) * 0.008 * dt;
      if (d.y < -0.05) { d.y = 0.72; d.x = Math.random(); }
    });

    for (let i = particles.length - 1; i >= 0; i--) {
      const pt = particles[i];
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.vy += 260 * dt;
      pt.life -= dt;
      if (pt.life <= 0) particles.splice(i, 1);
    }

    if (shake > 0) shake = Math.max(0, shake - dt * 42);
    if (flash > 0) flash = Math.max(0, flash - dt * 2.2);

    if (mode !== "playing") {
      if (mode === "menu") {
        for (const d of decos) {
          d.z -= 12 * dt;
          if (d.z < 2) d.z += Z_MAX;
        }
      }
      return;
    }

    speed = Math.min(MAX_SPEED, BASE_SPEED + distance * 0.022);
    distance += speed * dt * 0.48;
    score = Math.floor(distance * 3.5 + coins * 15);

    curveTimer -= dt;
    if (curveTimer <= 0) {
      curveTarget = (Math.random() * 2 - 1) * 0.9;
      curveTimer = 3.5 + Math.random() * 4;
    }
    curve += (curveTarget - curve) * dt * 0.45;

    player.x += (player.lane - player.x) * Math.min(1, dt * 15);
    player.tilt *= Math.pow(0.05, dt);

    if (player.y > 0 || player.vy > 0) {
      player.vy -= GRAVITY * dt;
      player.y += player.vy * dt;
      if (player.y <= 0) {
        player.y = 0;
        player.vy = 0;
      }
    }

    if (player.sliding) {
      player.slideT -= dt;
      if (player.slideT <= 0) player.sliding = false;
    }

    if (player.shield > 0) player.shield = Math.max(0, player.shield - dt);
    if (player.magnet > 0) player.magnet = Math.max(0, player.magnet - dt);
    if (player.stumble > 0) player.stumble = Math.max(0, player.stumble - dt);
    if (comboTimer > 0) {
      comboTimer -= dt;
      if (comboTimer <= 0) coinCombo = 0;
    }

    // Skin trail particles
    const sk = getSkin(save.activeSkin);
    if (sk.trail) {
      trailTimer -= dt;
      if (trailTimer <= 0) {
        trailTimer = 0.06;
        const p = project(player.x * LANE_SPACING, player.y + 0.25, Z_PLAYER);
        particles.push({
          x: p.x + (Math.random() - 0.5) * 18,
          y: p.y - 6,
          vx: (Math.random() - 0.5) * 28,
          vy: 30 + Math.random() * 40,
          r: 2.2 + Math.random() * 2.5,
          life: 0.28,
          maxLife: 0.28,
          color: sk.trail
        });
      }
    }

    for (const d of decos) {
      d.z -= speed * dt;
      if (d.z < 2) {
        d.z += Z_MAX;
        d.kind = Math.random() < 0.55 ? "pillar" : "palm";
      }
    }

    spawnTimer -= dt;
    if (spawnTimer <= 0) {
      spawnWave();
      const interval = Math.max(0.68, 1.38 - distance * 0.00055);
      spawnTimer = interval * (0.9 + Math.random() * 0.25);
    }

    for (let i = obstacles.length - 1; i >= 0; i--) {
      const o = obstacles[i];
      o.z -= speed * dt;

      if (!o.hit && Math.abs(o.z - Z_PLAYER) < 1.55) {
        const laneDist = Math.abs(player.x - o.lane);
        if (laneDist < 0.52) {
          let hit = false;
          if (o.kind === "pillar") hit = true;
          else if (o.kind === "barrier" || o.kind === "fire") hit = player.y < 0.62;
          else if (o.kind === "arch") hit = !player.sliding && player.y < 1.65;

          if (hit) {
            o.hit = true;
            if (player.shield > 0) {
              player.shield = 0;
              player.stumble = 0.6;
              shake = 12;
              flash = 0.35;
              sfx.shieldBreak();
              const p = project(player.x * LANE_SPACING, 0.5, Z_PLAYER);
              spawnBurst(p.x, p.y, "#38d39f", 18);
              obstacles.splice(i, 1);
              continue;
            } else {
              gameOver();
              return;
            }
          }
        }
      }
      if (o.z < 1.2) obstacles.splice(i, 1);
    }

    for (let i = pickups.length - 1; i >= 0; i--) {
      const c = pickups[i];
      c.z -= speed * dt;

      if (c.kind === "coin" && player.magnet > 0 && c.z < 28 && c.z > 2) {
        c.x += (player.x * LANE_SPACING - c.x) * Math.min(1, dt * 11);
        c.y += (player.y + 0.35 - c.y) * Math.min(1, dt * 11);
      }

      if (Math.abs(c.z - Z_PLAYER) < 2.2) {
        const dx = Math.abs(c.x - player.x * LANE_SPACING);
        const dy = Math.abs(c.y - (player.sliding ? 0.15 : player.y + 0.38));
        if (dx < 0.68 && dy < 0.95) {
          const p = project(c.x, c.y, c.z);
          if (c.kind === "coin") {
            coins++;
            coinCombo++;
            comboTimer = 1.4;
            sfx.coin(coinCombo);
            spawnBurst(p.x, p.y, "#ffd36b", 5);
          } else if (c.kind === "shield") {
            player.shield = 8;
            sfx.power();
            spawnBurst(p.x, p.y, "#38d39f", 14);
          } else if (c.kind === "magnet") {
            player.magnet = 8;
            sfx.power();
            spawnBurst(p.x, p.y, "#ff6e2b", 14);
          }
          pickups.splice(i, 1);
          continue;
        }
      }
      if (c.z < 1.2) pickups.splice(i, 1);
    }

    updateHud();
  }

  function drawSkyAndRuins() {
    const horizonY = H * 0.30;
    const sky = ctx.createLinearGradient(0, 0, 0, horizonY + 40);
    sky.addColorStop(0, "#3a1b16");
    sky.addColorStop(0.45, "#a94324");
    sky.addColorStop(0.82, "#f09436");
    sky.addColorStop(1, "#ffd27a");
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, W, horizonY + 60);

    const sunX = W * 0.5 + curve * 28;
    const sunY = horizonY - H * 0.03;
    const sunGrad = ctx.createRadialGradient(sunX, sunY, 8, sunX, sunY, W * 0.28);
    sunGrad.addColorStop(0, "rgba(255, 248, 200, 0.95)");
    sunGrad.addColorStop(0.28, "rgba(255, 200, 92, 0.65)");
    sunGrad.addColorStop(1, "rgba(255, 130, 50, 0)");
    ctx.fillStyle = sunGrad;
    ctx.beginPath();
    ctx.arc(sunX, sunY, W * 0.28, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#5c2718";
    ctx.beginPath();
    ctx.moveTo(0, horizonY + 12);
    const peaks = [0.08, 0.18, 0.29, 0.42, 0.55, 0.68, 0.80, 0.92, 1.0];
    const heights = [0.06, 0.10, 0.04, 0.09, 0.05, 0.11, 0.06, 0.09, 0.05];
    peaks.forEach((px, i) => ctx.lineTo(px * W, horizonY - heights[i] * H));
    ctx.lineTo(W, horizonY + 18);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = "#461c12";
    const px = W * 0.5 + curve * 20;
    for (let t = 0; t < 4; t++) {
      const tw = 96 - t * 20;
      ctx.fillRect(px - tw / 2, horizonY - t * 12 - 12, tw, 13);
    }

    const jungle = ctx.createLinearGradient(0, horizonY, 0, H);
    jungle.addColorStop(0, "#24341e");
    jungle.addColorStop(0.35, "#192616");
    jungle.addColorStop(1, "#0d140c");
    ctx.fillStyle = jungle;
    ctx.fillRect(0, horizonY, W, H - horizonY);

    for (const d of dust) {
      ctx.fillStyle = `rgba(255, 224, 140, ${d.a})`;
      ctx.beginPath();
      ctx.arc(d.x * W, d.y * H, d.r, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawRoad() {
    const segs = 28;
    const scroll = (distance * 2.4) % 4;
    for (let i = segs; i >= 0; i--) {
      const z1 = 2 + (i / segs) * (Z_MAX - 2);
      const z2 = 2 + ((i + 1) / segs) * (Z_MAX - 2);
      const pL1 = project(-1.75, 0, z1);
      const pR1 = project(1.75, 0, z1);
      const pL2 = project(-1.75, 0, z2);
      const pR2 = project(1.75, 0, z2);

      const stripe = Math.floor((z1 + scroll) / 4) % 2 === 0;
      ctx.fillStyle = stripe ? "#5d3b22" : "#4b2e19";
      ctx.beginPath();
      ctx.moveTo(pL1.x - 16 * pL1.s, pL1.y);
      ctx.lineTo(pR1.x + 16 * pR1.s, pR1.y);
      ctx.lineTo(pR2.x + 16 * pR2.s, pR2.y);
      ctx.lineTo(pL2.x - 16 * pL2.s, pL2.y);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = stripe ? "#a37c4d" : "#8e693e";
      ctx.beginPath();
      ctx.moveTo(pL1.x, pL1.y);
      ctx.lineTo(pR1.x, pR1.y);
      ctx.lineTo(pR2.x, pR2.y);
      ctx.lineTo(pL2.x, pL2.y);
      ctx.closePath();
      ctx.fill();

      const fog = Math.max(0, (z1 - 45) / (Z_MAX - 45)) * 0.55;
      if (fog > 0) {
        ctx.fillStyle = `rgba(240, 152, 62, ${fog})`;
        ctx.fill();
      }

      ctx.strokeStyle = `rgba(54, 32, 14, ${0.42 - fog * 0.5})`;
      ctx.lineWidth = Math.max(1, 2 * pL1.s);
      for (const div of [-0.55, 0.55]) {
        const d1 = project(div, 0, z1);
        const d2 = project(div, 0, z2);
        ctx.beginPath();
        ctx.moveTo(d1.x, d1.y);
        ctx.lineTo(d2.x, d2.y);
        ctx.stroke();
      }
    }
  }

  function drawDeco(d) {
    const p = project(d.side * 2.25, 0, d.z);
    if (p.y > H + 80) return;
    const s = p.s;
    if (d.kind === "pillar") {
      const w = 32 * s, h = 115 * s;
      ctx.fillStyle = "#5c391f";
      ctx.fillRect(p.x - w / 2, p.y - h, w, h);
      ctx.fillStyle = "#7a502d";
      ctx.fillRect(p.x - w / 2 - 4 * s, p.y - h, w + 8 * s, 12 * s);
      const flick = Math.sin(time * 14 + d.z) * 3 * s;
      const fx = p.x, fy = p.y - h * 0.72;
      const g = ctx.createRadialGradient(fx, fy, 1, fx, fy, 18 * s);
      g.addColorStop(0, "rgba(255, 240, 150, 0.95)");
      g.addColorStop(0.5, "rgba(255, 118, 30, 0.55)");
      g.addColorStop(1, "rgba(255, 80, 10, 0)");
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(fx, fy - flick * 0.4, 18 * s, 0, Math.PI * 2);
      ctx.fill();
    } else {
      const trunkW = 11 * s, trunkH = 128 * s;
      ctx.fillStyle = "#3b2814";
      ctx.beginPath();
      ctx.moveTo(p.x - trunkW * 0.6, p.y);
      ctx.lineTo(p.x + trunkW * 0.6, p.y);
      ctx.lineTo(p.x + trunkW * 0.25 - d.side * 12 * s, p.y - trunkH);
      ctx.lineTo(p.x - trunkW * 0.25 - d.side * 12 * s, p.y - trunkH);
      ctx.closePath();
      ctx.fill();
      const topX = p.x - d.side * 12 * s, topY = p.y - trunkH;
      ctx.strokeStyle = "#1d4425";
      ctx.lineWidth = Math.max(2, 9 * s);
      ctx.lineCap = "round";
      for (const a of [-2.4, -1.7, -1.1, -0.4, 0.2]) {
        ctx.beginPath();
        ctx.moveTo(topX, topY);
        ctx.quadraticCurveTo(
          topX + Math.cos(a) * 32 * s,
          topY + Math.sin(a) * 24 * s,
          topX + Math.cos(a) * 58 * s,
          topY + Math.sin(a) * 10 * s + 18 * s
        );
        ctx.stroke();
      }
    }
  }

  function drawObstacle(o) {
    const p = project(o.lane * LANE_SPACING, 0, o.z);
    const s = p.s;
    if (o.kind === "pillar") {
      const w = 66 * s, h = 108 * s;
      ctx.fillStyle = "rgba(0,0,0,0.34)";
      ctx.beginPath();
      ctx.ellipse(p.x, p.y + 3 * s, w * 0.56, 8 * s, 0, 0, Math.PI * 2);
      ctx.fill();
      const grad = ctx.createLinearGradient(p.x - w / 2, p.y - h, p.x + w / 2, p.y);
      grad.addColorStop(0, "#7c5838");
      grad.addColorStop(0.5, "#593b23");
      grad.addColorStop(1, "#3b2514");
      ctx.fillStyle = grad;
      ctx.fillRect(p.x - w / 2, p.y - h, w, h);
      ctx.fillStyle = "#9c7249";
      ctx.fillRect(p.x - w * 0.56, p.y - h - 8 * s, w * 1.12, 12 * s);
      ctx.fillStyle = "#ff7c33";
      ctx.fillRect(p.x - w * 0.28, p.y - h * 0.65, w * 0.18, 8 * s);
      ctx.fillRect(p.x + w * 0.10, p.y - h * 0.65, w * 0.18, 8 * s);
      ctx.strokeStyle = "#d99e4b";
      ctx.lineWidth = Math.max(1, 2.5 * s);
      ctx.strokeRect(p.x - w * 0.42, p.y - h * 0.85, w * 0.84, h * 0.72);
    } else if (o.kind === "barrier") {
      const w = 82 * s, h = 34 * s;
      ctx.fillStyle = "rgba(0,0,0,0.34)";
      ctx.beginPath();
      ctx.ellipse(p.x, p.y + 3 * s, w * 0.52, 7 * s, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#5c3419";
      ctx.beginPath();
      ctx.roundRect(p.x - w / 2, p.y - h, w, h, 8 * s);
      ctx.fill();
      ctx.fillStyle = "#ffd36b";
      ctx.fillRect(p.x - w * 0.44, p.y - h * 0.72, w * 0.88, 6 * s);
      ctx.fillStyle = "#2d1609";
      for (let k = -2; k <= 2; k++) ctx.fillRect(p.x + k * 14 * s - 2 * s, p.y - h, 4 * s, h);
    } else if (o.kind === "fire") {
      const w = 78 * s, h = 24 * s;
      ctx.fillStyle = "#241108";
      ctx.beginPath();
      ctx.ellipse(p.x, p.y - 2 * s, w * 0.52, 12 * s, 0, 0, Math.PI * 2);
      ctx.fill();
      for (let k = -2; k <= 2; k++) {
        const flick = Math.sin(time * 18 + k * 1.7 + o.z) * 8 * s;
        const fx = p.x + k * 14 * s, fy = p.y - 4 * s;
        ctx.fillStyle = k % 2 === 0 ? "#ff6e2b" : "#ffcb47";
        ctx.beginPath();
        ctx.moveTo(fx - 10 * s, fy);
        ctx.quadraticCurveTo(fx, fy - h * 2.1 - flick, fx + 10 * s, fy);
        ctx.closePath();
        ctx.fill();
      }
    } else if (o.kind === "arch") {
      const w = 88 * s, topY = p.y - 108 * s, barY = p.y - 54 * s, legW = 12 * s;
      ctx.fillStyle = "#4d321c";
      ctx.fillRect(p.x - w / 2, topY, legW, 108 * s);
      ctx.fillRect(p.x + w / 2 - legW, topY, legW, 108 * s);
      ctx.fillStyle = "#6e4627";
      ctx.fillRect(p.x - w / 2 - 4 * s, topY, w + 8 * s, barY - topY);
      ctx.fillStyle = "#ff4d3b";
      for (let k = -3; k <= 3; k++) {
        const sx = p.x + k * 11 * s;
        ctx.beginPath();
        ctx.moveTo(sx - 5 * s, barY);
        ctx.lineTo(sx, barY + 12 * s);
        ctx.lineTo(sx + 5 * s, barY);
        ctx.closePath();
        ctx.fill();
      }
      ctx.fillStyle = "rgba(255, 224, 140, 0.9)";
      ctx.font = `900 ${Math.max(9, Math.round(14 * s))}px system-ui`;
      ctx.textAlign = "center";
      ctx.fillText("▼", p.x, topY + (barY - topY) * 0.62);
    }
  }

  function drawPickup(c) {
    const bob = Math.sin(time * 5 + c.z * 0.4) * 0.08;
    const p = project(c.x, c.y + bob, c.z);
    const s = p.s;
    if (c.kind === "coin") {
      const spinW = Math.max(0.28, Math.abs(Math.cos(time * 4.5 + c.z * 0.35)));
      const r = 13 * s;
      ctx.save();
      ctx.translate(p.x, p.y - 10 * s);
      ctx.scale(spinW, 1);
      ctx.fillStyle = "#f5be4f";
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "#fff4b3";
      ctx.lineWidth = Math.max(1, 2.5 * s);
      ctx.stroke();
      ctx.fillStyle = "#b87411";
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.48, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    } else if (c.kind === "shield") {
      const r = 18 * s;
      const g = ctx.createRadialGradient(p.x, p.y - 12 * s, 2, p.x, p.y - 12 * s, r * 1.4);
      g.addColorStop(0, "#b8ffe5");
      g.addColorStop(0.6, "#38d39f");
      g.addColorStop(1, "rgba(56, 211, 159, 0)");
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(p.x, p.y - 12 * s, r * 1.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.font = `${Math.max(12, Math.round(22 * s))}px system-ui`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("🛡", p.x, p.y - 12 * s);
    } else if (c.kind === "magnet") {
      const r = 18 * s;
      const g = ctx.createRadialGradient(p.x, p.y - 12 * s, 2, p.x, p.y - 12 * s, r * 1.4);
      g.addColorStop(0, "#ffd9c2");
      g.addColorStop(0.6, "#ff6e2b");
      g.addColorStop(1, "rgba(255, 110, 43, 0)");
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(p.x, p.y - 12 * s, r * 1.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.font = `${Math.max(12, Math.round(22 * s))}px system-ui`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("🧲", p.x, p.y - 12 * s);
    }
  }

  function drawRunner() {
    const sk = getSkin(save.activeSkin);
    const groundP = project(player.x * LANE_SPACING, 0, Z_PLAYER);
    const p = project(player.x * LANE_SPACING, player.y, Z_PLAYER);
    const s = p.s * 0.92;
    const runPhase = time * (mode === "playing" ? speed * 0.42 : 7);
    const stride = player.y > 0.05 ? 0.5 : Math.sin(runPhase);
    const bob = player.y > 0.05 ? 0 : Math.abs(Math.sin(runPhase)) * 5 * s;

    const shadowScale = Math.max(0.42, 1 - player.y * 0.25);
    ctx.fillStyle = "rgba(0, 0, 0, 0.42)";
    ctx.beginPath();
    ctx.ellipse(groundP.x, groundP.y + 4 * s, 24 * s * shadowScale, 8 * s * shadowScale, 0, 0, Math.PI * 2);
    ctx.fill();

    // Skin ambient glow
    if (sk.glow) {
      const sg = ctx.createRadialGradient(p.x, p.y - 34 * s, 6 * s, p.x, p.y - 34 * s, 44 * s);
      sg.addColorStop(0, sk.glow);
      sg.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = sg;
      ctx.beginPath();
      ctx.arc(p.x, p.y - (player.sliding ? 18 : 34) * s, 44 * s, 0, Math.PI * 2);
      ctx.fill();
    }

    if (player.shield > 0) {
      const aura = ctx.createRadialGradient(p.x, p.y - 34 * s, 8 * s, p.x, p.y - 34 * s, 46 * s);
      aura.addColorStop(0, "rgba(56, 211, 159, 0.08)");
      aura.addColorStop(0.75, "rgba(56, 211, 159, 0.35)");
      aura.addColorStop(1, "rgba(56, 211, 159, 0.6)");
      ctx.fillStyle = aura;
      ctx.beginPath();
      ctx.arc(p.x, p.y - (player.sliding ? 18 : 34) * s, 42 * s, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.save();
    ctx.translate(p.x, p.y - bob);
    ctx.rotate(player.tilt + (player.stumble > 0 ? Math.sin(time * 40) * 0.14 : 0));

    if (player.sliding) {
      ctx.fillStyle = sk.pants;
      ctx.fillRect(-20 * s, -16 * s, 40 * s, 14 * s);
      ctx.fillStyle = sk.jacket;
      ctx.beginPath();
      ctx.roundRect(-14 * s, -28 * s, 28 * s, 16 * s, 6 * s);
      ctx.fill();
      ctx.fillStyle = "#f2c19b";
      ctx.beginPath();
      ctx.arc(0, -34 * s, 10 * s, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = sk.bandana;
      ctx.fillRect(-11 * s, -39 * s, 22 * s, 5 * s);
    } else {
      ctx.lineCap = "round";
      ctx.strokeStyle = sk.pants;
      ctx.lineWidth = 10 * s;
      ctx.beginPath();
      ctx.moveTo(-7 * s, -22 * s);
      ctx.lineTo(-9 * s, -4 * s + stride * 10 * s);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(7 * s, -22 * s);
      ctx.lineTo(9 * s, -4 * s - stride * 10 * s);
      ctx.stroke();

      ctx.strokeStyle = "#e8b38e";
      ctx.lineWidth = 7 * s;
      ctx.beginPath();
      ctx.moveTo(-14 * s, -46 * s);
      ctx.lineTo(-19 * s, -28 * s - stride * 9 * s);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(14 * s, -46 * s);
      ctx.lineTo(19 * s, -28 * s + stride * 9 * s);
      ctx.stroke();

      ctx.fillStyle = sk.jacket;
      ctx.beginPath();
      ctx.roundRect(-14 * s, -52 * s, 28 * s, 32 * s, 8 * s);
      ctx.fill();

      ctx.fillStyle = sk.pack;
      ctx.beginPath();
      ctx.roundRect(-11 * s, -49 * s, 22 * s, 22 * s, 6 * s);
      ctx.fill();
      ctx.fillStyle = sk.buckle;
      ctx.fillRect(-2 * s, -42 * s, 4 * s, 7 * s);

      ctx.fillStyle = "#f2c19b";
      ctx.beginPath();
      ctx.arc(0, -64 * s, 11 * s, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = sk.hair;
      ctx.beginPath();
      ctx.arc(0, -66 * s, 11.2 * s, Math.PI, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = sk.bandana;
      ctx.fillRect(-11 * s, -66 * s, 22 * s, 4.5 * s);
      const wave = Math.sin(time * 16) * 5 * s;
      ctx.beginPath();
      ctx.moveTo(4 * s, -64 * s);
      ctx.lineTo(18 * s, -58 * s + wave);
      ctx.lineTo(14 * s, -51 * s + wave);
      ctx.lineTo(2 * s, -60 * s);
      ctx.closePath();
      ctx.fill();
    }

    ctx.restore();
  }

  function drawParticles() {
    for (const pt of particles) {
      ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
      ctx.fillStyle = pt.color;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, pt.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  function render() {
    ctx.save();
    if (shake > 0) ctx.translate((Math.random() - 0.5) * shake, (Math.random() - 0.5) * shake);

    drawSkyAndRuins();
    drawRoad();

    const items = [];
    for (const d of decos) items.push({ z: d.z, type: "deco", ref: d });
    for (const o of obstacles) items.push({ z: o.z, type: "obs", ref: o });
    for (const c of pickups) items.push({ z: c.z, type: "pick", ref: c });
    items.sort((a, b) => b.z - a.z);

    let playerDrawn = false;
    for (const it of items) {
      if (!playerDrawn && it.z < Z_PLAYER) {
        drawRunner();
        playerDrawn = true;
      }
      if (it.type === "deco") drawDeco(it.ref);
      else if (it.type === "obs") drawObstacle(it.ref);
      else drawPickup(it.ref);
    }
    if (!playerDrawn) drawRunner();

    drawParticles();
    if (flash > 0) {
      ctx.fillStyle = `rgba(255, 110, 43, ${flash * 0.45})`;
      ctx.fillRect(0, 0, W, H);
    }
    ctx.restore();
  }

  let lastTs = performance.now();
  function loop(ts) {
    const dt = Math.min(0.05, Math.max(0, (ts - lastTs) / 1000));
    lastTs = ts;
    update(dt);
    render();
    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);

  // Controls
  window.addEventListener("keydown", e => {
    if (["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", " "].includes(e.key)) e.preventDefault();
    if (e.key === "ArrowLeft" || e.key === "a" || e.key === "A") handleAction("left");
    else if (e.key === "ArrowRight" || e.key === "d" || e.key === "D") handleAction("right");
    else if (e.key === "ArrowUp" || e.key === "w" || e.key === "W" || e.key === " ") handleAction("jump");
    else if (e.key === "ArrowDown" || e.key === "s" || e.key === "S") handleAction("slide");
    else if (e.key === "p" || e.key === "P") {
      if (mode === "playing") pauseGame();
      else if (mode === "paused") resumeGame();
    } else if (e.key === "Enter" || e.key === "r" || e.key === "R") {
      if ((mode === "menu" || mode === "over") && shopOverlay.classList.contains("hidden")) startGame();
    } else if (e.key === "m" || e.key === "M") {
      save.muted = !save.muted;
      persistSave();
      updateAudioBtns();
    } else if (e.key === "n" || e.key === "N") {
      toggleMusic();
    }
  });

  let tx = 0, ty = 0, swiped = false;
  canvas.addEventListener("touchstart", e => {
    const t = e.touches[0];
    tx = t.clientX;
    ty = t.clientY;
    swiped = false;
  }, { passive: true });

  canvas.addEventListener("touchmove", e => {
    if (swiped || mode !== "playing") return;
    const t = e.touches[0];
    const dx = t.clientX - tx;
    const dy = t.clientY - ty;
    if (Math.hypot(dx, dy) >= 26) {
      swiped = true;
      if (Math.abs(dx) > Math.abs(dy)) handleAction(dx > 0 ? "right" : "left");
      else handleAction(dy > 0 ? "slide" : "jump");
    }
  }, { passive: true });

  document.querySelectorAll(".ctrl-btn").forEach(btn => {
    const trigger = e => {
      e.preventDefault();
      handleAction(btn.dataset.act);
    };
    btn.addEventListener("touchstart", trigger, { passive: false });
    btn.addEventListener("mousedown", trigger);
  });

  // UI listeners
  document.getElementById("playBtn").addEventListener("click", startGame);
  document.getElementById("retryBtn").addEventListener("click", startGame);
  document.getElementById("resumeBtn").addEventListener("click", resumeGame);
  document.getElementById("restartFromPauseBtn").addEventListener("click", startGame);
  document.getElementById("openShopBtn").addEventListener("click", () => openShop("menu"));
  document.getElementById("overShopBtn").addEventListener("click", () => openShop("over"));
  document.getElementById("closeShopBtn").addEventListener("click", closeShop);
  pauseBtn.addEventListener("click", () => {
    if (mode === "playing") pauseGame();
    else if (mode === "paused") resumeGame();
  });
  muteBtn.addEventListener("click", () => {
    save.muted = !save.muted;
    persistSave();
    updateAudioBtns();
  });
  musicBtn.addEventListener("click", toggleMusic);
  menuMusicBtn.addEventListener("click", toggleMusic);

  document.addEventListener("visibilitychange", () => {
    if (document.hidden && mode === "playing") pauseGame();
  });
})();
