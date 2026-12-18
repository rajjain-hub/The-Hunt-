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

    let target = null;
    let minD = w.range;
    for (const p of players) {
      if (p.id === shooter.id || !p.alive) continue;
      const d = dist(shooter, p);
      if (d < minD) { minD = d; target = p; }
    }
    if (target) {
      shooter.angle = Math.atan2(target.y - shooter.y, target.x - shooter.x);
    }

    shooter.fireCooldown = shooter.isBot ? 0.95 : w.fireRate;
    shooter.muzzleTimer = 0.08;
    shooter.nervousTimer = Math.max(shooter.nervousTimer, 3.2);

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

  function update(dt) {
    if (state !== 'PLAYING') return;

    screenShake = Math.max(0, screenShake - dt * 28);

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

    const active = players[activePlayerIndex];
    if (active && active.alive) {
      let mx = joystick.dx;
      let my = joystick.dy;
      if (keys['w'] || keys['arrowup']) my -= 1;
      if (keys['s'] || keys['arrowdown']) my += 1;
      if (keys['a'] || keys['arrowleft']) mx -= 1;
      if (keys['d'] || keys['arrowright']) mx += 1;
      const mlen = Math.hypot(mx, my);
      if (mlen > 0.05) {
        const vx = (mx / Math.max(mlen, 1)) * PLAYER_SPEED * dt;
        const vy = (my / Math.max(mlen, 1)) * PLAYER_SPEED * dt;
        moveWithCollisions(active, vx, vy);
        active.angle = Math.atan2(vy, vx);
      }
      const z = getZoneAt(active.x, active.y);
      zoneBadge.textContent = z.name;
    }

    for (const p of players) {
      if (!p.alive) continue;
      p.fireCooldown = Math.max(0, p.fireCooldown - dt);
      p.muzzleTimer = Math.max(0, p.muzzleTimer - dt);
      p.hitFlash = Math.max(0, p.hitFlash - dt);
      p.nervousTimer = Math.max(0, p.nervousTimer - dt);
      p.fakeSurvivorTimer = Math.max(0, p.fakeSurvivorTimer - dt);
      p.pulsePhase += dt * (p.nervousTimer > 0 && p.fakeSurvivorTimer <= 0 ? 5.2 : 1.7);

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
        p.angle = Math.atan2(ay, ax);

        if (p.isTraitor && p.fireCooldown <= 0) {
          const target = players.find(o => o.alive && o.id !== p.id && dist(p, o) < 320);
          if (target) fireGun(p);
        }
      }
    }

    const nextBullets = [];
    for (const b of bullets) {
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.life -= dt;

      if (b.life <= 0 || b.x < 40 || b.x > WORLD_SIZE - 40 || b.y < 40 || b.y > WORLD_SIZE - 40) continue;

      if (collidesObstacle(b.x, b.y, 3)) {
        spawnParticles(b.x, b.y, '#ccd6f6', 4, 120);
        continue;
      }

      let hit = false;
      for (const p of players) {
        if (!p.alive || p.id === b.ownerId) continue;
        if (Math.hypot(p.x - b.x, p.y - b.y) < PLAYER_RADIUS + 4) {
          hit = true;
          p.hp -= (b.damage || BULLET_DAMAGE);
          p.hitFlash = 0.14;
          p.nervousTimer = Math.max(p.nervousTimer, 3.0);
          spawnParticles(b.x, b.y, '#e06c75', 8, 170);

          if (p.hp <= 0) {
            const shooter = players.find(s => s.id === b.ownerId);
            if (shooter && !shooter.isBot && !shooter.isTraitor && (!p.isTraitor || p.fakeSurvivorTimer > 0)) {
              recordDeath(shooter);
            } else {
              recordDeath(p);
              if (window.HuntStorage && shooter && !shooter.isBot && p.isTraitor) {
                const z = getZoneAt(p.x, p.y);
                if (deathMarkers.some(m => m.zoneName === z.name)) HuntStorage.completeTask('death_zone');
              }
            }
            checkMatchOutcome();
          }
          break;
        }
      }
      if (!hit) nextBullets.push(b);
    }
    bullets = nextBullets;

    particles = particles.filter(pt => {
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.life -= dt;
      return pt.life > 0;
    });
    echoes = echoes.filter(e => { e.life -= dt; return e.life > 0; });

    const aliveCount = players.filter(p => p.alive).length;
    aliveDisplay.textContent = `${aliveCount} ALIVE`;

    if (active && active.alive) {
      const w = getWeapon(loadout.weaponId);
      const targetInRange = players.some(p => p.alive && p.id !== active.id && dist(active, p) < w.range);
      strikeBtn.classList.toggle('ready', targetInRange);
    }
  }

  function drawCharacter(p, isActive) {
    const w = isActive ? getWeapon(loadout.weaponId) : WEAPONS[1];
    const armorFill = p.hitFlash > 0 ? '#e06c75' : (isActive ? loadout.armorColor : '#26364f');
    const visorFill = p.isTraitor && p.nervousTimer > 0 && p.fakeSurvivorTimer <= 0
      ? '#e06c75'
      : (isActive ? loadout.visorColor : p.visorColor);

    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(p.angle);

    ctx.fillStyle = 'rgba(2, 12, 27, 0.45)';
    ctx.beginPath();
    ctx.ellipse(-2, 4, PLAYER_RADIUS + 1, PLAYER_RADIUS - 2, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = armorFill;
    ctx.strokeStyle = isActive ? '#e6f1ff' : '#8892b0';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.roundRect(-10, -15, 20, 30, 8);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#141e30';
    ctx.fillRect(6, 4, w.barrel, 5);
    ctx.fillStyle = '#ccd6f6';
    ctx.fillRect(10, 5, Math.min(10, w.barrel - 6), 3);
    ctx.fillStyle = '#d9b38c';
    ctx.beginPath();
    ctx.arc(8, 7, 4, 0, Math.PI * 2);
    ctx.arc(16, 6, 3.5, 0, Math.PI * 2);
    ctx.fill();

    if (p.muzzleTimer > 0) {
      const tip = 6 + w.barrel;
      ctx.fillStyle = '#ffd166';
      ctx.beginPath();
      ctx.moveTo(tip, 6.5);
      ctx.lineTo(tip + 13, 0);
      ctx.lineTo(tip + 8, 6.5);
      ctx.lineTo(tip + 13, 13);
      ctx.closePath();
      ctx.fill();
    }

    ctx.fillStyle = p.hitFlash > 0 ? '#ff9aa2' : (isActive ? '#e6f1ff' : '#9aa6c2');
    ctx.beginPath();
    ctx.arc(0, 0, 10, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = visorFill;
    ctx.beginPath();
    ctx.roundRect(4, -5.5, 5.5, 11, 2);
    ctx.fill();

    ctx.restore();
  }

  function draw() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    ctx.fillStyle = '#071324';
    ctx.fillRect(0, 0, w, h);

    const active = players[activePlayerIndex] || { x: WORLD_SIZE / 2, y: WORLD_SIZE / 2 };
    const sx = (Math.random() - 0.5) * screenShake;
    const sy = (Math.random() - 0.5) * screenShake;
    const camX = active.x - w / 2 + sx;
    const camY = active.y - h / 2 + sy;

    ctx.save();
    ctx.translate(-camX, -camY);

    ctx.fillStyle = '#071324';
    ctx.fillRect(0, 0, WORLD_SIZE, WORLD_SIZE);

    ctx.strokeStyle = 'rgba(204, 214, 246, 0.045)';
    ctx.lineWidth = 1;
    for (let g = 0; g <= WORLD_SIZE; g += 80) {
      ctx.beginPath(); ctx.moveTo(g, 0); ctx.lineTo(g, WORLD_SIZE); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, g); ctx.lineTo(WORLD_SIZE, g); ctx.stroke();
    }

    const parks = [
      { x: 200, y: 1480, w: 420, h: 320 },
      { x: 1380, y: 1480, w: 420, h: 320 },
      { x: 820, y: 210, w: 360, h: 300 }
    ];
    for (const pk of parks) {
      ctx.fillStyle = 'rgba(26, 58, 52, 0.42)';
      ctx.beginPath();
      ctx.roundRect(pk.x, pk.y, pk.w, pk.h, 20);
      ctx.fill();
    }

    for (const r of ROADS) {
      ctx.strokeStyle = 'rgba(204, 214, 246, 0.16)';
      ctx.lineWidth = 46;
      ctx.beginPath(); ctx.moveTo(r.x1, r.y1); ctx.lineTo(r.x2, r.y2); ctx.stroke();

      ctx.strokeStyle = '#101d30';
      ctx.lineWidth = 38;
      ctx.beginPath(); ctx.moveTo(r.x1, r.y1); ctx.lineTo(r.x2, r.y2); ctx.stroke();

      ctx.strokeStyle = 'rgba(255, 209, 102, 0.35)';
      ctx.lineWidth = 2;
      ctx.setLineDash([16, 14]);
      ctx.beginPath(); ctx.moveTo(r.x1, r.y1); ctx.lineTo(r.x2, r.y2); ctx.stroke();
      ctx.setLineDash([]);

      ctx.fillStyle = 'rgba(204, 214, 246, 0.48)';
      ctx.font = '700 11px sans-serif';
      ctx.fillText(r.label, (r.x1 + r.x2) / 2 - 40, (r.y1 + r.y2) / 2 - 26);
    }

    const intersections = [
      { x: 700, y: 640 },
      { x: 1300, y: 640 },
      { x: 700, y: 1360 },
      { x: 1300, y: 1360 }
    ];
    for (const pt of intersections) {
      ctx.fillStyle = '#101d30';
      ctx.beginPath(); ctx.arc(pt.x, pt.y, 34, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#1e3a38';
      ctx.strokeStyle = 'rgba(204, 214, 246, 0.28)';
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(pt.x, pt.y, 16, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    }

    ctx.strokeStyle = 'rgba(136, 146, 176, 0.45)';
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(140, 220); ctx.lineTo(660, 220); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(140, 234); ctx.lineTo(660, 234); ctx.stroke();
    ctx.lineWidth = 2;
    for (let tx = 150; tx < 660; tx += 14) {
      ctx.beginPath(); ctx.moveTo(tx, 218); ctx.lineTo(tx, 236); ctx.stroke();
    }

    for (const z of ZONES) {
      const hasDeath = deathMarkers.some(m => m.zoneName === z.name);
      ctx.fillStyle = z.twist === 'dim' ? 'rgba(6, 14, 28, 0.72)' : 'rgba(17, 34, 64, 0.34)';
      ctx.strokeStyle = hasDeath ? 'rgba(224, 108, 117, 0.78)' : 'rgba(204, 214, 246, 0.22)';
      ctx.lineWidth = hasDeath ? 2.5 : 1.5;

      ctx.beginPath();
      ctx.roundRect(z.x, z.y, z.w, z.h, 16);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = hasDeath ? 'rgba(224, 108, 117, 0.9)' : 'rgba(204, 214, 246, 0.75)';
      ctx.font = '800 12px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(z.name, z.x + z.w / 2, z.y + 24);
    }
    ctx.textAlign = 'left';

    for (const o of OBSTACLES) {
      ctx.fillStyle = 'rgba(2, 8, 18, 0.65)';
      ctx.fillRect(o.x + 8, o.y + 10, o.w, o.h);

      ctx.fillStyle = '#182b48';
      ctx.strokeStyle = 'rgba(204, 214, 246, 0.38)';
      ctx.lineWidth = 2;
      ctx.fillRect(o.x, o.y, o.w, o.h);
      ctx.strokeRect(o.x, o.y, o.w, o.h);

      ctx.fillStyle = '#112240';
      ctx.fillRect(o.x + 8, o.y + 8, o.w - 16, o.h - 16);

      ctx.strokeStyle = 'rgba(204, 214, 246, 0.16)';
      ctx.lineWidth = 1;
      ctx.strokeRect(o.x + 14, o.y + 14, o.w - 28, o.h - 28);
    }

    ctx.strokeStyle = 'rgba(204, 214, 246, 0.45)';
    ctx.lineWidth = 3;
    ctx.setLineDash([12, 8]);
    ctx.beginPath();
    ctx.arc(WORLD_SIZE / 2, WORLD_SIZE / 2, safeZoneRadius, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);

    for (const e of echoes) {
      const alpha = (e.life / e.maxLife) * 0.28;
      ctx.fillStyle = `rgba(204, 214, 246, ${alpha})`;
      ctx.beginPath();
      ctx.arc(e.x, e.y, 5, 0, Math.PI * 2);
      ctx.fill();
    }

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

    for (const b of bullets) {
      ctx.strokeStyle = '#ffd166';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(b.x, b.y);
      ctx.lineTo(b.x - b.vx * 0.028, b.y - b.vy * 0.028);
      ctx.stroke();
    }

    for (const pt of particles) {
      ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
      ctx.fillStyle = pt.color;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, pt.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    for (const p of players) {
      if (!p.alive) continue;
      const isActive = p.id === active.id;
      const isNervous = p.nervousTimer > 0 && p.fakeSurvivorTimer <= 0;
      const ringProgress = (p.pulsePhase % (Math.PI * 2)) / (Math.PI * 2);
      const ringR = PLAYER_RADIUS + ringProgress * (isNervous ? 64 : 46);
      const ringAlpha = (1 - ringProgress) * (settings.contrast ? 0.9 : 0.55);

      ctx.strokeStyle = isNervous
        ? `rgba(224, 108, 117, ${ringAlpha})`
        : `rgba(204, 214, 246, ${ringAlpha})`;
      ctx.lineWidth = isNervous ? 2.5 : 1.5;
      ctx.beginPath();
      ctx.arc(p.x, p.y, ringR, 0, Math.PI * 2);
      ctx.stroke();

      if (p.fakeSurvivorTimer > 0 && isActive) {
        ctx.strokeStyle = '#64ffda';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(p.x, p.y, PLAYER_RADIUS + 8, -Math.PI / 2, -Math.PI / 2 + (p.fakeSurvivorTimer / 5) * Math.PI * 2);
        ctx.stroke();
      }

      drawCharacter(p, isActive);

      const bw = 34;
      const bh = 4;
      const bx = p.x - bw / 2;
      const by = p.y - PLAYER_RADIUS - 12;
      ctx.fillStyle = 'rgba(2, 12, 27, 0.75)';
      ctx.fillRect(bx, by, bw, bh);
      const hpRatio = Math.max(0, p.hp / p.maxHp);
      ctx.fillStyle = hpRatio > 0.5 ? '#64ffda' : (hpRatio > 0.25 ? '#ffd166' : '#e06c75');
      ctx.fillRect(bx, by, bw * hpRatio, bh);

      ctx.fillStyle = '#ccd6f6';
      ctx.font = '700 10px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(p.label, p.x, by - 4);
    }
    ctx.textAlign = 'left';
    ctx.restore();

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

    for (const z of ZONES) {
      const hasDeath = deathMarkers.some(m => m.zoneName === z.name);
      ctx.fillStyle = hasDeath ? 'rgba(224, 108, 117, 0.5)' : 'rgba(204, 214, 246, 0.16)';
      ctx.fillRect(cx - r + z.x * scale, cy - r + z.y * scale, z.w * scale, z.h * scale);
    }

    ctx.strokeStyle = 'rgba(204, 214, 246, 0.5)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(cx, cy, safeZoneRadius * scale, 0, Math.PI * 2);
    ctx.stroke();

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

  // --- LIVE LOBBY CHARACTER PREVIEW ---
  const previewCanvas = document.getElementById('characterPreview');
  const pCtx = previewCanvas ? previewCanvas.getContext('2d') : null;

  function drawCharacterPreview() {
    if (!pCtx || !previewCanvas) return;
    const w = previewCanvas.width;
    const h = previewCanvas.height;
    const cx = w / 2;
    const cy = h / 2;
    const weapon = getWeapon(loadout.weaponId);

    const labelEl = document.getElementById('equippedWeaponLabel');
    if (labelEl) labelEl.textContent = weapon.name;

    pCtx.clearRect(0, 0, w, h);

    const grad = pCtx.createRadialGradient(cx, cy, 12, cx, cy, 96);
    grad.addColorStop(0, 'rgba(100, 255, 218, 0.16)');
    grad.addColorStop(1, 'rgba(10, 25, 47, 0)');
    pCtx.fillStyle = grad;
    pCtx.beginPath();
    pCtx.arc(cx, cy, 96, 0, Math.PI * 2);
    pCtx.fill();

    pCtx.strokeStyle = 'rgba(204, 214, 246, 0.22)';
    pCtx.lineWidth = 2;
    pCtx.setLineDash([8, 6]);
    pCtx.beginPath();
    pCtx.arc(cx, cy, 82, 0, Math.PI * 2);
    pCtx.stroke();
    pCtx.setLineDash([]);

    pCtx.strokeStyle = 'rgba(100, 255, 218, 0.35)';
    pCtx.lineWidth = 1.5;
    pCtx.beginPath();
    pCtx.arc(cx, cy, 58, 0, Math.PI * 2);
    pCtx.stroke();

    pCtx.save();
    pCtx.translate(cx - 8, cy);
    pCtx.scale(2.1, 2.1);

    pCtx.fillStyle = 'rgba(2, 12, 27, 0.55)';
    pCtx.beginPath();
    pCtx.ellipse(-2, 5, 20, 17, 0, 0, Math.PI * 2);
    pCtx.fill();

    pCtx.fillStyle = loadout.armorColor;
    pCtx.strokeStyle = '#e6f1ff';
    pCtx.lineWidth = 1.6;
    pCtx.beginPath();
    pCtx.roundRect(-10, -15, 20, 30, 8);
    pCtx.fill();
    pCtx.stroke();

    pCtx.fillStyle = '#141e30';
    pCtx.fillRect(6, 4, weapon.barrel, 5);
    pCtx.fillStyle = '#ccd6f6';
    pCtx.fillRect(10, 5, Math.min(12, weapon.barrel - 6), 3);

    pCtx.fillStyle = '#d9b38c';
    pCtx.beginPath();
    pCtx.arc(8, 7, 4, 0, Math.PI * 2);
    pCtx.arc(16, 6, 3.5, 0, Math.PI * 2);
    pCtx.fill();

    pCtx.fillStyle = '#e6f1ff';
    pCtx.beginPath();
    pCtx.arc(0, 0, 10, 0, Math.PI * 2);
    pCtx.fill();

    pCtx.fillStyle = loadout.visorColor;
    pCtx.beginPath();
    pCtx.roundRect(4, -5.5, 5.5, 11, 2);
    pCtx.fill();

    pCtx.restore();
  }

  function renderArmory() {
    const wl = document.getElementById('weaponList');
    wl.innerHTML = '';
    WEAPONS.forEach(w => {
      const card = document.createElement('button');
      card.className = `weapon-card ${loadout.weaponId === w.id ? 'selected' : ''}`;
      card.innerHTML = `
        <div class="weapon-name">${w.name}</div>
        <div class="weapon-stats">DMG ${w.damage}${w.pellets > 1 ? '×' + w.pellets : ''} · RNG ${w.range}<br>SPD ${Math.round(1 / w.fireRate * 10) / 10}/s</div>
      `;
      card.onclick = () => { loadout.weaponId = w.id; renderArmory(); drawCharacterPreview(); };
      wl.appendChild(card);
    });

    const ar = document.getElementById('armorSwatches');
    ar.innerHTML = '';
    ARMOR_COLORS.forEach(c => {
      const s = document.createElement('button');
      s.className = `swatch ${loadout.armorColor === c ? 'selected' : ''}`;
      s.style.background = c;
      s.onclick = () => { loadout.armorColor = c; renderArmory(); drawCharacterPreview(); };
      ar.appendChild(s);
    });

    const vr = document.getElementById('visorSwatches');
    vr.innerHTML = '';
    VISOR_COLORS.forEach(c => {
      const s = document.createElement('button');
      s.className = `swatch ${loadout.visorColor === c ? 'selected' : ''}`;
      s.style.background = c;
      s.onclick = () => { loadout.visorColor = c; renderArmory(); drawCharacterPreview(); };
      vr.appendChild(s);
    });
  }

  function refreshHubUI() {
    const p = window.HuntStorage ? HuntStorage.getSafeProfile() : null;
    document.getElementById('profileName').textContent = p ? p.name : 'Guest';
    document.getElementById('avatarDot').textContent = p ? p.name[0].toUpperCase() : 'G';
    const lvl = p ? p.unlockedLevel : 1;
    document.getElementById('continueBadge').textContent = `LVL ${lvl}`;
    if (p && p.settings) settings = { ...settings, ...p.settings };
    if (p && p.loadout) loadout = { ...loadout, ...p.loadout };
    document.getElementById('optSound').checked = settings.sound;
    document.getElementById('optVibrate').checked = settings.vibrate;
    document.getElementById('optContrast').checked = settings.contrast;
    document.getElementById('optForceTouch').checked = settings.forceTouch;
    drawCharacterPreview();
  }

  document.getElementById('armoryBtn')?.addEventListener('click', () => {
    renderArmory();
    armoryScreen?.classList.remove('hidden');
  });

  document.getElementById('closeArmoryBtn')?.addEventListener('click', () => {
    if (window.HuntStorage) HuntStorage.updateLoadout(loadout);
    drawCharacterPreview();
    armoryScreen?.classList.add('hidden');
  });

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
      ? 'Hunt with your rifle. Use F for 5s Fake Survivor last chance.'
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
    drawCharacterPreview();
  });

  document.getElementById('endMenuBtn').addEventListener('click', () => {
    endScreen.classList.add('hidden');
    startScreen.classList.remove('hidden');
    refreshHubUI();
  });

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

  // --- FULLSCREEN + LANDSCAPE LOCK ---
  async function enterFullscreenAndLandscape() {
    try {
      const el = document.documentElement;
      if (!document.fullscreenElement && !document.webkitFullscreenElement) {
        if (el.requestFullscreen) await el.requestFullscreen();
        else if (el.webkitRequestFullscreen) el.webkitRequestFullscreen();
      }
      if (screen.orientation && screen.orientation.lock) {
        await screen.orientation.lock('landscape');
      }
      resizeCanvas();
    } catch {}
  }

  async function toggleFullscreen() {
    try {
      if (!document.fullscreenElement && !document.webkitFullscreenElement) {
        await enterFullscreenAndLandscape();
      } else {
        if (document.exitFullscreen) await document.exitFullscreen();
        else if (document.webkitExitFullscreen) document.webkitExitFullscreen();
      }
      resizeCanvas();
    } catch {}
  }

  document.getElementById('fullscreenBtn')?.addEventListener('click', toggleFullscreen);
  document.getElementById('hubFullscreenBtn')?.addEventListener('click', toggleFullscreen);
  document.getElementById('soloModeBtn')?.addEventListener('click', enterFullscreenAndLandscape);
  document.getElementById('createMatchBtn')?.addEventListener('click', enterFullscreenAndLandscape);
  document.addEventListener('fullscreenchange', resizeCanvas);

  // Boot
  resizeCanvas();
  refreshHubUI();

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
      enterFullscreenAndLandscape();
      dismissSplash();
    });
  }
})();
