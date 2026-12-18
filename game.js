/**
 * THE HUNT — Complete game.js
 * Wired to exact index.html DOM IDs.
 * Includes: Desktop controls, Mobile touch controls, Anti-dogpile AI,
 * Live lobby preview, Local profiles (isolated), Character/Armory,
 * Daily tasks, Pass-and-Play Friends mode, and ~5 km Indore tactical map.
 */

(() => {
  'use strict';

  // ============================================================
  // 1. CONFIGURATION & CONSTANTS
  // ============================================================
  const CONFIG = {
    WORLD_SIZE: 2600,
    GRID_SIZE: 130,

    // Player
    PLAYER_RADIUS: 18,
    PLAYER_WALK_SPEED: 225,
    PLAYER_SPRINT_SPEED: 320,
    PLAYER_MAX_HP: 100,
    SPAWN_SHIELD_MS: 2000,

    // Anti-Dogpile AI
    MAX_ACTIVE_ATTACKERS: 2,
    BOT_RADIUS: 18,
    BOT_ALERT_RADIUS: 310,
    BOT_LOSE_RADIUS: 420,
    BOT_REACTION_DELAY: 600,
    BOT_FIRE_COOLDOWN: 1100,
    BOT_FLANK_DISTANCE: 195,
    BOT_MOVE_SPEED: 92,
    BOT_BULLET_SPEED: 430,
    BOT_BULLET_DAMAGE: 11,
    BOT_SPREAD: 0.09,

    // Theme
    BG_COLOR: '#08111f',
    GRID_COLOR: 'rgba(130, 175, 220, 0.08)',
    WALL_FILL: '#152238',
    WALL_STROKE: '#2d476c',
    CYAN: '#38bdf8',
    RED: '#f87171',
    AMBER: '#fbbf24',
    SILVER: '#cbd5e1'
  };

  const WEAPONS = [
    { id: 'mk14', name: 'MK-14 RIFLE', damage: 36, cooldown: 200, speed: 920, spread: 0.02, color: '#38bdf8' },
    { id: 'vector', name: 'VECTOR SMG', damage: 22, cooldown: 110, speed: 820, spread: 0.06, color: '#22d3ee' },
    { id: 'rail', name: 'RECON DMR', damage: 58, cooldown: 380, speed: 1120, spread: 0.008, color: '#a78bfa' },
    { id: 'shotgun', name: 'BREACHER SG', damage: 20, cooldown: 520, speed: 760, spread: 0.16, pellets: 4, color: '#fbbf24' }
  ];

  const OPERATORS = [
    { id: 'vanguard', name: 'VANGUARD', desc: 'Balanced recon specialist', armor: '#1e3a8a', visor: '#2dd4bf' },
    { id: 'ghost', name: 'GHOST', desc: 'Silent Indore infiltrator', armor: '#334155', visor: '#38bdf8' },
    { id: 'warden', name: 'WARDEN', desc: 'Heavy tactical armor', armor: '#1e293b', visor: '#f59e0b' },
    { id: 'viper', name: 'VIPER', desc: 'Rapid strike operator', armor: '#064e3b', visor: '#4ade80' }
  ];

  const ARMOR_COLORS = ['#1e3a8a', '#334155', '#0f172a', '#064e3b', '#4c1d95', '#7f1d1d'];
  const VISOR_COLORS = ['#2dd4bf', '#38bdf8', '#f59e0b', '#f87171', '#a78bfa', '#e2e8f0'];

  const ZONES = [
    { name: 'RAJWADA', x: 1300, y: 1300 },
    { name: 'SARAFA BAZAAR', x: 650, y: 650 },
    { name: 'KANCH MANDIR', x: 1950, y: 650 },
    { name: 'GANDHI HALL', x: 650, y: 1950 },
    { name: 'CHAPPAN DUKAN', x: 1950, y: 1950 }
  ];

  // ============================================================
  // 2. DOM REFERENCES (EXACT MATCHES TO YOUR index.html)
  // ============================================================
  const $ = (id) => document.getElementById(id);

  const el = {
    splashScreen: $('splashScreen'),
    canvas: $('gameCanvas'),
    alertVignette: $('alertVignette'),
    deathBanner: $('deathBanner'),
    deathBannerText: $('deathBannerText'),

    hud: $('hud'),
    modeBadge: $('modeBadge'),
    zoneBadge: $('zoneBadge'),
    timerDisplay: $('timerDisplay'),
    aliveDisplay: $('aliveDisplay'),
    muteBtn: $('muteBtn'),
    fullscreenBtn: $('fullscreenBtn'),
    pauseBtn: $('pauseBtn'),
    controlsHint: $('controlsHint'),

    startScreen: $('startScreen'),
    profileBtn: $('profileBtn'),
    avatarDot: $('avatarDot'),
    profileName: $('profileName'),
    hubFullscreenBtn: $('hubFullscreenBtn'),
    settingsBtn: $('settingsBtn'),
    characterBtn: $('characterBtn'),
    armoryBtn: $('armoryBtn'),
    equippedWeaponLabel: $('equippedWeaponLabel'),
    tasksBtn: $('tasksBtn'),
    characterPreview: $('characterPreview'),
    soloModeBtn: $('soloModeBtn'),
    continueBadge: $('continueBadge'),
    friendsModeBtn: $('friendsModeBtn'),

    profileScreen: $('profileScreen'),
    savedProfilesList: $('savedProfilesList'),
    newProfileName: $('newProfileName'),
    newProfilePin: $('newProfilePin'),
    profileError: $('profileError'),
    createProfileBtn: $('createProfileBtn'),
    closeProfileBtn: $('closeProfileBtn'),

    characterScreen: $('characterScreen'),
    characterList: $('characterList'),
    closeCharacterBtn: $('closeCharacterBtn'),

    armoryScreen: $('armoryScreen'),
    weaponList: $('weaponList'),
    armorSwatches: $('armorSwatches'),
    visorSwatches: $('visorSwatches'),
    closeArmoryBtn: $('closeArmoryBtn'),

    tasksScreen: $('tasksScreen'),
    tasksList: $('tasksList'),
    closeTasksBtn: $('closeTasksBtn'),

    settingsScreen: $('settingsScreen'),
    optSound: $('optSound'),
    optVibrate: $('optVibrate'),
    optContrast: $('optContrast'),
    optForceTouch: $('optForceTouch'),
    resetDataBtn: $('resetDataBtn'),
    closeSettingsBtn: $('closeSettingsBtn'),

    hostScreen: $('hostScreen'),
    realPlayersSelect: $('realPlayersSelect'),
    aiBotsSelect: $('aiBotsSelect'),
    matchTimeSelect: $('matchTimeSelect'),
    turnTimeSelect: $('turnTimeSelect'),
    skillsToggle: $('skillsToggle'),
    createMatchBtn: $('createMatchBtn'),
    backFromHostBtn: $('backFromHostBtn'),

    roleScreen: $('roleScreen'),
    handoffLabel: $('handoffLabel'),
    handoffPlayer: $('handoffPlayer'),
    handoffPrompt: $('handoffPrompt'),
    roleCard: $('roleCard'),
    roleTitle: $('roleTitle'),
    roleDesc: $('roleDesc'),
    revealRoleBtn: $('revealRoleBtn'),
    nextRoleBtn: $('nextRoleBtn'),

    endScreen: $('endScreen'),
    endEyebrow: $('endEyebrow'),
    endTitle: $('endTitle'),
    endMessage: $('endMessage'),
    endPrimaryBtn: $('endPrimaryBtn'),
    endMenuBtn: $('endMenuBtn'),

    touchControls: $('touchControls'),
    joystickZone: $('joystickZone'),
    joystickBase: $('joystickBase'),
    joystickThumb: $('joystickThumb'),
    skillBtn: $('skillBtn'),
    strikeBtn: $('strikeBtn')
  };

  const ctx = el.canvas.getContext('2d');
  const previewCtx = el.characterPreview ? el.characterPreview.getContext('2d') : null;

  el.canvas.style.cursor = 'crosshair';
  el.canvas.style.userSelect = 'none';

  // ============================================================
  // 3. LOCAL ISOLATED STORAGE (Works with or without storage.js)
  // ============================================================
  const STORE_KEY = 'the_hunt_profiles_v2';
  const DEFAULT_SETTINGS = { sound: false, vibrate: true, contrast: false, forceTouch: false };

  function makeDefaultProfile(name = 'Guest', pin = '') {
    return {
      name,
      pin,
      level: 1,
      operator: 'vanguard',
      weapon: 'mk14',
      armor: '#1e3a8a',
      visor: '#2dd4bf',
      settings: { ...DEFAULT_SETTINGS },
      tasks: {
        date: new Date().toISOString().slice(0, 10),
        kills: 0,
        wins: 0,
        skillsUsed: 0
      }
    };
  }

  function loadAllProfiles() {
    try {
      const raw = localStorage.getItem(STORE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object') return parsed;
      }
    } catch (_) {}
    return { Guest: makeDefaultProfile('Guest', '') };
  }

  function saveAllProfiles(all) {
    try {
      localStorage.setItem(STORE_KEY, JSON.stringify(all));
    } catch (_) {}
  }

  let profiles = loadAllProfiles();
  let activeProfileName = profiles.Guest ? 'Guest' : Object.keys(profiles)[0];

  function getProfile() {
    if (!profiles[activeProfileName]) {
      profiles.Guest = makeDefaultProfile('Guest', '');
      activeProfileName = 'Guest';
    }
    const p = profiles[activeProfileName];
    const today = new Date().toISOString().slice(0, 10);
    if (!p.tasks || p.tasks.date !== today) {
      p.tasks = { date: today, kills: 0, wins: 0, skillsUsed: 0 };
      saveAllProfiles(profiles);
    }
    return p;
  }

  function persistProfile() {
    saveAllProfiles(profiles);
    refreshHubUI();
  }

  // ============================================================
  // 4. WEB AUDIO EFFECTS (Optional toggle in Settings)
  // ============================================================
  let audioCtx = null;

  function playTone(freq, dur = 0.08, type = 'triangle', gainVal = 0.06) {
    if (!getProfile().settings.sound) return;
    try {
      if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, audioCtx.currentTime);
      gain.gain.setValueAtTime(gainVal, audioCtx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + dur);
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start();
      osc.stop(audioCtx.currentTime + dur);
    } catch (_) {}
  }

  function vibrate(ms = 25) {
    if (getProfile().settings.vibrate && navigator.vibrate) {
      navigator.vibrate(ms);
    }
  }

  // ============================================================
  // 5. GAME STATE & INPUT
  // ============================================================
  const game = {
    screen: 'lobby', // 'lobby' | 'playing' | 'paused' | 'ended'
    mode: 'solo',    // 'solo' | 'friends'
    level: 1,
    timeLeft: 90,
    unlimitedTime: false,
    lastFrame: 0,
    bannerTimer: null,
    skillCooldownUntil: 0,
    fakeSurvivorUntil: 0,
    lastResult: null
  };

  // Friends pass-and-play state
  const friends = {
    config: { realPlayers: 4, aiBots: 0, matchTime: 90, turnTime: 5, skills: true },
    players: [],
    revealIndex: 0,
    revealed: false,
    activeIndex: 0,
    turnRemaining: 5
  };

  const camera = { x: 0, y: 0 };
  const keys = Object.create(null);

  const mouse = {
    screenX: window.innerWidth / 2,
    screenY: window.innerHeight / 2,
    worldX: 0,
    worldY: 0,
    down: false,
    active: false
  };

  const joystick = {
    active: false,
    id: null,
    dx: 0,
    dy: 0,
    startX: 0,
    startY: 0
  };

  let touchFireActive = false;
  let actors = [];
  let bullets = [];
  let obstacles = [];
  let particles = [];
  let deathMarks = [];

  // ============================================================
  // 6. CANVAS SIZING & MAP
  // ============================================================
  function resizeCanvas() {
    el.canvas.width = window.innerWidth;
    el.canvas.height = window.innerHeight;
  }
  window.addEventListener('resize', resizeCanvas);
  resizeCanvas();

  function buildObstacles() {
    obstacles = [
      // Rajwada central compound
      { x: 1120, y: 1120, w: 360, h: 110, label: 'RAJWADA' },
      { x: 1120, y: 1360, w: 120, h: 130, label: 'COURTYARD' },
      { x: 1360, y: 1360, w: 120, h: 130, label: 'GATE' },

      // Surrounding Indore blocks
      { x: 480, y: 480, w: 280, h: 180, label: 'SARAFA BAZAAR' },
      { x: 1840, y: 480, w: 280, h: 180, label: 'KANCH MANDIR' },
      { x: 480, y: 1840, w: 280, h: 190, label: 'GANDHI HALL' },
      { x: 1840, y: 1840, w: 280, h: 190, label: 'CHAPPAN DUKAN' },

      // Tactical cover barriers
      { x: 920, y: 820, w: 190, h: 42 },
      { x: 1490, y: 820, w: 190, h: 42 },
      { x: 820, y: 1220, w: 46, h: 240 },
      { x: 1734, y: 1220, w: 46, h: 240 },
      { x: 1020, y: 1760, w: 210, h: 44 },
      { x: 1370, y: 1760, w: 210, h: 44 }
    ];
  }

  function getZoneName(x, y) {
    let best = ZONES[0];
    let bestDist = Infinity;
    for (const z of ZONES) {
      const d = Math.hypot(x - z.x, y - z.y);
      if (d < bestDist) {
        bestDist = d;
        best = z;
      }
    }
    return best.name;
  }

  function showDeathBanner(text) {
    if (!el.deathBanner || !el.deathBannerText) return;
    el.deathBannerText.textContent = text;
    el.deathBanner.classList.remove('hidden');
    clearTimeout(game.bannerTimer);
    game.bannerTimer = setTimeout(() => {
      el.deathBanner.classList.add('hidden');
    }, 2600);
  }

  function setHidden(node, hidden) {
    if (!node) return;
    node.classList.toggle('hidden', Boolean(hidden));
  }

  function hideAllModals() {
    setHidden(el.profileScreen, true);
    setHidden(el.characterScreen, true);
    setHidden(el.armoryScreen, true);
    setHidden(el.tasksScreen, true);
    setHidden(el.settingsScreen, true);
    setHidden(el.hostScreen, true);
    setHidden(el.roleScreen, true);
    setHidden(el.endScreen, true);
  }

  function shouldShowTouchControls() {
    const isTouch = 'ontouchstart' in window || navigator.maxTouchPoints > 0;
    return getProfile().settings.forceTouch || isTouch;
  }

  function formatTime(sec) {
    if (game.unlimitedTime) return '∞';
    const s = Math.max(0, Math.ceil(sec));
    const m = Math.floor(s / 60);
    const r = s % 60;
    return `${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`;
  }

  // ============================================================
  // 7. HELPERS: COLLISION, LOS & WEAPON
  // ============================================================
  function clamp(v, min, max) {
    return Math.max(min, Math.min(max, v));
  }

  function resolveCircleObstacles(x, y, radius) {
    let rx = clamp(x, radius, CONFIG.WORLD_SIZE - radius);
    let ry = clamp(y, radius, CONFIG.WORLD_SIZE - radius);

    for (const r of obstacles) {
      const cx = clamp(rx, r.x, r.x + r.w);
      const cy = clamp(ry, r.y, r.y + r.h);
      const dx = rx - cx;
      const dy = ry - cy;
      const dSq = dx * dx + dy * dy;
      if (dSq < radius * radius) {
        const d = Math.sqrt(dSq) || 0.001;
        const push = radius - d;
        rx += (dx / d) * push;
        ry += (dy / d) * push;
      }
    }
    return { x: rx, y: ry };
  }

  function pointInRect(x, y, r) {
    return x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;
  }

  function segmentIntersectsRect(x1, y1, x2, y2, rect) {
    let t0 = 0, t1 = 1;
    const dx = x2 - x1;
    const dy = y2 - y1;
    const p = [-dx, dx, -dy, dy];
    const q = [x1 - rect.x, rect.x + rect.w - x1, y1 - rect.y, rect.y + rect.h - y1];
    for (let i = 0; i < 4; i++) {
      if (p[i] === 0) {
        if (q[i] < 0) return false;
      } else {
        const t = q[i] / p[i];
        if (p[i] < 0) {
          if (t > t1) return false;
          if (t > t0) t0 = t;
        } else {
          if (t < t0) return false;
          if (t < t1) t1 = t;
        }
      }
    }
    return true;
  }

  function hasLineOfSight(a, b) {
    for (const obs of obstacles) {
      if (segmentIntersectsRect(a.x, a.y, b.x, b.y, obs)) return false;
    }
    return true;
  }

  function getEquippedWeapon() {
    const id = getProfile().weapon;
    return WEAPONS.find((w) => w.id === id) || WEAPONS[0];
  }

  function getActivePlayer() {
    if (game.mode === 'friends') {
      return actors[friends.activeIndex] || actors.find((a) => a.alive) || null;
    }
    return actors.find((a) => a.isLocalPlayer) || null;
  }

  // ============================================================
  // 8. START SOLO & FRIENDS MATCHES
  // ============================================================
  function startSoloLevel(level = getProfile().level) {
    game.mode = 'solo';
    game.level = Math.max(1, level);
    game.screen = 'playing';
    game.unlimitedTime = false;
    game.timeLeft = 90 + Math.min(45, (game.level - 1) * 10);
    game.skillCooldownUntil = 0;
    game.fakeSurvivorUntil = 0;

    buildObstacles();
    bullets = [];
    particles = [];
    deathMarks = [];
    actors = [];

    const prof = getProfile();
    const now = performance.now();

    // Local Player
    actors.push({
      id: 'player',
      name: prof.name,
      isLocalPlayer: true,
      isBot: false,
      role: 'survivor',
      x: 1300,
      y: 2040,
      homeX: 1300,
      homeY: 2040,
      angle: -Math.PI / 2,
      radius: CONFIG.PLAYER_RADIUS,
      hp: CONFIG.PLAYER_MAX_HP,
      maxHp: CONFIG.PLAYER_MAX_HP,
      armor: prof.armor,
      visor: prof.visor,
      alive: true,
      lastShot: 0,
      invulnUntil: now + CONFIG.SPAWN_SHIELD_MS,
      alertTime: null,
      state: 'idle'
    });

    // Spawn Enemies (1 Traitor + Deco Bots)
    const spawns = [
      { x: 960, y: 980 },
      { x: 1640, y: 980 },
      { x: 700, y: 1260 },
      { x: 1900, y: 1260 },
      { x: 640, y: 740 },
      { x: 1960, y: 740 },
      { x: 1300, y: 700 },
      { x: 980, y: 1580 }
    ];

    const enemyCount = Math.min(3 + game.level, spawns.length);
    const traitorIdx = Math.floor(Math.random() * enemyCount);

    for (let i = 0; i < enemyCount; i++) {
      const sp = spawns[i];
      const isTraitor = i === traitorIdx;
      actors.push({
        id: `bot_${i}`,
        name: isTraitor ? 'TRAITOR' : `DECOY ${i + 1}`,
        isLocalPlayer: false,
        isBot: true,
        role: isTraitor ? 'traitor' : 'survivor',
        x: sp.x,
        y: sp.y,
        homeX: sp.x,
        homeY: sp.y,
        patrolAngle: (i * Math.PI) / 3,
        flankDir: i % 2 === 0 ? 1 : -1,
        angle: Math.PI / 2,
        radius: CONFIG.BOT_RADIUS,
        hp: isTraitor ? 95 + (game.level - 1) * 15 : 65 + (game.level - 1) * 8,
        maxHp: isTraitor ? 95 + (game.level - 1) * 15 : 65 + (game.level - 1) * 8,
        armor: isTraitor ? '#7f1d1d' : '#334155',
        visor: isTraitor ? '#f87171' : '#94a3b8',
        alive: true,
        lastShot: 0,
        alertTime: null,
        state: 'patrol'
      });
    }

    resetHeldInputs();
    enterGameplayUI();
    showDeathBanner(`LEVEL ${game.level} — SPOT THE TRAITOR`);
    updateCamera();
  }

  function startFriendsSetup() {
    hideAllModals();
    setHidden(el.hostScreen, false);
  }

  function createFriendsMatch() {
    const realPlayers = parseInt(el.realPlayersSelect.value, 10) || 4;
    const aiBots = parseInt(el.aiBotsSelect.value, 10) || 0;
    const matchTime = parseInt(el.matchTimeSelect.value, 10);
    const turnTime = parseInt(el.turnTimeSelect.value, 10) || 5;
    const skills = Boolean(el.skillsToggle.checked);

    friends.config = { realPlayers, aiBots, matchTime, turnTime, skills };
    friends.revealIndex = 0;
    friends.revealed = false;
    friends.activeIndex = 0;
    friends.turnRemaining = turnTime;

    buildObstacles();
    bullets = [];
    particles = [];
    deathMarks = [];
    actors = [];

    const total = realPlayers + aiBots;
    const traitorIdx = Math.floor(Math.random() * realPlayers);
    const ringRadius = 560;

    for (let i = 0; i < total; i++) {
      const a = (i / total) * Math.PI * 2;
      const pos = resolveCircleObstacles(
        1300 + Math.cos(a) * ringRadius,
        1300 + Math.sin(a) * ringRadius,
        CONFIG.PLAYER_RADIUS
      );
      const isBot = i >= realPlayers;
      actors.push({
        id: `p_${i}`,
        name: isBot ? `BOT ${i - realPlayers + 1}` : `PLAYER ${i + 1}`,
        isLocalPlayer: !isBot,
        isBot,
        role: i === traitorIdx ? 'traitor' : 'survivor',
        x: pos.x,
        y: pos.y,
        homeX: pos.x,
        homeY: pos.y,
        patrolAngle: a,
        flankDir: i % 2 === 0 ? 1 : -1,
        angle: a + Math.PI,
        radius: CONFIG.PLAYER_RADIUS,
        hp: 100,
        maxHp: 100,
        armor: isBot ? '#334155' : ARMOR_COLORS[i % ARMOR_COLORS.length],
        visor: isBot ? '#94a3b8' : VISOR_COLORS[i % VISOR_COLORS.length],
        alive: true,
        lastShot: 0,
        invulnUntil: 0,
        alertTime: null,
        state: 'patrol'
      });
    }

    hideAllModals();
    showRoleRevealScreen();
  }

  function showRoleRevealScreen() {
    const p = actors[friends.revealIndex];
    if (!p || p.isBot) {
      beginFriendsMatch();
      return;
    }

    setHidden(el.roleScreen, false);
    el.handoffLabel.textContent = 'PASS DEVICE';
    el.handoffPlayer.textContent = p.name;
    el.handoffPrompt.textContent = 'Keep the screen private before revealing your role.';
    setHidden(el.roleCard, true);
    setHidden(el.revealRoleBtn, false);
    setHidden(el.nextRoleBtn, true);
  }

  function beginFriendsMatch() {
    hideAllModals();
    game.mode = 'friends';
    game.screen = 'playing';
    game.unlimitedTime = friends.config.matchTime === 0;
    game.timeLeft = friends.config.matchTime || 0;
    friends.activeIndex = 0;
    friends.turnRemaining = friends.config.turnTime;

    resetHeldInputs();
    enterGameplayUI();
    showDeathBanner(`${actors[0].name}'S TURN`);
    updateCamera();
  }

  function enterGameplayUI() {
    hideAllModals();
    setHidden(el.startScreen, true);
    setHidden(el.hud, false);
    setHidden(el.controlsHint, false);
    setHidden(el.touchControls, !shouldShowTouchControls());
    el.modeBadge.textContent = game.mode === 'solo' ? `LVL ${game.level}` : 'FRIENDS';
    el.muteBtn.textContent = getProfile().settings.sound ? '🔊' : '🔇';
    game.lastFrame = performance.now();
  }

  function returnToLobby() {
    game.screen = 'lobby';
    resetHeldInputs();
    hideAllModals();
    setHidden(el.hud, true);
    setHidden(el.controlsHint, true);
    setHidden(el.touchControls, true);
    setHidden(el.startScreen, false);
    refreshHubUI();
  }

  function endMatch(eyebrow, title, message, primaryLabel, onPrimary) {
    game.screen = 'ended';
    resetHeldInputs();
    setHidden(el.touchControls, true);
    setHidden(el.controlsHint, true);
    setHidden(el.endScreen, false);
    el.endEyebrow.textContent = eyebrow;
    el.endTitle.textContent = title;
    el.endMessage.textContent = message;
    el.endPrimaryBtn.textContent = primaryLabel;
    game.lastResult = onPrimary;
  }

  function resetHeldInputs() {
    mouse.down = false;
    touchFireActive = false;
    joystick.active = false;
    joystick.dx = 0;
    joystick.dy = 0;
    if (el.joystickThumb) el.joystickThumb.style.transform = 'translate(0px, 0px)';
    for (const k in keys) keys[k] = false;
  }

  // ============================================================
  // 9. DESKTOP & MOBILE INPUT HANDLERS
  // ============================================================
  function updateMouseCoords(e) {
    const rect = el.canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const scaleX = el.canvas.width / rect.width;
    const scaleY = el.canvas.height / rect.height;
    mouse.screenX = (e.clientX - rect.left) * scaleX;
    mouse.screenY = (e.clientY - rect.top) * scaleY;
    mouse.active = true;
  }

  window.addEventListener('keydown', (e) => {
    const k = e.key.toLowerCase();
    keys[k] = true;

    if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k) && game.screen === 'playing') {
      e.preventDefault();
    }

    if (e.repeat) return;

    if (game.screen === 'playing') {
      if (k === 'm' || k === 'f') triggerSkill();
      if (k === 'escape' || k === 'p') returnToLobby();
    }
  });

  window.addEventListener('keyup', (e) => {
    keys[e.key.toLowerCase()] = false;
  });

  el.canvas.addEventListener('mousemove', updateMouseCoords);
  window.addEventListener('mousemove', (e) => {
    if (game.screen === 'playing') updateMouseCoords(e);
  });

  el.canvas.addEventListener('mousedown', (e) => {
    if (e.button === 0 && game.screen === 'playing') {
      mouse.down = true;
      updateMouseCoords(e);
    }
  });

  window.addEventListener('mouseup', (e) => {
    if (e.button === 0) mouse.down = false;
  });

  el.canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  window.addEventListener('blur', resetHeldInputs);

  // Mobile Joystick
  if (el.joystickZone) {
    el.joystickZone.addEventListener('touchstart', (e) => {
      e.preventDefault();
      const t = e.changedTouches[0];
      joystick.active = true;
      joystick.id = t.identifier;
      const rect = el.joystickBase.getBoundingClientRect();
      joystick.startX = rect.left + rect.width / 2;
      joystick.startY = rect.top + rect.height / 2;
    }, { passive: false });

    el.joystickZone.addEventListener('touchmove', (e) => {
      e.preventDefault();
      if (!joystick.active) return;
      for (const t of e.changedTouches) {
        if (t.identifier === joystick.id) {
          const maxR = 38;
          let dx = t.clientX - joystick.startX;
          let dy = t.clientY - joystick.startY;
          const dist = Math.hypot(dx, dy);
          if (dist > maxR) {
            dx = (dx / dist) * maxR;
            dy = (dy / dist) * maxR;
          }
          joystick.dx = dx / maxR;
          joystick.dy = dy / maxR;
          el.joystickThumb.style.transform = `translate(${dx}px, ${dy}px)`;
        }
      }
    }, { passive: false });

    const endJoy = (e) => {
      for (const t of e.changedTouches) {
        if (t.identifier === joystick.id) {
          joystick.active = false;
          joystick.dx = 0;
          joystick.dy = 0;
          el.joystickThumb.style.transform = 'translate(0px, 0px)';
        }
      }
    };
    el.joystickZone.addEventListener('touchend', endJoy);
    el.joystickZone.addEventListener('touchcancel', endJoy);
  }

  if (el.strikeBtn) {
    el.strikeBtn.addEventListener('touchstart', (e) => {
      e.preventDefault();
      touchFireActive = true;
    }, { passive: false });
    el.strikeBtn.addEventListener('touchend', () => { touchFireActive = false; });
    el.strikeBtn.addEventListener('mousedown', () => { touchFireActive = true; });
    window.addEventListener('mouseup', () => { touchFireActive = false; });
  }

  if (el.skillBtn) {
    el.skillBtn.addEventListener('click', triggerSkill);
  }

  // ============================================================
  // 10. COMBAT & SKILL ACTIONS
  // ============================================================
  function triggerSkill() {
    if (game.screen !== 'playing') return;
    const now = performance.now();
    if (now < game.skillCooldownUntil) return;

    game.skillCooldownUntil = now + 12000;
    game.fakeSurvivorUntil = now + 5000;
    getProfile().tasks.skillsUsed += 1;
    persistProfile();

    playTone(540, 0.16, 'sine', 0.08);
    vibrate(40);
    showDeathBanner('SKILL ACTIVE: 5s FAKE SURVIVOR CLOAK');
  }

  function fireActorWeapon(actor, now, isPlayerShot = false) {
    const weapon = isPlayerShot ? getEquippedWeapon() : WEAPONS[0];
    const cooldown = isPlayerShot ? weapon.cooldown : CONFIG.BOT_FIRE_COOLDOWN;
    if (now - actor.lastShot < cooldown) return;

    actor.lastShot = now;
    const pellets = isPlayerShot && weapon.pellets ? weapon.pellets : 1;
    const spreadBase = isPlayerShot ? weapon.spread : CONFIG.BOT_SPREAD;
    const speed = isPlayerShot ? weapon.speed : CONFIG.BOT_BULLET_SPEED;
    const dmg = isPlayerShot ? weapon.damage : CONFIG.BOT_BULLET_DAMAGE;
    const color = isPlayerShot ? weapon.color : CONFIG.RED;

    for (let i = 0; i < pellets; i++) {
      const a = actor.angle + (Math.random() - 0.5) * spreadBase;
      const bx = actor.x + Math.cos(a) * (actor.radius + 9);
      const by = actor.y + Math.sin(a) * (actor.radius + 9);
      bullets.push({
        x: bx,
        y: by,
        vx: Math.cos(a) * speed,
        vy: Math.sin(a) * speed,
        damage: dmg,
        ownerId: actor.id,
        fromBot: actor.isBot,
        color,
        life: 1.4
      });
      spawnSparks(bx, by, color, 2);
    }

    if (isPlayerShot) {
      playTone(220, 0.05, 'sawtooth', 0.04);
      vibrate(15);
    }
  }

  function spawnSparks(x, y, color, count = 4) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const s = 45 + Math.random() * 110;
      particles.push({
        x, y,
        vx: Math.cos(a) * s,
        vy: Math.sin(a) * s,
        life: 0.14 + Math.random() * 0.1,
        maxLife: 0.24,
        color
      });
    }
  }

  // ============================================================
  // 11. GAME LOOP (UPDATE + ANTI-DOGPILE AI + RENDER)
  // ============================================================
  function updateCamera() {
    const p = getActivePlayer();
    if (!p) return;
    camera.x = clamp(p.x - el.canvas.width / 2, 0, Math.max(0, CONFIG.WORLD_SIZE - el.canvas.width));
    camera.y = clamp(p.y - el.canvas.height / 2, 0, Math.max(0, CONFIG.WORLD_SIZE - el.canvas.height));
  }

  function update(dt, now) {
    if (game.screen !== 'playing') return;

    // Timer
    if (!game.unlimitedTime) {
      game.timeLeft -= dt;
      if (game.timeLeft <= 0) {
        game.timeLeft = 0;
        endMatch('TIME EXPIRED', 'MISSION FAILED', 'The Traitor escaped across Indore.', 'RETRY', () => {
          if (game.mode === 'solo') startSoloLevel(game.level);
          else returnToLobby();
        });
        return;
      }
    }

    const activePlayer = getActivePlayer();
    if (!activePlayer || !activePlayer.alive) return;

    // Turn countdown in Friends mode
    if (game.mode === 'friends') {
      friends.turnRemaining -= dt;
      if (friends.turnRemaining <= 0) {
        advanceFriendsTurn();
      }
    }

    // Move Active Player (WASD / Arrows / Touch Joystick)
    let dx = 0, dy = 0;
    if (keys['w'] || keys['arrowup']) dy -= 1;
    if (keys['s'] || keys['arrowdown']) dy += 1;
    if (keys['a'] || keys['arrowleft']) dx -= 1;
    if (keys['d'] || keys['arrowright']) dx += 1;
    if (joystick.active) {
      dx += joystick.dx;
      dy += joystick.dy;
    }

    if (dx !== 0 || dy !== 0) {
      const len = Math.hypot(dx, dy);
      const speed = keys['shift'] ? CONFIG.PLAYER_SPRINT_SPEED : CONFIG.PLAYER_WALK_SPEED;
      const moved = resolveCircleObstacles(
        activePlayer.x + (dx / len) * speed * dt,
        activePlayer.y + (dy / len) * speed * dt,
        activePlayer.radius
      );
      activePlayer.x = moved.x;
      activePlayer.y = moved.y;
    }

    updateCamera();

    // Smooth Desktop Mouse Aiming (world-space)
    if (mouse.active) {
      mouse.worldX = mouse.screenX + camera.x;
      mouse.worldY = mouse.screenY + camera.y;
      activePlayer.angle = Math.atan2(mouse.worldY - activePlayer.y, mouse.worldX - activePlayer.x);
    }

    // Shoot with Left Click, Space, or Mobile Fire Button
    if (mouse.down || keys[' '] || touchFireActive) {
      fireActorWeapon(activePlayer, now, true);
    }

    // Anti-Dogpile Enemy AI (Solo Mode & Bots in Friends Mode)
    const bots = actors
      .filter((a) => a.alive && a.isBot)
      .map((bot) => ({ bot, dist: Math.hypot(activePlayer.x - bot.x, activePlayer.y - bot.y) }))
      .sort((a, b) => a.dist - b.dist);

    let activeAttackers = 0;
    const isCloaked = now < game.fakeSurvivorUntil;

    for (const { bot, dist } of bots) {
      const radius = bot.alertTime !== null ? CONFIG.BOT_LOSE_RADIUS : CONFIG.BOT_ALERT_RADIUS;
      const canSee = !isCloaked && dist <= radius && hasLineOfSight(bot, activePlayer);

      if (canSee) {
        if (bot.alertTime === null) bot.alertTime = now;
        bot.angle = Math.atan2(activePlayer.y - bot.y, activePlayer.x - bot.x);

        if (activeAttackers < CONFIG.MAX_ACTIVE_ATTACKERS) {
          activeAttackers++;
          bot.state = 'attack';

          // Maintain distance instead of piling on top of player
          if (dist > 220) {
            const moved = resolveCircleObstacles(
              bot.x + Math.cos(bot.angle) * CONFIG.BOT_MOVE_SPEED * 0.65 * dt,
              bot.y + Math.sin(bot.angle) * CONFIG.BOT_MOVE_SPEED * 0.65 * dt,
              bot.radius
            );
            bot.x = moved.x;
            bot.y = moved.y;
          }

          const reacted = now - bot.alertTime >= CONFIG.BOT_REACTION_DELAY;
          const shieldActive = now < (activePlayer.invulnUntil || 0);
          if (reacted && !shieldActive) {
            fireActorWeapon(bot, now, false);
          }
        } else {
          // Extra bots flank smoothly instead of shooting simultaneously
          bot.state = 'flank';
          const flankAngle = bot.angle + bot.flankDir * (Math.PI / 2);
          if (dist > CONFIG.BOT_FLANK_DISTANCE) {
            const moved = resolveCircleObstacles(
              bot.x + Math.cos(flankAngle) * CONFIG.BOT_MOVE_SPEED * 0.45 * dt,
              bot.y + Math.sin(flankAngle) * CONFIG.BOT_MOVE_SPEED * 0.45 * dt,
              bot.radius
            );
            bot.x = moved.x;
            bot.y = moved.y;
          }
        }
      } else {
        bot.alertTime = null;
        bot.state = 'patrol';
        bot.patrolAngle += dt * 0.55;
        const tx = bot.homeX + Math.cos(bot.patrolAngle) * 75;
        const ty = bot.homeY + Math.sin(bot.patrolAngle) * 75;
        const a = Math.atan2(ty - bot.y, tx - bot.x);
        bot.angle = a;
        const moved = resolveCircleObstacles(
          bot.x + Math.cos(a) * CONFIG.BOT_MOVE_SPEED * 0.4 * dt,
          bot.y + Math.sin(a) * CONFIG.BOT_MOVE_SPEED * 0.4 * dt,
          bot.radius
        );
        bot.x = moved.x;
        bot.y = moved.y;
      }
    }

    // Update Bullets
    for (let i = bullets.length - 1; i >= 0; i--) {
      const b = bullets[i];
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.life -= dt;

      if (b.life <= 0 || b.x < 0 || b.y < 0 || b.x > CONFIG.WORLD_SIZE || b.y > CONFIG.WORLD_SIZE) {
        bullets.splice(i, 1);
        continue;
      }
      if (obstacles.some((r) => pointInRect(b.x, b.y, r))) {
        spawnSparks(b.x, b.y, CONFIG.SILVER, 3);
        bullets.splice(i, 1);
        continue;
      }

      let hit = false;
      for (const a of actors) {
        if (!a.alive || a.id === b.ownerId) continue;
        if (b.fromBot && a.isBot) continue; // Bots don't shoot each other

        if (Math.hypot(b.x - a.x, b.y - a.y) <= a.radius + 4) {
          hit = true;
          if (now >= (a.invulnUntil || 0)) {
            a.hp = Math.max(0, a.hp - b.damage);
            spawnSparks(b.x, b.y, CONFIG.RED, 5);
            if (a.hp <= 0) handleElimination(a);
          }
          break;
        }
      }
      if (hit) bullets.splice(i, 1);
    }

    // Update Particles
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.life -= dt;
      if (p.life <= 0) particles.splice(i, 1);
    }

    // HUD text
    el.timerDisplay.textContent = formatTime(game.timeLeft);
    el.zoneBadge.textContent = getZoneName(activePlayer.x, activePlayer.y);
    el.aliveDisplay.textContent = `${actors.filter((a) => a.alive).length} ALIVE`;

    // Vignette warning when low HP
    if (el.alertVignette) {
      el.alertVignette.style.opacity = activePlayer.hp < 40 ? '0.65' : '0';
    }
  }

  function advanceFriendsTurn() {
    const aliveIndices = actors.map((a, i) => (a.alive && !a.isBot ? i : -1)).filter((i) => i >= 0);
    if (aliveIndices.length <= 1) return;
    const pos = aliveIndices.indexOf(friends.activeIndex);
    friends.activeIndex = aliveIndices[(pos + 1) % aliveIndices.length];
    friends.turnRemaining = friends.config.turnTime;
    showDeathBanner(`${actors[friends.activeIndex].name}'S TURN`);
  }

  function handleElimination(target) {
    target.alive = false;
    const zone = getZoneName(target.x, target.y);
    deathMarks.push({ x: target.x, y: target.y, zone, created: performance.now() });
    showDeathBanner(`ELIMINATION: ${zone}`);
    playTone(120, 0.25, 'sawtooth', 0.08);
    vibrate(80);

    if (game.mode === 'solo') {
      if (target.isLocalPlayer) {
        endMatch('ELIMINATED', 'YOU WERE TAKEN OUT', 'Caught in the crossfire across Indore.', 'RETRY LEVEL', () => {
          startSoloLevel(game.level);
        });
        return;
      }

      getProfile().tasks.kills += 1;
      if (target.role === 'traitor') {
        const prof = getProfile();
        prof.tasks.wins += 1;
        prof.level = Math.max(prof.level, game.level + 1);
        persistProfile();
        endMatch('RESULT', 'LEVEL CLEAR', `Traitor eliminated inside ${zone}.`, 'NEXT LEVEL', () => {
          startSoloLevel(game.level + 1);
        });
      }
    } else {
      const aliveTraitors = actors.filter((a) => a.alive && a.role === 'traitor').length;
      const aliveSurvivors = actors.filter((a) => a.alive && a.role === 'survivor').length;
      if (aliveTraitors === 0) {
        endMatch('MATCH OVER', 'SURVIVORS WIN', `Traitor eliminated inside ${zone}.`, 'NEW MATCH', createFriendsMatch);
      } else if (aliveSurvivors <= 1) {
        endMatch('MATCH OVER', 'TRAITOR WINS', 'The Traitor dominated Indore.', 'NEW MATCH', createFriendsMatch);
      } else if (target === getActivePlayer()) {
        advanceFriendsTurn();
      }
    }
  }

  function render(now) {
    ctx.fillStyle = CONFIG.BG_COLOR;
    ctx.fillRect(0, 0, el.canvas.width, el.canvas.height);

    ctx.save();
    ctx.translate(-camera.x, -camera.y);

    // Tactical grid
    ctx.strokeStyle = CONFIG.GRID_COLOR;
    ctx.lineWidth = 1;
    const sx = Math.floor(camera.x / CONFIG.GRID_SIZE) * CONFIG.GRID_SIZE;
    const sy = Math.floor(camera.y / CONFIG.GRID_SIZE) * CONFIG.GRID_SIZE;
    for (let x = sx; x < camera.x + el.canvas.width + CONFIG.GRID_SIZE; x += CONFIG.GRID_SIZE) {
      ctx.beginPath();
      ctx.moveTo(x, camera.y);
      ctx.lineTo(x, camera.y + el.canvas.height);
      ctx.stroke();
    }
    for (let y = sy; y < camera.y + el.canvas.height + CONFIG.GRID_SIZE; y += CONFIG.GRID_SIZE) {
      ctx.beginPath();
      ctx.moveTo(camera.x, y);
      ctx.lineTo(camera.x + el.canvas.width, y);
      ctx.stroke();
    }

    // World border
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 4;
    ctx.strokeRect(0, 0, CONFIG.WORLD_SIZE, CONFIG.WORLD_SIZE);

    // Death location markers
    for (const dm of deathMarks) {
      ctx.strokeStyle = 'rgba(248, 113, 113, 0.7)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(dm.x - 10, dm.y - 10);
      ctx.lineTo(dm.x + 10, dm.y + 10);
      ctx.moveTo(dm.x + 10, dm.y - 10);
      ctx.lineTo(dm.x - 10, dm.y + 10);
      ctx.stroke();
    }

    // Obstacles
    for (const r of obstacles) {
      ctx.fillStyle = CONFIG.WALL_FILL;
      ctx.strokeStyle = CONFIG.WALL_STROKE;
      ctx.lineWidth = 2;
      ctx.fillRect(r.x, r.y, r.w, r.h);
      ctx.strokeRect(r.x, r.y, r.w, r.h);
      if (r.label) {
        ctx.fillStyle = 'rgba(203, 213, 225, 0.45)';
        ctx.font = 'bold 12px system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(r.label, r.x + r.w / 2, r.y + r.h / 2 + 4);
      }
    }

    // Actors
    const highContrast = getProfile().settings.contrast;
    const isCloaked = now < game.fakeSurvivorUntil;
    const activePlayer = getActivePlayer();

    for (const a of actors) {
      if (!a.alive) continue;

      // Traitor heartbeat ring
      if (a.role === 'traitor' && !a.isLocalPlayer) {
        const pulse = 1 + 0.35 * Math.sin(now * 0.009);
        ctx.strokeStyle = highContrast ? 'rgba(255, 60, 60, 0.95)' : 'rgba(248, 113, 113, 0.45)';
        ctx.lineWidth = highContrast ? 3 : 2;
        ctx.beginPath();
        ctx.arc(a.x, a.y, (a.radius + 14) * pulse, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Spawn shield ring
      if (now < (a.invulnUntil || 0)) {
        ctx.strokeStyle = 'rgba(56, 189, 248, 0.8)';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(a.x, a.y, a.radius + 9, 0, Math.PI * 2);
        ctx.stroke();
      }

      ctx.save();
      ctx.translate(a.x, a.y);
      ctx.rotate(a.angle);
      if (a === activePlayer && isCloaked) ctx.globalAlpha = 0.55;

      // Body
      ctx.fillStyle = a.armor;
      ctx.strokeStyle = a === activePlayer ? CONFIG.CYAN : 'rgba(203,213,225,0.45)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, a.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Visor
      ctx.fillStyle = a.visor;
      ctx.fillRect(4, -7, 8, 14);

      // Weapon barrel
      ctx.fillStyle = CONFIG.SILVER;
      ctx.fillRect(6, 5, 22, 5);
      ctx.restore();

      // Mini HP bar
      const pct = Math.max(0, a.hp / a.maxHp);
      ctx.fillStyle = 'rgba(15, 23, 42, 0.8)';
      ctx.fillRect(a.x - 18, a.y - a.radius - 12, 36, 4);
      ctx.fillStyle = a === activePlayer ? '#22c55e' : '#ef4444';
      ctx.fillRect(a.x - 18, a.y - a.radius - 12, 36 * pct, 4);
    }

    // Bullets
    for (const b of bullets) {
      ctx.fillStyle = b.color;
      ctx.beginPath();
      ctx.arc(b.x, b.y, 4, 0, Math.PI * 2);
      ctx.fill();
    }

    // Particles
    for (const p of particles) {
      ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
      ctx.fillStyle = p.color;
      ctx.fillRect(p.x - 2, p.y - 2, 4, 4);
    }
    ctx.globalAlpha = 1;

    ctx.restore();
  }

  // ============================================================
  // 12. LIVE LOBBY CHARACTER PREVIEW
  // ============================================================
  function drawCharacterPreview(now) {
    if (!previewCtx || !el.characterPreview) return;
    const w = el.characterPreview.width;
    const h = el.characterPreview.height;
    const prof = getProfile();
    const bob = Math.sin(now * 0.003) * 4;

    previewCtx.clearRect(0, 0, w, h);

    // Pedestal ring
    previewCtx.strokeStyle = 'rgba(56, 189, 248, 0.4)';
    previewCtx.lineWidth = 2;
    previewCtx.beginPath();
    previewCtx.ellipse(w / 2, h - 55, 72, 16, 0, 0, Math.PI * 2);
    previewCtx.stroke();

    const cx = w / 2;
    const cy = h / 2 + bob;

    // Legs
    previewCtx.fillStyle = '#1e293b';
    previewCtx.fillRect(cx - 26, cy + 50, 20, 82);
    previewCtx.fillRect(cx + 6, cy + 50, 20, 82);

    // Torso
    previewCtx.fillStyle = prof.armor;
    previewCtx.beginPath();
    previewCtx.roundRect(cx - 38, cy - 35, 76, 92, 14);
    previewCtx.fill();

    // Arms
    previewCtx.fillRect(cx - 56, cy - 28, 18, 66);
    previewCtx.fillRect(cx + 38, cy - 28, 18, 66);

    // Head & Helmet
    previewCtx.fillStyle = '#0f172a';
    previewCtx.beginPath();
    previewCtx.arc(cx, cy - 66, 28, 0, Math.PI * 2);
    previewCtx.fill();

    // Visor
    previewCtx.fillStyle = prof.visor;
    previewCtx.fillRect(cx - 19, cy - 73, 38, 11);

    // Weapon silhouette
    previewCtx.fillStyle = '#94a3b8';
    previewCtx.fillRect(cx - 10, cy + 4, 58, 9);
    previewCtx.fillRect(cx + 12, cy + 12, 10, 16);

    // Label
    const op = OPERATORS.find((o) => o.id === prof.operator) || OPERATORS[0];
    previewCtx.fillStyle = '#94a3b8';
    previewCtx.font = 'bold 12px system-ui, sans-serif';
    previewCtx.textAlign = 'center';
    previewCtx.fillText(`${op.name} · RECON`, cx, h - 22);
  }

  // ============================================================
  // 13. MODALS & HUB UI WIRING
  // ============================================================
  function refreshHubUI() {
    const prof = getProfile();
    el.profileName.textContent = prof.name;
    el.avatarDot.textContent = (prof.name[0] || 'G').toUpperCase();
    el.equippedWeaponLabel.textContent = getEquippedWeapon().name;
    el.continueBadge.textContent = `LVL ${prof.level}`;

    el.optSound.checked = Boolean(prof.settings.sound);
    el.optVibrate.checked = Boolean(prof.settings.vibrate);
    el.optContrast.checked = Boolean(prof.settings.contrast);
    el.optForceTouch.checked = Boolean(prof.settings.forceTouch);
  }

  function renderProfilesModal() {
    el.savedProfilesList.innerHTML = '';
    for (const name of Object.keys(profiles)) {
      const btn = document.createElement('button');
      btn.className = 'btn btn-ghost';
      btn.style.width = '100%';
      btn.style.marginBottom = '8px';
      btn.textContent = `${name}${name === activeProfileName ? ' (ACTIVE)' : ''}`;
      btn.onclick = () => {
        activeProfileName = name;
        persistProfile();
        setHidden(el.profileScreen, true);
      };
      el.savedProfilesList.appendChild(btn);
    }
  }

  function renderCharacterModal() {
    const prof = getProfile();
    el.characterList.innerHTML = '';
    for (const op of OPERATORS) {
      const card = document.createElement('button');
      card.className = `side-btn${prof.operator === op.id ? ' selected' : ''}`;
      card.innerHTML = `<span class="side-text"><strong>${op.name}</strong><small>${op.desc}</small></span>`;
      card.onclick = () => {
        prof.operator = op.id;
        prof.armor = op.armor;
        prof.visor = op.visor;
        persistProfile();
        renderCharacterModal();
      };
      el.characterList.appendChild(card);
    }
  }

  function renderArmoryModal() {
    const prof = getProfile();
    el.weaponList.innerHTML = '';
    for (const w of WEAPONS) {
      const card = document.createElement('button');
      card.className = `side-btn${prof.weapon === w.id ? ' selected' : ''}`;
      card.innerHTML = `<span class="side-text"><strong>${w.name}</strong><small>DMG ${w.damage}</small></span>`;
      card.onclick = () => {
        prof.weapon = w.id;
        persistProfile();
        renderArmoryModal();
      };
      el.weaponList.appendChild(card);
    }

    el.armorSwatches.innerHTML = '';
    for (const c of ARMOR_COLORS) {
      const sw = document.createElement('button');
      sw.style.background = c;
      sw.className = 'swatch';
      sw.style.width = '30px';
      sw.style.height = '30px';
      sw.style.borderRadius = '50%';
      sw.style.border = prof.armor === c ? '2px solid #fff' : '2px solid transparent';
      sw.onclick = () => {
        prof.armor = c;
        persistProfile();
        renderArmoryModal();
      };
      el.armorSwatches.appendChild(sw);
    }

    el.visorSwatches.innerHTML = '';
    for (const c of VISOR_COLORS) {
      const sw = document.createElement('button');
      sw.style.background = c;
      sw.className = 'swatch';
      sw.style.width = '30px';
      sw.style.height = '30px';
      sw.style.borderRadius = '50%';
      sw.style.border = prof.visor === c ? '2px solid #fff' : '2px solid transparent';
      sw.onclick = () => {
        prof.visor = c;
        persistProfile();
        renderArmoryModal();
      };
      el.visorSwatches.appendChild(sw);
    }
  }

  function renderTasksModal() {
    const t = getProfile().tasks;
    const rows = [
      { label: 'Eliminate 3 Hostiles', prog: `${Math.min(t.kills, 3)} / 3` },
      { label: 'Win 1 Solo Level', prog: `${Math.min(t.wins, 1)} / 1` },
      { label: 'Use Tactical Skill Twice', prog: `${Math.min(t.skillsUsed, 2)} / 2` }
    ];
    el.tasksList.innerHTML = rows
      .map((r) => `<div class="toggle-row"><span>${r.label}</span><strong>${r.prog}</strong></div>`)
      .join('');
  }

  function toggleFullscreen() {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen?.().catch(() => {});
    } else {
      document.exitFullscreen?.().catch(() => {});
    }
  }

  // Splash Screen
  if (el.splashScreen) {
    const dismissSplash = () => setHidden(el.splashScreen, true);
    el.splashScreen.addEventListener('click', dismissSplash);
    setTimeout(dismissSplash, 2200);
  }

  // Hub & HUD Button Bindings
  el.soloModeBtn.addEventListener('click', () => startSoloLevel(getProfile().level));
  el.friendsModeBtn.addEventListener('click', startFriendsSetup);
  el.pauseBtn.addEventListener('click', returnToLobby);
  el.fullscreenBtn.addEventListener('click', toggleFullscreen);
  el.hubFullscreenBtn.addEventListener('click', toggleFullscreen);

  el.muteBtn.addEventListener('click', () => {
    getProfile().settings.sound = !getProfile().settings.sound;
    persistProfile();
    el.muteBtn.textContent = getProfile().settings.sound ? '🔊' : '🔇';
  });

  el.profileBtn.addEventListener('click', () => {
    hideAllModals();
    renderProfilesModal();
    setHidden(el.profileScreen, false);
  });
  el.closeProfileBtn.addEventListener('click', () => setHidden(el.profileScreen, true));
  el.createProfileBtn.addEventListener('click', () => {
    const name = (el.newProfileName.value || '').trim();
    const pin = (el.newProfilePin.value || '').trim();
    if (name.length < 2) {
      el.profileError.textContent = 'Name must be at least 2 characters.';
      setHidden(el.profileError, false);
      return;
    }
    setHidden(el.profileError, true);
    profiles[name] = makeDefaultProfile(name, pin);
    activeProfileName = name;
    el.newProfileName.value = '';
    el.newProfilePin.value = '';
    persistProfile();
    setHidden(el.profileScreen, true);
  });

  el.characterBtn.addEventListener('click', () => {
    hideAllModals();
    renderCharacterModal();
    setHidden(el.characterScreen, false);
  });
  el.closeCharacterBtn.addEventListener('click', () => setHidden(el.characterScreen, true));

  el.armoryBtn.addEventListener('click', () => {
    hideAllModals();
    renderArmoryModal();
    setHidden(el.armoryScreen, false);
  });
  el.closeArmoryBtn.addEventListener('click', () => setHidden(el.armoryScreen, true));

  el.tasksBtn.addEventListener('click', () => {
    hideAllModals();
    renderTasksModal();
    setHidden(el.tasksScreen, false);
  });
  el.closeTasksBtn.addEventListener('click', () => setHidden(el.tasksScreen, true));

  el.settingsBtn.addEventListener('click', () => {
    hideAllModals();
    refreshHubUI();
    setHidden(el.settingsScreen, false);
  });
  el.closeSettingsBtn.addEventListener('click', () => {
    const s = getProfile().settings;
    s.sound = el.optSound.checked;
    s.vibrate = el.optVibrate.checked;
    s.contrast = el.optContrast.checked;
    s.forceTouch = el.optForceTouch.checked;
    persistProfile();
    setHidden(el.settingsScreen, true);
  });
  el.resetDataBtn.addEventListener('click', () => {
    profiles[activeProfileName] = makeDefaultProfile(activeProfileName, getProfile().pin);
    persistProfile();
    setHidden(el.settingsScreen, true);
  });

  el.createMatchBtn.addEventListener('click', createFriendsMatch);
  el.backFromHostBtn.addEventListener('click', () => setHidden(el.hostScreen, true));

  el.revealRoleBtn.addEventListener('click', () => {
    const p = actors[friends.revealIndex];
    setHidden(el.roleCard, false);
    el.roleTitle.textContent = p.role === 'traitor' ? 'TRAITOR' : 'SURVIVOR';
    el.roleDesc.textContent =
      p.role === 'traitor'
        ? 'Blend in and eliminate survivors without getting caught.'
        : "Spot the Traitor's heartbeat ring. Fire wisely.";
    setHidden(el.revealRoleBtn, true);
    setHidden(el.nextRoleBtn, false);
  });

  el.nextRoleBtn.addEventListener('click', () => {
    friends.revealIndex++;
    if (friends.revealIndex >= friends.config.realPlayers) {
      beginFriendsMatch();
    } else {
      showRoleRevealScreen();
    }
  });

  el.endPrimaryBtn.addEventListener('click', () => {
    if (typeof game.lastResult === 'function') game.lastResult();
  });
  el.endMenuBtn.addEventListener('click', returnToLobby);

  // ============================================================
  // 14. MAIN ANIMATION LOOP
  // ============================================================
  function loop(now) {
    const rawDt = (now - (game.lastFrame || now)) / 1000;
    game.lastFrame = now;
    const dt = Math.min(rawDt, 0.05);

    if (game.screen === 'playing') {
      update(dt, now);
      render(now);
    } else if (game.screen === 'lobby') {
      drawCharacterPreview(now);
    }

    requestAnimationFrame(loop);
  }

  // Boot
  buildObstacles();
  refreshHubUI();
  game.lastFrame = performance.now();
  requestAnimationFrame(loop);
})();
