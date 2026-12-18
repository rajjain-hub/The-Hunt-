// game.js — THE HUNT (~5 km Central Indore Tactical Shooter & Deduction Engine)
(() => {
  'use strict';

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
  const armoryScreen = document.getElementById('armoryScreen');
  const tasksScreen = document.getElementById('tasksScreen');
  const settingsScreen = document.getElementById('settingsScreen');

  const touchControls = document.getElementById('touchControls');
  const joystickZone = document.getElementById('joystickZone');
  const joystickThumb = document.getElementById('joystickThumb');
  const strikeBtn = document.getElementById('strikeBtn');
  const skillBtn = document.getElementById('skillBtn');

  const WORLD_SIZE = 2000;
  const PLAYER_RADIUS = 18;
  const BULLET_DAMAGE = 34;
  const MANIPULATE_RANGE = 220;
  const PLAYER_SPEED = 245;
  const BOT_SPEED = 148;

  const WEAPONS = [
    { id: 'pistol', name: 'P9 TACTICAL', damage: 26, fireRate: 0.24, speed: 740, range: 380, barrel: 18, pellets: 1, spread: 0.03 },
    { id: 'rifle', name: 'MK-14 RIFLE', damage: 34, fireRate: 0.28, speed: 820, range: 480, barrel: 26, pellets: 1, spread: 0.02 },
    { id: 'smg', name: 'VEX SMG', damage: 20, fireRate: 0.14, speed: 760, range: 390, barrel: 20, pellets: 1, spread: 0.07 },
    { id: 'shotgun', name: 'BREACHER SG', damage: 22, fireRate: 0.62, speed: 680, range: 260, barrel: 22, pellets: 4, spread: 0.22 }
  ];

  const ARMOR_COLORS = ['#2d4a7a', '#1f4e4b', '#4a2f4d', '#5c2d34', '#3b4252', '#4c4632'];
  const VISOR_COLORS = ['#64ffda', '#ffd166', '#e06c75', '#a8dadc', '#f4a261', '#e6f1ff'];

  let loadout = { weaponId: 'rifle', armorColor: '#2d4a7a', visorColor: '#64ffda' };

  function getWeapon(id) {
    return WEAPONS.find(w => w.id === id) || WEAPONS[1];
  }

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

  const OBSTACLES = [
    { x: 920, y: 920, w: 160, h: 160 },
    { x: 320, y: 290, w: 180, h: 60 },
    { x: 920, y: 310, w: 160, h: 60 },
    { x: 1500, y: 280, w: 140, h: 120 },
    { x: 280, y: 860, w: 120, h: 200 },
    { x: 1490, y: 860, w: 120, h: 220 },
    { x: 320, y: 1570, w: 160, h: 110 },
    { x: 910, y: 1580, w: 180, h: 70 },
    { x: 1510, y: 1560, w: 150, h: 130 }
  ];

  const ROADS = [
    { label: 'MG ROAD', x1: 120, y1: 640, x2: 1880, y2: 640 },
    { label: 'JAWAHAR MARG', x1: 120, y1: 1360, x2: 1880, y2: 1360 },
    { label: 'AB ROAD', x1: 700, y1: 120, x2: 700, y2: 1880 },
    { label: 'BRTS CORRIDOR', x1: 1300, y1: 120, x2: 1300, y2: 1880 }
  ];

  let state = 'MENU';
  let mode = 'SOLO';
  let currentLevel = 1;
  let matchConfig = { realPlayers: 4, aiBots: 0, timeLimit: 90, turnDuration: 5, skills: true };

  let players = [];
  let activePlayerIndex = 0;
  let bullets = [];
  let particles = [];
  let echoes = [];
  let deathMarkers = [];
  let timeRemaining = 90;
  let matchElapsed = 0;
  let safeZoneRadius = 1150;
  let safeZoneTarget = 260;
  let maxTimeLimit = 90;
  let deathBannerTimer = 0;
  let screenShake = 0;
  let lastFrameTime = 0;
  let rafId = null;

  const keys = {};
  const joystick = { active: false, id: null, dx: 0, dy: 0, originX: 0, originY: 0 };
  let settings = { sound: false, vibrate: true, contrast: false, forceTouch: false };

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
    } catch {}
  }

  function playGunshot() {
    playTone(190, 0.06, 'sawtooth', 0.09);
    setTimeout(() => playTone(95, 0.07, 'square', 0.06), 20);
  }

  function vibrate(ms = 35) {
    if (settings.vibrate && navigator.vibrate) navigator.vibrate(ms);
  }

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

  function spawnParticles(x, y, color, count = 8, speed = 160) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = 40 + Math.random() * speed;
      particles.push({
        x, y,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp,
        life: 0.25 + Math.random() * 0.22,
        maxLife: 0.47,
        color,
        r: 2 + Math.random() * 3
      });
    }
  }

  function spawnPointForIndex(i, total) {
    const angle = (i / Math.max(total, 1)) * Math.PI * 2;
    return {
      x: WORLD_SIZE / 2 + Math.cos(angle) * 640,
      y: WORLD_SIZE / 2 + Math.sin(angle) * 640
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
      hp: 100,
      maxHp: 100,
      x: pos.x,
      y: pos.y,
      angle: Math.random() * Math.PI * 2,
      visorColor: isBot ? '#8892b0' : VISOR_COLORS[i % VISOR_COLORS.length],
      muzzleTimer: 0,
      hitFlash: 0,
      pulsePhase: Math.random() * Math.PI * 2,
      nervousTimer: 0,
      fakeSurvivorTimer: 0,
      manipulateLeft: 1,
      fakeSurvivorLeft: 1,
      fireCooldown: 0,
      echoTimer: 0,
      aiTarget: { x: pos.x, y: pos.y },
      aiWait: 0
    };
  }

  function startSoloLevel(lvl) {
    mode = 'SOLO';
    currentLevel = lvl;
    const botCount = Math.min(3 + lvl, 6);
    const total = botCount + 1;
    maxTimeLimit = Math.max(60, 105 - lvl * 15);
    timeRemaining = maxTimeLimit;
    matchElapsed = 0;
    safeZoneRadius = 1150;
    bullets = [];
    particles = [];
    echoes = [];
    deathMarkers = [];
    players = [];

    players.push(makePlayer('p1', 'YOU', false, false, 0, total));
    const traitorIdx = 1 + Math.floor(Math.random() * botCount);
    for (let i = 1; i <= botCount; i++) {
      players.push(makePlayer(`b${i}`, `BOT ${i}`, true, i === traitorIdx, i, total));
    }

    activePlayerIndex = 0;
    modeBadge.textContent = `LVL ${lvl}`;
    strikeBtn.textContent = 'FIRE';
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
    matchElapsed = 0;
    safeZoneRadius = 1150;
    bullets = [];
    particles = [];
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
    strikeBtn.textContent = 'FIRE';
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

  function recordDeath(victim) {
    if (!victim.alive) return;
    victim.alive = false;
    victim.hp = 0;
    spawnParticles(victim.x, victim.y, '#e06c75', 22, 230);
    const z = getZoneAt(victim.x, victim.y);
    deathMarkers.push({ x: victim.x, y: victim.y, zoneName: z.name, alpha: 1 });
    screenShake = Math.max(screenShake, 12);
    triggerAlert(`ELIMINATED: ${z.name}`);
  }

  function checkMatchOutcome() {
    const aliveHumans = players.filter(p => p.alive && !p.isBot);

    if (mode === 'SOLO') {
      const player = players[0];
      const traitor = players.find(p => p.isTraitor);
      if (!player.alive) {
        return endMatch('ELIMINATED', 'YOU WERE TAKEN OUT', 'Caught in the crossfire across Indore.', 'RETRY LEVEL', () => startSoloLevel(currentLevel));
      }
      if (!traitor || !traitor.alive) {
        if (window.HuntStorage) HuntStorage.recordLevelWin(currentLevel);
        refreshHubUI();
        return endMatch('VICTORY', `LEVEL ${currentLevel} CLEAR`, 'You hunted down and eliminated the Traitor.', 'NEXT LEVEL', () => startSoloLevel(currentLevel + 1));
      }
      return;
    }

    if (aliveHumans.length === 0) {
      if (window.HuntStorage) HuntStorage.completeTask('friends_match');
      return endMatch('RESULT', 'MATCH TIED', 'No real players remain standing.', 'PLAY AGAIN', () => hostScreen.classList.remove('hidden'));
    }
    if (aliveHumans.length === 1) {
      if (window.HuntStorage) HuntStorage.completeTask('friends_match');
      return endMatch('CHAMPION', `${aliveHumans[0].label} WINS`, 'Last surviving real player in Indore.', 'PLAY AGAIN', () => hostScreen.classList.remove('hidden'));
    }

    const hasAliveTraitor = aliveHumans.some(p => p.isTraitor);
    if (!hasAliveTraitor) {
      players.forEach(p => { p.isTraitor = false; });
      const next = aliveHumans[Math.floor(Math.random() * aliveHumans.length)];
      next.isTraitor = true;
      next.nervousTimer = 2.5;
      triggerAlert('ROLE SHIFTED');
    }
  }

  function fireGun(shooter) {
    if (!shooter || !shooter.alive || shooter.fireCooldown > 0) return;
    const w = shooter.isBot ? WEAPONS[1] : getWeapon(loadout.weaponId);

    shooter.fireCooldown = shooter.isBot ? 0.95 : w.fireRate;
    shooter.muzzleTimer = 0.08;
    // Only the actual Traitor gets a nervous red ring when firing
    if (shooter.isTraitor) shooter.nervousTimer = Math.max(shooter.nervousTimer, 3.2);

    const muzzleX = shooter.x + Math.cos(shooter.angle) * (PLAYER_RADIUS + w.barrel - 4);
    const muzzleY = shooter.y + Math.sin(shooter.angle) * (PLAYER_RADIUS + w.barrel - 4);

    for (let i = 0; i < w.pellets; i++) {
      const a = shooter.angle + (Math.random() - 0.5) * w.spread;
      bullets.push({
        ownerId: shooter.id,
        damage: w.damage,
        x: muzzleX,
        y: muzzleY,
        vx: Math.cos(a) * w.speed,
        vy: Math.sin(a) * w.speed,
        life: w.range / w.speed
      });
    }

    spawnParticles(muzzleX, muzzleY, '#ffd166', 4, 110);
    if (!shooter.isBot) {
      screenShake = Math.max(screenShake, w.id === 'shotgun' ? 8 : 4.5);
      vibrate(25);
    }
    playGunshot();
  }

  function performStrike() {
    if (state !== 'PLAYING') return;
    fireGun(players[activePlayerIndex]);
  }

  function performSkill() {
    if (state !== 'PLAYING' || (mode === 'FRIENDS' && !matchConfig.skills)) return;
    const actor = players[activePlayerIndex];
    if (!actor || !actor.alive) return;

    if (actor.isTraitor) {
      if (actor.fakeSurvivorLeft <= 0) return;
      actor.fakeSurvivorLeft -= 1;
      actor.fakeSurvivorTimer = 5.0;
      actor.nervousTimer = 0;
      playTone(520, 0.12, 'sine', 0.05);
      vibrate(30);
    } else {
      if (actor.manipulateLeft <= 0) return;
      actor.manipulateLeft -= 1;

      if (mode === 'SOLO') {
        const traitor = players.find(p => p.alive && p.isTraitor);
        if (traitor) {
          const z = getZoneAt(traitor.x, traitor.y);
          traitor.nervousTimer = 5.0;
          triggerAlert(`SCAN: TRAITOR IN ${z.name}`);
        }
        return;
      }

      let target = null;
      let minD = MANIPULATE_RANGE;
      for (const p of players) {
        if (p.id === actor.id || !p.alive) continue;
        const d = dist(actor, p);
        if (d < minD) { minD = d; target = p; }
      }
      if (!target) return;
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

  // --- INPUT LISTENERS (Desktop + Mobile Aim-While-Running) ---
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

  let aimTouchId = null;
  let aimStartX = 0;
  let aimStartY = 0;

  strikeBtn.addEventListener('touchstart', (e) => {
    e.preventDefault();
    const t = e.changedTouches[0];
    aimTouchId = t.identifier;
    aimStartX = t.clientX;
    aimStartY = t.clientY;
    performStrike();
  }, { passive: false });

  strikeBtn.addEventListener('touchmove', (e) => {
    if (aimTouchId === null) return;
    for (const t of e.changedTouches) {
      if (t.identifier === aimTouchId) {
        e.preventDefault();
        const dx = t.clientX - aimStartX;
        const dy = t.clientY - aimStartY;
        const active = players[activePlayerIndex];
        if (active && Math.hypot(dx, dy) > 8) {
          active.angle = Math.atan2(dy, dx);
        }
      }
    }
  }, { passive: false });

  strikeBtn.addEventListener('touchend', () => { aimTouch
