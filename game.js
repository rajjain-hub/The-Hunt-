// game.js — THE HUNT (~5 km Central Indore Tactical Deduction Engine)
(() => {
  'use strict';

  // --- DOM REFERENCES ---
  const canvas = document.getElementById('gameCanvas');
  const ctx = canvas.getContext('2d');
  const alertVignette = document.getElementById('alertVignette');
  const deathBanner = document.getElementById('deathBanner');
  const deathBannerText = document.getElementById('deathBannerText');

  const hud = document.getElementById('hud');
  const modeBadge = document.getElementById('modeBadge');
  const zoneBadge = document.getElementById('zoneBadge');
  const timerDisplay = document.getElementById('timerDisplay');
  const aliveDisplay = document.getElementById('aliveDisplay');

  const startScreen = document.getElementById('startScreen');
  const hostScreen = document.getElementById('hostScreen');
  const roleScreen = document.getElementById('roleScreen');
  const endScreen = document.getElementById('endScreen');
  const profileScreen = document.getElementById('profileScreen');
  const tasksScreen = document.getElementById('tasksScreen');
  const settingsScreen = document.getElementById('settingsScreen');

  const touchControls = document.getElementById('touchControls');
  const joystickZone = document.getElementById('joystickZone');
  const joystickThumb = document.getElementById('joystickThumb');
  const strikeBtn = document.getElementById('strikeBtn');
  const skillBtn = document.getElementById('skillBtn');

  // --- WORLD CONFIG (2000 x 2000 virtual units ≈ 5 km Central Indore) ---
  const WORLD_SIZE = 2000;
  const PLAYER_RADIUS = 16;
  const STRIKE_RANGE = 78;
  const MANIPULATE_RANGE = 150;
  const PLAYER_SPEED = 235;
  const BOT_SPEED = 145;

  // Real-compass aligned Central Indore compounds
  const ZONES = [
    { id: 'junction', name: 'INDORE JUNCTION', x: 180, y: 180, w: 460, h: 360, twist: 'normal' },
    { id: 'regal', name: 'REGAL SQUARE', x: 760, y: 180, w: 480, h: 360, twist: 'normal' },
    { id: 'palasia', name: 'PALASIA', x: 1360, y: 180, w: 460, h: 360, twist: 'normal' },
    { id: 'sarafa', name: 'SARAFA BAZAAR', x: 180, y: 740, w: 460, h: 520, twist: 'dim' },
    { id: 'rajwada', name: 'RAJWADA', x: 760, y: 740, w: 480, h: 520, twist: 'hub' },
    { id: 'chhappan', name: 'CHHAPPAN DUKAN', x: 1360, y: 740, w: 460, h: 520, twist: 'echo' },
    { id: 'lalbagh', name: 'LAL BAGH PALACE', x: 180, y: 1460, w: 460, h: 360, twist: 'normal' },
    { id: 'bhawarkua', name: 'BHAWARKUA', x: 760, y: 1460, w: 480, h: 360, twist: 'normal' },
    { id: 'iips', name: 'IIPS, DAVV', x: 1360, y: 1460, w: 460, h: 360, twist: 'campus' }
  ];

  // Geometric cover blocks inside compounds
  const OBSTACLES = [
    { x: 920, y: 920, w: 160, h: 160 }, // Rajwada central fort block
    { x: 320, y: 290, w: 180, h: 60 },
    { x: 920, y: 310, w: 160, h: 60 },
    { x: 1500, y: 280, w: 140, h: 120 },
    { x: 280, y: 860, w: 120, h: 200 },
    { x: 1490, y: 860, w: 120, h: 220 },
    { x: 320, y: 1570, w: 160, h: 110 },
    { x: 910, y: 1580, w: 180, h: 70 },
    { x: 1510, y: 1560, w: 150, h: 130 }
  ];

  // Major connecting roads
  const ROADS = [
    { label: 'MG ROAD', x1: 120, y1: 640, x2: 1880, y2: 640 },
    { label: 'JAWAHAR MARG', x1: 120, y1: 1360, x2: 1880, y2: 1360 },
    { label: 'AB ROAD', x1: 700, y1: 120, x2: 700, y2: 1880 },
    { label: 'BRTS CORRIDOR', x1: 1300, y1: 120, x2: 1300, y2: 1880 }
  ];

  // --- GAME STATE ---
  let state = 'MENU'; // MENU | ROLE_REVEAL | PLAYING | ENDED
  let mode = 'SOLO'; // SOLO | FRIENDS
  let currentLevel = 1;
  let matchConfig = { realPlayers: 4, aiBots: 0, timeLimit: 90, turnDuration: 5, skills: true };

  let players = [];
  let activePlayerIndex = 0;
  let echoes = [];
  let deathMarkers = [];
  let timeRemaining = 90;
  let safeZoneRadius = 1150;
  let safeZoneTarget = 260;
  let maxTimeLimit = 90;
  let deathBannerTimer = 0;
  let lastFrameTime = 0;
  let rafId = null;

  // Input state
  const keys = {};
  const joystick = { active: false, id: null, dx: 0, dy: 0, originX: 0, originY: 0 };

  // Local settings fallback (synced with HuntStorage if a profile is active)
  let settings = { sound: false, vibrate: true, contrast: false, forceTouch: false };

  // --- AUDIO (Optional subtle Web Audio synth) ---
  let audioCtx = null;
  function playTone(freq, duration = 0.08, type = 'sine', gainVal = 0.05) {
    if (!settings.sound) return;
    try {
      if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = type;
      osc.frequency.value = freq;
      gain.gain.value = gainVal;
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start();
      osc.stop(audioCtx.currentTime + duration);
    } catch { /* silent fallback */ }
  }

  function vibrate(ms = 35) {
    if (settings.vibrate && navigator.vibrate) navigator.vibrate(ms);
  }

  // --- CANVAS & RESPONSIVE SCALING ---
  function resizeCanvas() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = window.innerWidth * dpr;
    canvas.height = window.innerHeight * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    updateTouchVisibility();
  }
  window.addEventListener('resize', resizeCanvas);

  function updateTouchVisibility() {
    const isTouch = 'ontouchstart' in window || navigator.maxTouchPoints > 0 || window.innerWidth <= 820;
    const show = state === 'PLAYING' && (settings.forceTouch || isTouch);
    touchControls.classList.toggle('hidden', !show);
  }

  // --- HELPERS ---
  function clamp(v, min, max) {
    return Math.max(min, Math.min(max, v));
  }

  function dist(a, b) {
    return Math.hypot(a.x - b.x, a.y - b.y);
  }

  function getZoneAt(x, y) {
    return ZONES.find(z => x >= z.x && x <= z.x + z.w && y >= z.y && y <= z.y + z.h) || { name: 'CENTRAL INDORE', twist: 'normal' };
  }

  function collidesObstacle(x, y, r) {
    return OBSTACLES.some(o => x + r > o.x && x - r < o.x + o.w && y + r > o.y && y - r < o.y + o.h);
  }

  function moveWithCollisions(entity, dx, dy) {
    const nx = clamp(entity.x + dx, 80, WORLD_SIZE - 80);
    if (!collidesObstacle(nx, entity.y, PLAYER_RADIUS)) entity.x = nx;
    const ny = clamp(entity.y + dy, 80, WORLD_SIZE - 80);
    if (!collidesObstacle(entity.x, ny, PLAYER_RADIUS)) entity.y = ny;
  }

  function triggerAlert(text) {
    deathBannerText.textContent = text;
    deathBanner.classList.remove('hidden');
    deathBannerTimer = 3.2;
    alertVignette.classList.add('flash');
    setTimeout(() => alertVignette.classList.remove('flash'), 380);
    vibrate(60);
    playTone(180, 0.16, 'triangle', 0.08);
  }

  function formatTime(sec) {
    if (sec <= 0) return '00:00';
    const s = Math.ceil(sec);
    const m = Math.floor(s / 60);
    const r = s % 60;
    return `${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`;
  }

  // --- PLAYER CREATION ---
  function spawnPointForIndex(i, total) {
    const angle = (i / Math.max(total, 1)) * Math.PI * 2;
    return {
      x: WORLD_SIZE / 2 + Math.cos(angle) * 420,
      y: WORLD_SIZE / 2 + Math.sin(angle) * 420
    };
  }

  function makePlayer(id, label, isBot, isTraitor, i, total) {
    const pos = spawnPointForIndex(i, total);
    return {
      id,
      label,
      isBot,
      isTraitor,
      alive: true,
      x: pos.x,
      y: pos.y,
      pulsePhase: Math.random() * Math.PI * 2,
      nervousTimer: 0,      // Triggered after striking or by Manipulate
      fakeSurvivorTimer: 0, // Traitor 5s last-chance skill
      manipulateLeft: 1,
      fakeSurvivorLeft: 1,
      strikeCooldown: 0,
      echoTimer: 0,
      aiTarget: { x: pos.x, y: pos.y },
      aiWait: 0
    };
  }

  // --- START SOLO OR FRIENDS MATCH ---
  function startSoloLevel(lvl) {
    mode = 'SOLO';
    currentLevel = lvl;
    const botCount = Math.min(3 + lvl, 6);
    const total = botCount + 1;
    maxTimeLimit = Math.max(60, 105 - lvl * 15);
    timeRemaining = maxTimeLimit;
    safeZoneRadius = 1150;
    echoes = [];
    deathMarkers = [];
    players = [];

    // Real player is index 0
    players.push(makePlayer('p1', 'YOU', false, false, 0, total));
    const traitorIdx = 1 + Math.floor(Math.random() * botCount);
    for (let i = 1; i <= botCount; i++) {
      players.push(makePlayer(`b${i}`, `BOT ${i}`, true, i === traitorIdx, i, total));
    }

    activePlayerIndex = 0;
    modeBadge.textContent = `LVL ${lvl}`;
    skillBtn.textContent = 'M';
    enterPlayingState();
  }

  let revealQueueIndex = 0;
  function startFriendsMatch() {
    mode = 'FRIENDS';
    const realCount = parseInt(document.getElementById('realPlayersSelect').value, 10);
    const botCount = parseInt(document.getElementById('aiBotsSelect').value, 10);
    const timeVal = parseInt(document.getElementById('matchTimeSelect').value, 10);
    const turnVal = parseInt(document.getElementById('turnTimeSelect').value, 10);
    const skillsOn = document.getElementById('skillsToggle').checked;

    matchConfig = { realPlayers: realCount, aiBots: botCount, timeLimit: timeVal, turnDuration: turnVal, skills: skillsOn };
    maxTimeLimit = timeVal;
    timeRemaining = timeVal > 0 ? timeVal : 9999;
    safeZoneRadius = 1150;
    echoes = [];
    deathMarkers = [];
    players = [];

    const total = realCount + botCount;
    const traitorIdx = Math.floor(Math.random() * realCount);

    for (let i = 0; i < realCount; i++) {
      players.push(makePlayer(`p${i + 1}`, `P${i + 1}`, false, i === traitorIdx, i, total));
    }
    for (let b = 0; b < botCount; b++) {
      players.push(makePlayer(`b${b + 1}`, `BOT ${b + 1}`, true, false, realCount + b, total));
    }

    activePlayerIndex = 0;
    modeBadge.textContent = 'FRIENDS';
    hostScreen.classList.add('hidden');
    showRoleReveal(0);
  }

  function showRoleReveal(index) {
    state = 'ROLE_REVEAL';
    revealQueueIndex = index;
    const p = players[index];
    document.getElementById('handoffLabel').textContent = 'PASS DEVICE';
    document.getElementById('handoffPlayer').textContent = p.label;
    document.getElementById('handoffPrompt').textContent = 'Keep the screen private before revealing your role.';
    document.getElementById('roleCard').classList.add('hidden');
    document.getElementById('revealRoleBtn').classList.remove('hidden');
    document.getElementById('nextRoleBtn').classList.add('hidden');
    roleScreen.classList.remove('hidden');
  }

  function enterPlayingState() {
    state = 'PLAYING';
    startScreen.classList.add('hidden');
    hostScreen.classList.add('hidden');
    roleScreen.classList.add('hidden');
    endScreen.classList.add('hidden');
    hud.classList.remove('hidden');
    updateTouchVisibility();
    updateSkillButtonLabel();

    if (!rafId) {
      lastFrameTime = performance.now();
      rafId = requestAnimationFrame(loop);
    }
  }

  function updateSkillButtonLabel() {
    const active = players[activePlayerIndex];
    if (!active) return;
    skillBtn.textContent = active.isTraitor ? 'F' : 'M';
  }

  // --- COMBAT, SKILLS & TRAITOR SHIFT ---
  function recordDeath(victim) {
    victim.alive = false;
    const z = getZoneAt(victim.x, victim.y);
    deathMarkers.push({ x: victim.x, y: victim.y, zoneName: z.name, alpha: 1 });
    triggerAlert(`ELIMINATION: ${z.name}`);
  }

  function checkMatchOutcome() {
    const aliveHumans = players.filter(p => p.alive && !p.isBot);

    if (mode === 'SOLO') {
      const player = players[0];
      const traitor = players.find(p => p.isTraitor);
      if (!player.alive) {
        return endMatch('ELIMINATED', 'You Were Taken Out', 'Wrong strike or caught by the Traitor.', 'RETRY LEVEL', () => startSoloLevel(currentLevel));
      }
      if (!traitor || !traitor.alive) {
        if (window.HuntStorage) HuntStorage.recordLevelWin(currentLevel);
        refreshHubUI();
        return endMatch('VICTORY', `LEVEL ${currentLevel} CLEAR`, 'You exposed and eliminated the Traitor.', 'NEXT LEVEL', () => startSoloLevel(currentLevel + 1));
      }
      return;
    }

    // FRIENDS MODE: 0 real players => TIE; 1 real player => WINNER
    if (aliveHumans.length === 0) {
      if (window.HuntStorage) HuntStorage.completeTask('friends_match');
      return endMatch('RESULT', 'MATCH TIED', 'No real players remain standing.', 'PLAY AGAIN', () => hostScreen.classList.remove('hidden'));
    }
    if (aliveHumans.length === 1) {
      if (window.HuntStorage) HuntStorage.completeTask('friends_match');
      return endMatch('CHAMPION', `${aliveHumans[0].label} WINS`, 'Last surviving real player in Indore.', 'PLAY AGAIN', () => hostScreen.classList.remove('hidden'));
    }

    // Ensure at least one alive human is the Traitor (random shift if eliminated)
    const hasAliveTraitor = aliveHumans.some(p => p.isTraitor);
    if (!hasAliveTraitor) {
      players.forEach(p => { p.isTraitor = false; });
      const next = aliveHumans[Math.floor(Math.random() * aliveHumans.length)];
      next.isTraitor = true;
      next.nervousTimer = 2.0;
      triggerAlert('ROLE SHIFTED');
    }
  }

  function performStrike() {
    if (state !== 'PLAYING') return;
    const attacker = players[activePlayerIndex];
    if (!attacker || !attacker.alive || attacker.strikeCooldown > 0) return;

    // Find closest alive target in range
    let target = null;
    let minD = STRIKE_RANGE;
    for (const p of players) {
      if (p.id === attacker.id || !p.alive) continue;
      const d = dist(attacker, p);
      if (d < minD) { minD = d; target = p; }
    }
    if (!target) {
      playTone(120, 0.06, 'sine', 0.03);
      return;
    }

    attacker.strikeCooldown = 0.8;
    attacker.nervousTimer = 4.5;
    playTone(260, 0.12, 'sawtooth', 0.06);

    const targetCountsAsSurvivor = !target.isTraitor || target.fakeSurvivorTimer > 0;

    if (!attacker.isTraitor && targetCountsAsSurvivor) {
      // Wrong strike eliminates the attacker!
      recordDeath(attacker);
    } else {
      recordDeath(target);
      if (window.HuntStorage && !attacker.isBot && target.isTraitor) {
        const z = getZoneAt(target.x, target.y);
        if (deathMarkers.some(m => m.zoneName === z.name)) HuntStorage.completeTask('death_zone');
      }
    }

    checkMatchOutcome();
  }

  function performSkill() {
    if (state !== 'PLAYING' || (mode === 'FRIENDS' && !matchConfig.skills)) return;
    const actor = players[activePlayerIndex];
    if (!actor || !actor.alive) return;

    if (actor.isTraitor) {
      // Traitor 5s Fake Survivor last-chance skill
      if (actor.fakeSurvivorLeft <= 0) return;
      actor.fakeSurvivorLeft -= 1;
      actor.fakeSurvivorTimer = 5.0;
      actor.nervousTimer = 0;
      playTone(520, 0.12, 'sine', 0.05);
      vibrate(30);
    } else {
      // Survivor Manipulate skill: make nearest target's heartbeat flicker for 4s
      if (actor.manipulateLeft <= 0) return;
      let target = null;
      let minD = MANIPULATE_RANGE;
      for (const p of players) {
        if (p.id === actor.id || !p.alive) continue;
        const d = dist(actor, p);
        if (d < minD) { minD = d; target = p; }
      }
      if (!target) return;
      actor.manipulateLeft -= 1;
      target.nervousTimer = 4.0;
      playTone(420, 0.1, 'triangle', 0.05);
      vibrate(30);
    }
  }

  function endMatch(eyebrow, title, message, primaryLabel, onPrimary) {
    state = 'ENDED';
    hud.classList.add('hidden');
    touchControls.classList.add('hidden');
    document.getElementById('endEyebrow').textContent = eyebrow;
    document.getElementById('endTitle').textContent = title;
    document.getElementById('endMessage').textContent = message;
    const btn = document.getElementById('endPrimaryBtn');
    btn.textContent = primaryLabel;
    btn.onclick = () => {
      endScreen.classList.add('hidden');
      onPrimary();
    };
    endScreen.classList.remove('hidden');
  }

  // --- INPUT LISTENERS (Desktop + Mobile) ---
  window.addEventListener('keydown', (e) => {
    const k = e.key.toLowerCase();
    keys[k] = true;
    if (state !== 'PLAYING') return;
    if (e.code === 'Space') { e.preventDefault(); performStrike(); }
    if (k === 'm' || k === 'f') performSkill();
  });

  window.addEventListener('keyup', (e) => {
    keys[e.key.toLowerCase()] = false;
  });

  joystickZone.addEventListener('touchstart', (e) => {
    const t = e.changedTouches[0];
    const rect = joystickZone.getBoundingClientRect();
    joystick.active = true;
    joystick.id = t.identifier;
    joystick.originX = rect.left + rect.width / 2;
    joystick.originY = rect.top + rect.height / 2;
    updateJoystick(t.clientX, t.clientY);
  }, { passive: false });

  joystickZone.addEventListener('touchmove', (e) => {
    if (!joystick.active) return;
    for (const t of e.changedTouches) {
      if (t.identifier === joystick.id) {
        e.preventDefault();
        updateJoystick(t.clientX, t.clientY);
      }
    }
  }, { passive: false });

  function resetJoystick() {
    joystick.active = false;
    joystick.dx = 0;
    joystick.dy = 0;
    joystickThumb.style.transform = 'translate(-50%, -50%)';
  }
  joystickZone.addEventListener('touchend', resetJoystick);
  joystickZone.addEventListener('touchcancel', resetJoystick);

  function updateJoystick(cx, cy) {
    const maxR = 40;
    let dx = cx - joystick.originX;
    let dy = cy - joystick.originY;
    const len = Math.hypot(dx, dy);
    if (len > maxR) {
      dx = (dx / len) * maxR;
      dy = (dy / len) * maxR;
    }
    joystick.dx = dx / maxR;
    joystick.dy = dy / maxR;
    joystickThumb.style.transform = `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px))`;
  }

  strikeBtn.addEventListener('click', performStrike);
  skillBtn.addEventListener('click', performSkill);

  // --- UPDATE LOOP ---
  function update(dt) {
    if (state !== 'PLAYING') return;

    // Timer & shrinking safe zone
    if (maxTimeLimit > 0) {
      timeRemaining = Math.max(0, timeRemaining - dt);
      const progress = 1 - timeRemaining / maxTimeLimit;
      safeZoneRadius = 1150 - (1150 - safeZoneTarget) * progress;
      timerDisplay.textContent = formatTime(timeRemaining);
      timerDisplay.classList.toggle('low', timeRemaining <= 15);

      if (timeRemaining <= 0) {
        return endMatch('TIME UP', 'THE TRAITOR ESCAPED', 'Time ran out across Indore.', 'RETRY', () => {
          if (mode === 'SOLO') startSoloLevel(currentLevel);
          else hostScreen.classList.remove('hidden');
        });
      }
    } else {
      timerDisplay.textContent = '∞';
    }

    if (deathBannerTimer > 0) {
      deathBannerTimer -= dt;
      if (deathBannerTimer <= 0) deathBanner.classList.add('hidden');
    }

    // Active player movement
    const active = players[activePlayerIndex];
    if (active && active.alive) {
      let mx = joystick.dx;
      let my = joystick.dy;
      if (keys['w'] || keys['arrowup']) my -= 1;
      if (keys['s'] || keys['arrowdown']) my += 1;
      if (keys['a'] || keys['arrowleft']) mx -= 1;
      if (keys['d'] || keys['arrowright']) mx += 1;
      const mlen = Math.hypot(mx, my);
      if (mlen > 0) {
        moveWithCollisions(active, (mx / Math.max(mlen, 1)) * PLAYER_SPEED * dt, (my / Math.max(mlen, 1)) * PLAYER_SPEED * dt);
      }
      const z = getZoneAt(active.x, active.y);
      zoneBadge.textContent = z.name;
    }

    // Update all players (AI bots + timers + echoes)
    for (const p of players) {
      if (!p.alive) continue;
      p.strikeCooldown = Math.max(0, p.strikeCooldown - dt);
      p.nervousTimer = Math.max(0, p.nervousTimer - dt);
      p.fakeSurvivorTimer = Math.max(0, p.fakeSurvivorTimer - dt);
      p.pulsePhase += dt * (p.nervousTimer > 0 && p.fakeSurvivorTimer <= 0 ? 5.2 : 1.7);

      // Motion echo trail (2x longer in Chhappan Dukan!)
      p.echoTimer -= dt;
      if (p.echoTimer <= 0) {
        const z = getZoneAt(p.x, p.y);
        echoes.push({ x: p.x, y: p.y, life: z.twist === 'echo' ? 2.4 : 1.1, maxLife: z.twist === 'echo' ? 2.4 : 1.1 });
        p.echoTimer = 0.28;
      }

      if (p.isBot) {
        p.aiWait -= dt;
        const dToTarget = Math.hypot(p.aiTarget.x - p.x, p.aiTarget.y - p.y);
        if (dToTarget < 24 || p.aiWait <= 0) {
          const angle = Math.random() * Math.PI * 2;
          const r = Math.random() * Math.min(safeZoneRadius - 60, 680);
          p.aiTarget = {
            x: WORLD_SIZE / 2 + Math.cos(angle) * r,
            y: WORLD_SIZE / 2 + Math.sin(angle) * r
          };
          p.aiWait = 2.5 + Math.random() * 2.5;
        }
        const ax = (p.aiTarget.x - p.x) / Math.max(dToTarget, 1);
        const ay = (p.aiTarget.y - p.y) / Math.max(dToTarget, 1);
        moveWithCollisions(p, ax * BOT_SPEED * dt, ay * BOT_SPEED * dt);

        // AI Traitor stalks & strikes nearby Survivors
        if (p.isTraitor && p.strikeCooldown <= 0) {
          const target = players.find(o => o.alive && o.id !== p.id && dist(p, o) < STRIKE_RANGE * 0.85);
          if (target) {
            p.strikeCooldown = 5.5;
            p.nervousTimer = 4.5;
            recordDeath(target);
            checkMatchOutcome();
          }
        }
      }
    }

    // Fade echoes
    echoes = echoes.filter(e => { e.life -= dt; return e.life > 0; });

    // Update alive count & Strike ready highlight
    const aliveCount = players.filter(p => p.alive).length;
    aliveDisplay.textContent = `${aliveCount} ALIVE`;

    if (active && active.alive) {
      const canStrike = players.some(p => p.alive && p.id !== active.id && dist(active, p) < STRIKE_RANGE);
      strikeBtn.classList.toggle('ready', canStrike);
    }
  }

  // --- RENDERING ---
  function draw() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    ctx.fillStyle = '#0a192f';
    ctx.fillRect(0, 0, w, h);

    const active = players[activePlayerIndex] || { x: WORLD_SIZE / 2, y: WORLD_SIZE / 2 };
    const camX = active.x - w / 2;
    const camY = active.y - h / 2;

    ctx.save();
    ctx.translate(-camX, -camY);

    // 1. Connecting Indore Roads
    ctx.strokeStyle = 'rgba(204, 214, 246, 0.14)';
    ctx.lineWidth = 24;
    for (const r of ROADS) {
      ctx.beginPath();
      ctx.moveTo(r.x1, r.y1);
      ctx.lineTo(r.x2, r.y2);
      ctx.stroke();

      ctx.fillStyle = 'rgba(136, 146, 176, 0.45)';
      ctx.font = '600 12px sans-serif';
      ctx.fillText(r.label, (r.x1 + r.x2) / 2 - 36, (r.y1 + r.y2) / 2 + 4);
    }

    // 2. Named Compounds (Free Fire style)
    for (const z of ZONES) {
      const hasDeath = deathMarkers.some(m => m.zoneName === z.name);
      ctx.fillStyle = z.twist === 'dim' ? 'rgba(6, 14, 28, 0.72)' : 'rgba(17, 34, 64, 0.55)';
      ctx.strokeStyle = hasDeath ? 'rgba(224, 108, 117, 0.7)' : 'rgba(204, 214, 246, 0.24)';
      ctx.lineWidth = hasDeath ? 2.5 : 1.5;

      ctx.beginPath();
      ctx.roundRect(z.x, z.y, z.w, z.h, 18);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = hasDeath ? 'rgba(224, 108, 117, 0.85)' : 'rgba(136, 146, 176, 0.65)';
      ctx.font = '700 14px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(z.name, z.x + z.w / 2, z.y + 30);
    }
    ctx.textAlign = 'left';

    // 3. Cover Blocks
    ctx.fillStyle = '#0d2240';
    ctx.strokeStyle = 'rgba(204, 214, 246, 0.28)';
    ctx.lineWidth = 1.5;
    for (const o of OBSTACLES) {
      ctx.fillRect(o.x, o.y, o.w, o.h);
      ctx.strokeRect(o.x, o.y, o.w, o.h);
    }

    // 4. Shrinking Safe Zone Circle
    ctx.strokeStyle = 'rgba(204, 214, 246, 0.45)';
    ctx.lineWidth = 3;
    ctx.setLineDash([12, 8]);
    ctx.beginPath();
    ctx.arc(WORLD_SIZE / 2, WORLD_SIZE / 2, safeZoneRadius, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);

    // 5. Echo Trails
    for (const e of echoes) {
      const alpha = (e.life / e.maxLife) * 0.32;
      ctx.fillStyle = `rgba(204, 214, 246, ${alpha})`;
      ctx.beginPath();
      ctx.arc(e.x, e.y, 6, 0, Math.PI * 2);
      ctx.fill();
    }

    // 6. Death Area Markers
    for (const m of deathMarkers) {
      ctx.strokeStyle = '#e06c75';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(m.x - 10, m.y - 10);
      ctx.lineTo(m.x + 10, m.y + 10);
      ctx.moveTo(m.x + 10, m.y - 10);
      ctx.lineTo(m.x - 10, m.y + 10);
      ctx.stroke();
    }

    // 7. Players & Visual Heartbeat Sonar Rings
    for (const p of players) {
      if (!p.alive) continue;
      const isActive = p.id === active.id;
      const isNervous = p.nervousTimer > 0 && p.fakeSurvivorTimer <= 0;
      const ringProgress = (p.pulsePhase % (Math.PI * 2)) / (Math.PI * 2);
      const ringR = PLAYER_RADIUS + ringProgress * (isNervous ? 64 : 46);
      const ringAlpha = (1 - ringProgress) * (settings.contrast ? 0.9 : 0.6);

      ctx.strokeStyle = isNervous
        ? `rgba(224, 108, 117, ${ringAlpha})`
        : `rgba(204, 214, 246, ${ringAlpha})`;
      ctx.lineWidth = isNervous ? 2.5 : 1.5;
      ctx.beginPath();
      ctx.arc(p.x, p.y, ringR, 0, Math.PI * 2);
      ctx.stroke();

      // Fake Survivor 5s shield arc
      if (p.fakeSurvivorTimer > 0 && isActive) {
        ctx.strokeStyle = '#64ffda';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(p.x, p.y, PLAYER_RADIUS + 8, -Math.PI / 2, -Math.PI / 2 + (p.fakeSurvivorTimer / 5) * Math.PI * 2);
        ctx.stroke();
      }

      // Player body
      ctx.fillStyle = isActive ? '#e6f1ff' : '#8892b0';
      ctx.beginPath();
      ctx.arc(p.x, p.y, PLAYER_RADIUS, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#ccd6f6';
      ctx.font = '700 10px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(p.label, p.x, p.y - PLAYER_RADIUS - 6);
    }
    ctx.textAlign = 'left';
    ctx.restore();

    // 8. Circular Free Fire-Style Minimap (Top-Right under HUD)
    if (state === 'PLAYING') drawMinimap(w);
  }

  function drawMinimap(screenW) {
    const r = Math.min(54, screenW * 0.14);
    const cx = screenW - r - 16;
    const cy = r + 68;
    const scale = (r * 2) / WORLD_SIZE;

    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.clip();

    ctx.fillStyle = 'rgba(10, 25, 47, 0.9)';
    ctx.fillRect(cx - r, cy - r, r * 2, r * 2);

    // Compounds
    for (const z of ZONES) {
      const hasDeath = deathMarkers.some(m => m.zoneName === z.name);
      ctx.fillStyle = hasDeath ? 'rgba(224, 108, 117, 0.5)' : 'rgba(204, 214, 246, 0.16)';
      ctx.fillRect(cx - r + z.x * scale, cy - r + z.y * scale, z.w * scale, z.h * scale);
    }

    // Safe zone ring
    ctx.strokeStyle = 'rgba(204, 214, 246, 0.5)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(cx, cy, safeZoneRadius * scale, 0, Math.PI * 2);
    ctx.stroke();

    // Active player dot
    const active = players[activePlayerIndex];
    if (active && active.alive) {
      ctx.fillStyle = '#e6f1ff';
      ctx.beginPath();
      ctx.arc(cx - r + active.x * scale, cy - r + active.y * scale, 3, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();

    ctx.strokeStyle = 'rgba(204, 214, 246, 0.45)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.stroke();
  }

  function loop(now) {
    const dt = Math.min((now - lastFrameTime) / 1000, 0.05);
    lastFrameTime = now;
    update(dt);
    draw();
    rafId = requestAnimationFrame(loop);
  }

  // --- HUB UI, PROFILES, TASKS & SETTINGS WIRING ---
  function refreshHubUI() {
    const p = window.HuntStorage ? HuntStorage.getSafeProfile() : null;
    document.getElementById('profileName').textContent = p ? p.name : 'Guest';
    document.getElementById('avatarDot').textContent = p ? p.name[0].toUpperCase() : 'G';
    const lvl = p ? p.unlockedLevel : 1;
    document.getElementById('continueBadge').textContent = `LVL ${lvl}`;
    if (p && p.settings) settings = { ...settings, ...p.settings };
    document.getElementById('optSound').checked = settings.sound;
    document.getElementById('optVibrate').checked = settings.vibrate;
    document.getElementById('optContrast').checked = settings.contrast;
    document.getElementById('optForceTouch').checked = settings.forceTouch;
  }

  document.getElementById('soloModeBtn').addEventListener('click', () => {
    const p = window.HuntStorage ? HuntStorage.getSafeProfile() : null;
    startSoloLevel(p ? p.unlockedLevel : 1);
  });

  document.getElementById('friendsModeBtn').addEventListener('click', () => {
    startScreen.classList.add('hidden');
    hostScreen.classList.remove('hidden');
  });

  document.getElementById('backFromHostBtn').addEventListener('click', () => {
    hostScreen.classList.add('hidden');
    startScreen.classList.remove('hidden');
  });

  document.getElementById('createMatchBtn').addEventListener('click', startFriendsMatch);

  document.getElementById('revealRoleBtn').addEventListener('click', () => {
    const p = players[revealQueueIndex];
    document.getElementById('roleTitle').textContent = p.isTraitor ? 'TRAITOR' : 'SURVIVOR';
    document.getElementById('roleDesc').textContent = p.isTraitor
      ? 'Blend in. Use F for 5s Fake Survivor last chance.'
      : 'Watch for the nervous heartbeat ring. Use M to Manipulate.';
    document.getElementById('roleCard').classList.remove('hidden');
    document.getElementById('revealRoleBtn').classList.add('hidden');
    document.getElementById('nextRoleBtn').textContent =
      revealQueueIndex + 1 < matchConfig.realPlayers ? 'NEXT PLAYER' : 'START MATCH';
    document.getElementById('nextRoleBtn').classList.remove('hidden');
  });

  document.getElementById('nextRoleBtn').addEventListener('click', () => {
    if (revealQueueIndex + 1 < matchConfig.realPlayers) {
      showRoleReveal(revealQueueIndex + 1);
    } else {
      enterPlayingState();
    }
  });

  document.getElementById('muteBtn').addEventListener('click', (e) => {
    settings.sound = !settings.sound;
    e.target.textContent = settings.sound ? '🔊' : '🔇';
    if (window.HuntStorage) HuntStorage.updateSettings({ sound: settings.sound });
  });

  document.getElementById('pauseBtn').addEventListener('click', () => {
    state = 'MENU';
    hud.classList.add('hidden');
    touchControls.classList.add('hidden');
    startScreen.classList.remove('hidden');
  });

  document.getElementById('endMenuBtn').addEventListener('click', () => {
    endScreen.classList.add('hidden');
    startScreen.classList.remove('hidden');
    refreshHubUI();
  });

  // Profile modal
  document.getElementById('profileBtn').addEventListener('click', () => {
    profileScreen.classList.remove('hidden');
    const listEl = document.getElementById('savedProfilesList');
    listEl.innerHTML = '';
    if (!window.HuntStorage) return;
    HuntStorage.listProfiles().forEach(prof => {
      const btn = document.createElement('button');
      btn.className = 'task-item';
      btn.textContent = `${prof.name} ${prof.hasPin ? '🔒' : ''}`;
      btn.onclick = async () => {
        const pin = prof.hasPin ? prompt(`Enter 4-digit PIN for ${prof.name}:`) || '' : '';
        const res = await HuntStorage.unlockProfile(prof.id, pin);
        if (!res.ok) return alert(res.error);
        profileScreen.classList.add('hidden');
        refreshHubUI();
      };
      listEl.appendChild(btn);
    });
  });

  document.getElementById('createProfileBtn').addEventListener('click', async () => {
    const errEl = document.getElementById('profileError');
    errEl.classList.add('hidden');
    const name = document.getElementById('newProfileName').value;
    const pin = document.getElementById('newProfilePin').value;
    const res = await HuntStorage.createProfile(name, pin);
    if (!res.ok) {
      errEl.textContent = res.error;
      errEl.classList.remove('hidden');
      return;
    }
    document.getElementById('newProfileName').value = '';
    document.getElementById('newProfilePin').value = '';
    profileScreen.classList.add('hidden');
    refreshHubUI();
  });

  document.getElementById('closeProfileBtn').addEventListener('click', () => {
    profileScreen.classList.add('hidden');
  });

  // Daily Tasks modal
  document.getElementById('tasksBtn').addEventListener('click', () => {
    const listEl = document.getElementById('tasksList');
    listEl.innerHTML = '';
    const p = window.HuntStorage ? HuntStorage.getSafeProfile() : null;
    const tasks = p ? p.dailyTasks : [
      { label: 'Eliminate 1 Traitor in Solo Mode', xp: 50, done: false },
      { label: 'Spot a killer in a Marked Death Zone', xp: 30, done: false },
      { label: 'Complete a Play with Friends match', xp: 40, done: false }
    ];
    tasks.forEach(t => {
      const row = document.createElement('div');
      row.className = `task-item ${t.done ? 'done' : ''}`;
      row.innerHTML = `<span>${t.done ? '✓ ' : ''}${t.label}</span><span class="task-reward">+${t.xp} XP</span>`;
      listEl.appendChild(row);
    });
    tasksScreen.classList.remove('hidden');
  });
  document.getElementById('closeTasksBtn').addEventListener('click', () => tasksScreen.classList.add('hidden'));

  // Settings modal
  document.getElementById('settingsBtn').addEventListener('click', () => settingsScreen.classList.remove('hidden'));
  document.getElementById('closeSettingsBtn').addEventListener('click', () => {
    settings = {
      sound: document.getElementById('optSound').checked,
      vibrate: document.getElementById('optVibrate').checked,
      contrast: document.getElementById('optContrast').checked,
      forceTouch: document.getElementById('optForceTouch').checked
    };
    if (window.HuntStorage) HuntStorage.updateSettings(settings);
    updateTouchVisibility();
    settingsScreen.classList.add('hidden');
  });
  document.getElementById('resetDataBtn').addEventListener('click', () => {
    if (window.HuntStorage && HuntStorage.getSafeProfile()) {
      HuntStorage.deleteActiveProfile();
      refreshHubUI();
    }
    settingsScreen.classList.add('hidden');
  });

  // Boot
  resizeCanvas();
  refreshHubUI();
})();
  // --- SPLASH SCREEN & LANDSCAPE LOCK ---
  async function lockLandscape() {
    try {
      if (document.documentElement.requestFullscreen && !document.fullscreenElement) {
        await document.documentElement.requestFullscreen();
      }
      if (screen.orientation && screen.orientation.lock) {
        await screen.orientation.lock('landscape');
      }
    } catch {
      // Gracefully ignored on browsers that block orientation lock (e.g. iOS Safari)
    }
  }

  const splashScreen = document.getElementById('splashScreen');
  if (splashScreen) {
    const dismissSplash = () => {
      if (splashScreen.classList.contains('fade-out')) return;
      splashScreen.classList.add('fade-out');
      setTimeout(() => splashScreen.remove(), 600);
    };

    const splashTimer = setTimeout(dismissSplash, 2400);

    splashScreen.addEventListener('click', () => {
      clearTimeout(splashTimer);
      lockLandscape();
      dismissSplash();
    });
  }

  document.getElementById('soloModeBtn')?.addEventListener('click', lockLandscape);
  document.getElementById('createMatchBtn')?.addEventListener('click', lockLandscape);

