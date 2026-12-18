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
  const myRoleBadge = document.getElementById('myRoleBadge');
  const timerDisplay = document.getElementById('timerDisplay');
  const aliveDisplay = document.getElementById('aliveDisplay');

  const desktopHudBar = document.getElementById('desktopHudBar');
  const hudHpFill = document.getElementById('hudHpFill');
  const hudHpText = document.getElementById('hudHpText');
  const hudWeaponName = document.getElementById('hudWeaponName');
  const desktopSkillBtn = document.getElementById('desktopSkillBtn');
  const desktopSkillKey = document.getElementById('desktopSkillKey');
  const desktopSkillName = document.getElementById('desktopSkillName');
  const desktopSkillState = document.getElementById('desktopSkillState');

  const startScreen = document.getElementById('startScreen');
  const hostScreen = document.getElementById('hostScreen');
  const roomScreen = document.getElementById('roomScreen');
  const roleScreen = document.getElementById('roleScreen');
  const pauseScreen = document.getElementById('pauseScreen');
  const endScreen = document.getElementById('endScreen');
  const profileScreen = document.getElementById('profileScreen');
  const armoryScreen = document.getElementById('armoryScreen');
  const tasksScreen = document.getElementById('tasksScreen');
  const settingsScreen = document.getElementById('settingsScreen');
  const guideScreen = document.getElementById('guideScreen');

  const touchControls = document.getElementById('touchControls');
  const joystickZone = document.getElementById('joystickZone');
  const joystickThumb = document.getElementById('joystickThumb');
  const strikeBtn = document.getElementById('strikeBtn');
  const skillBtn = document.getElementById('skillBtn');

  const WORLD_SIZE = 2000;
  const PLAYER_RADIUS = 18;
  const BULLET_DAMAGE = 34;
  const MANIPULATE_RANGE = 240;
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

  let loadout = { charId: 'vanguard', weaponId: 'rifle', armorColor: '#2d4a7a', visorColor: '#64ffda' };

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
  let selectedSoloLevel = null;
  let matchConfig = { realPlayers: 4, aiBots: 0, timeLimit: 90, skills: true };

  let players = [];
  let activePlayerIndex = 0;
  let bullets = [];

  // Online Multiplayer State (server-authoritative; traitor role is never exposed to clients)
  function getTabClientId() {
    try {
      let id = sessionStorage.getItem('hunt_mp_cid');
      if (!id) {
        id = 'u_' + Math.random().toString(36).slice(2, 10);
        sessionStorage.setItem('hunt_mp_cid', id);
      }
      return id;
    } catch {
      return 'u_' + Math.random().toString(36).slice(2, 10);
    }
  }

  const mp = {
    transport: null, // 'ws' | 'http'
    ws: null,
    clientId: getTabClientId(),
    secret: null,
    room: null,
    myRole: 'SURVIVOR',
    skills: true,
    self: { fakeSurvivorTimer: 0, fakeSurvivorLeft: 1, manipulateLeft: 1, fireCooldown: 0 },
    lastInputAt: 0,
    lastSentDx: 0,
    lastSentDy: 0,
    lastSentAngle: 0,
    lastFxSeq: 0,
    roomPollTimer: null,
    matchPollTimer: null,
    pollInFlight: false,
    roleBannerTimer: null,
    pendingAction: null
  };
  let particles = [];
  let echoes = [];
  let deathMarkers = [];
  let timeRemaining = 90;
  let matchElapsed = 0;
  const SAFEZONE_START = 920;
  let safeZoneRadius = SAFEZONE_START;
  let safeZoneTarget = 260;
  let maxTimeLimit = 90;
  let deathBannerTimer = 0;
  let screenShake = 0;
  let lastFrameTime = 0;
  let rafId = null;

  const keys = {};
  const joystick = { active: false, id: null, dx: 0, dy: 0, originX: 0, originY: 0 };
  const mouse = { x: window.innerWidth / 2, y: window.innerHeight / 2, active: false, down: false, overCanvas: false };
  let settings = { sound: false, vibrate: true, contrast: false, forceTouch: false };
  let pendingUnlockProfile = null;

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

  function isTouchMode() {
    const coarsePointer = window.matchMedia && window.matchMedia('(pointer: coarse)').matches;
    const isTouchDevice = coarsePointer || ('ontouchstart' in window && window.innerWidth <= 900);
    return settings.forceTouch || isTouchDevice;
  }

  function resizeCanvas() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = window.innerWidth * dpr;
    canvas.height = window.innerHeight * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    updateControlsVisibility();
  }
  window.addEventListener('resize', resizeCanvas);

  function updateControlsVisibility() {
    const touchOn = isTouchMode();
    const playing = state === 'PLAYING';
    touchControls.classList.toggle('hidden', !(playing && touchOn));
    desktopHudBar.classList.toggle('hidden', !(playing && !touchOn));
    canvas.classList.toggle('desktop-aim', playing && !touchOn);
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

  function enforceSafeZone(entity) {
    const cx = WORLD_SIZE / 2;
    const cy = WORLD_SIZE / 2;
    const maxR = Math.max(PLAYER_RADIUS + 4, safeZoneRadius - PLAYER_RADIUS);
    const dx = entity.x - cx;
    const dy = entity.y - cy;
    const d = Math.hypot(dx, dy);
    if (d > maxR && d > 0.0001) {
      const px = clamp(cx + (dx / d) * maxR, 80, WORLD_SIZE - 80);
      const py = clamp(cy + (dy / d) * maxR, 80, WORLD_SIZE - 80);
      if (!collidesObstacle(px, py, PLAYER_RADIUS)) {
        entity.x = px;
        entity.y = py;
      } else {
        if (!collidesObstacle(px, entity.y, PLAYER_RADIUS)) entity.x = px;
        if (!collidesObstacle(entity.x, py, PLAYER_RADIUS)) entity.y = py;
      }
    }
  }

  function moveWithCollisions(entity, dx, dy) {
    const nx = clamp(entity.x + dx, 80, WORLD_SIZE - 80);
    if (!collidesObstacle(nx, entity.y, PLAYER_RADIUS)) entity.x = nx;
    const ny = clamp(entity.y + dy, 80, WORLD_SIZE - 80);
    if (!collidesObstacle(entity.x, ny, PLAYER_RADIUS)) entity.y = ny;
    enforceSafeZone(entity);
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

  function clearInputs() {
    for (const k in keys) keys[k] = false;
    mouse.down = false;
    resetJoystick();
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
    for (let r = 640; r >= 260; r -= 40) {
      const x = WORLD_SIZE / 2 + Math.cos(angle) * r;
      const y = WORLD_SIZE / 2 + Math.sin(angle) * r;
      if (!collidesObstacle(x, y, PLAYER_RADIUS + 6)) return { x, y };
    }
    return { x: WORLD_SIZE / 2, y: WORLD_SIZE / 2 - 140 };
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
    currentLevel = Math.max(1, lvl);
    const botCount = Math.min(3 + currentLevel, 9);
    const total = botCount + 1;
    maxTimeLimit = Math.max(42, 105 - currentLevel * 9);
    timeRemaining = maxTimeLimit;
    matchElapsed = 0;
    safeZoneRadius = SAFEZONE_START;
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
    myRoleBadge.classList.add('hidden');
    modeBadge.textContent = `LVL ${currentLevel}`;
    strikeBtn.textContent = 'FIRE';
    skillBtn.textContent = 'M';
    enterPlayingState();
  }

  // --- WEBSOCKET MULTIPLAYER CLIENT ---
  function getDefaultCallsign() {
    const input = document.getElementById('mpPlayerName');
    const typed = input ? input.value.trim() : '';
    if (typed) return typed;
    const p = window.HuntStorage ? HuntStorage.getSafeProfile() : null;
    return p ? p.name : 'Player';
  }

  function showFriendsError(msg) {
    const el = document.getElementById('friendsError');
    if (!el) return;
    el.textContent = msg || '';
    el.classList.toggle('hidden', !msg);
  }

  function showRoomError(msg) {
    const el = document.getElementById('roomError');
    if (!el) return;
    el.textContent = msg || '';
    el.classList.toggle('hidden', !msg);
  }

  function stopHttpPolling() {
    clearInterval(mp.roomPollTimer);
    clearInterval(mp.matchPollTimer);
    mp.roomPollTimer = null;
    mp.matchPollTimer = null;
    mp.pollInFlight = false;
  }

  async function apiJson(path, method = 'GET', body = null) {
    const opts = { method, headers: {} };
    if (body !== null) {
      opts.headers['Content-Type'] = 'application/json';
      opts.body = JSON.stringify(body);
    }
    const res = await fetch(path, opts);
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(data.error || `Request failed (${res.status})`);
    }
    return data;
  }

  function startHttpRoomPolling() {
    stopHttpPolling();
    if (mp.transport !== 'http' || !mp.room) return;
    mp.roomPollTimer = setInterval(async () => {
      if (mp.transport !== 'http' || !mp.room || mp.pollInFlight) return;
      mp.pollInFlight = true;
      try {
        const q = new URLSearchParams({
          code: mp.room.code,
          clientId: mp.clientId,
          secret: mp.secret || ''
        });
        const data = await apiJson(`/api/room/poll?${q.toString()}`);
        if (data.room) {
          mp.room = data.room;
          renderRoomScreen();
        }
        if (data.status === 'PLAYING' && data.started) {
          handleServerMessage(data.started);
        }
      } catch (err) {
        showRoomError(err.message);
      } finally {
        mp.pollInFlight = false;
      }
    }, 750);
  }

  function startHttpMatchPolling() {
    stopHttpPolling();
    if (mp.transport !== 'http' || !mp.room) return;
    mp.matchPollTimer = setInterval(async () => {
      if (mp.transport !== 'http' || !mp.room || mode !== 'FRIENDS' || mp.pollInFlight) return;
      mp.pollInFlight = true;
      try {
        const q = new URLSearchParams({
          code: mp.room.code,
          clientId: mp.clientId,
          secret: mp.secret || '',
          lastFxSeq: String(mp.lastFxSeq || 0)
        });
        const data = await apiJson(`/api/match/state?${q.toString()}`);
        if (data.status === 'ENDED' && data.ended) {
          stopHttpPolling();
          handleServerMessage({ type: 'match:ended', ...data.ended });
          return;
        }
        if (data.status === 'WAITING' && data.backToLobby) {
          handleServerMessage({ type: 'room:update', room: data.room, backToLobby: true });
          startHttpRoomPolling();
          return;
        }
        if (data.status === 'PLAYING' && data.state) {
          const st = data.state;
          if (typeof st.fxSeq === 'number') mp.lastFxSeq = st.fxSeq;
          if (Array.isArray(st.fxEvents)) {
            st.fxEvents.forEach(evt => {
              if (evt.kind === 'role') {
                handleServerMessage({ type: 'role:assigned', yourRole: evt.yourRole });
              } else if (evt.kind === 'notice') {
                handleServerMessage({ type: 'match:private_notice', text: evt.text });
              } else if (evt.kind === 'alert') {
                handleServerMessage({ type: 'match:alert', text: evt.text });
              } else {
                handleServerMessage({ type: 'match:fx', ...evt });
              }
            });
          }
          handleServerMessage(st);
        }
      } catch {
        // Ignore transient poll glitches
      } finally {
        mp.pollInFlight = false;
      }
    }, 105);
  }

  function sendWs(payload) {
    if (mp.ws && mp.ws.readyState === WebSocket.OPEN) {
      mp.ws.send(JSON.stringify(payload));
      return true;
    }
    return false;
  }

  async function dispatchMp(payload) {
    if (mp.transport === 'ws') {
      sendWs(payload);
      return;
    }
    if (mp.transport !== 'http') return;

    try {
      if (payload.type === 'room:list') {
        const data = await apiJson('/api/rooms');
        renderOpenRooms(data.rooms);
      } else if (payload.type === 'room:create') {
        const data = await apiJson('/api/room/create', 'POST', {
          clientId: mp.clientId,
          name: payload.name,
          loadout: payload.loadout,
          config: payload.config
        });
        mp.secret = data.playerSecret;
        handleServerMessage({ type: 'room:joined', youId: data.youId, room: data.room });
        startHttpRoomPolling();
      } else if (payload.type === 'room:join') {
        const data = await apiJson('/api/room/join', 'POST', {
          clientId: mp.clientId,
          code: payload.code,
          name: payload.name,
          loadout: payload.loadout
        });
        mp.secret = data.playerSecret;
        handleServerMessage({ type: 'room:joined', youId: data.youId, room: data.room });
        startHttpRoomPolling();
      } else if (payload.type === 'room:leave') {
        const code = mp.room ? mp.room.code : null;
        stopHttpPolling();
        if (code) {
          await apiJson('/api/room/leave', 'POST', {
            code,
            clientId: mp.clientId,
            secret: mp.secret
          }).catch(() => {});
        }
      } else if (payload.type === 'room:start') {
        if (!mp.room) return;
        const data = await apiJson('/api/room/start', 'POST', {
          code: mp.room.code,
          clientId: mp.clientId,
          secret: mp.secret
        });
        if (data.started) handleServerMessage(data.started);
      } else if (payload.type === 'room:rematch') {
        if (!mp.room) return;
        const data = await apiJson('/api/room/rematch', 'POST', {
          code: mp.room.code,
          clientId: mp.clientId,
          secret: mp.secret
        });
        handleServerMessage({ type: 'room:update', room: data.room, backToLobby: true });
        startHttpRoomPolling();
      } else if (payload.type === 'player:input') {
        if (!mp.room) return;
        apiJson('/api/match/input', 'POST', {
          code: mp.room.code,
          clientId: mp.clientId,
          secret: mp.secret,
          dx: payload.dx,
          dy: payload.dy,
          angle: payload.angle
        }).catch(() => {});
      } else if (payload.type === 'player:fire') {
        if (!mp.room) return;
        apiJson('/api/match/fire', 'POST', {
          code: mp.room.code,
          clientId: mp.clientId,
          secret: mp.secret,
          angle: payload.angle
        }).catch(() => {});
      } else if (payload.type === 'player:skill') {
        if (!mp.room) return;
        const data = await apiJson('/api/match/skill', 'POST', {
          code: mp.room.code,
          clientId: mp.clientId,
          secret: mp.secret
        });
        if (data && data.notice) triggerAlert(data.notice);
      }
    } catch (err) {
      showFriendsError(err.message);
      showRoomError(err.message);
    }
  }

  function fallbackToHttpTransport(onReady) {
    apiJson('/api/health')
      .then(() => {
        mp.transport = 'http';
        mp.ws = null;
        showFriendsError('');
        const fn = mp.pendingAction || onReady;
        mp.pendingAction = null;
        if (fn) fn();
      })
      .catch(() => {
        showFriendsError('Unable to reach multiplayer server.');
      });
  }

  function ensureSocket(onReady) {
    if (mp.transport === 'http') {
      if (onReady) onReady();
      return;
    }
    if (mp.ws && mp.ws.readyState === WebSocket.OPEN) {
      mp.transport = 'ws';
      if (onReady) onReady();
      return;
    }
    if (mp.ws && mp.ws.readyState === WebSocket.CONNECTING) {
      mp.pendingAction = onReady || null;
      return;
    }

    mp.pendingAction = onReady || null;
    const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    let ws;
    try {
      ws = new WebSocket(`${proto}//${window.location.host}`);
    } catch {
      fallbackToHttpTransport(onReady);
      return;
    }
    mp.ws = ws;

    let opened = false;
    const fallbackTimer = setTimeout(() => {
      if (!opened && mp.transport !== 'ws') {
        try { ws.close(); } catch {}
        fallbackToHttpTransport(onReady);
      }
    }, 1100);

    ws.onopen = () => {
      opened = true;
      clearTimeout(fallbackTimer);
      mp.transport = 'ws';
      if (mp.pendingAction) {
        const fn = mp.pendingAction;
        mp.pendingAction = null;
        fn();
      }
    };

    ws.onmessage = (evt) => {
      let msg;
      try { msg = JSON.parse(evt.data); } catch { return; }
      handleServerMessage(msg);
    };

    ws.onclose = () => {
      clearTimeout(fallbackTimer);
      mp.ws = null;
      if (!opened && mp.transport !== 'ws') {
        fallbackToHttpTransport(onReady);
        return;
      }
      if (mode === 'FRIENDS' && state === 'PLAYING') {
        triggerAlert('DISCONNECTED FROM SERVER');
      }
    };

    ws.onerror = () => {
      clearTimeout(fallbackTimer);
      if (!opened) {
        fallbackToHttpTransport(onReady);
      }
    };
  }

  function renderOpenRooms(list) {
    const container = document.getElementById('openRoomsList');
    if (!container) return;
    container.innerHTML = '';
    if (!list || list.length === 0) {
      const empty = document.createElement('div');
      empty.className = 'task-item slot-empty';
      empty.innerHTML = '<span>No open rooms yet — create one or enter a code</span>';
      container.appendChild(empty);
      return;
    }
    list.forEach(r => {
      const row = document.createElement('button');
      row.className = 'task-item';
      const timeLabel = r.timeLimit > 0 ? `${r.timeLimit}s` : '∞';
      const leftSpan = document.createElement('span');
      const codeStrong = document.createElement('strong');
      codeStrong.textContent = String(r.code || '');
      leftSpan.appendChild(codeStrong);
      leftSpan.appendChild(document.createTextNode(` · Host: ${String(r.hostName || 'Host')} (${timeLabel})`));

      const rightSpan = document.createElement('span');
      rightSpan.className = 'task-reward';
      rightSpan.textContent = `${r.playerCount}/${r.maxPlayers} JOIN`;

      row.appendChild(leftSpan);
      row.appendChild(rightSpan);
      row.onclick = () => joinRoomByCode(r.code);
      container.appendChild(row);
    });
  }

  function renderRoomScreen() {
    const room = mp.room;
    if (!room) return;
    const isHost = room.hostId === mp.clientId;
    document.getElementById('roomCodeDisplay').textContent = room.code;
    document.getElementById('roomSubtitle').textContent =
      `WAITING ROOM · ${room.members.length}/${room.config.maxPlayers} JOINED`;
    const timeText = room.config.timeLimit > 0 ? `${room.config.timeLimit}s` : 'Unlimited';
    document.getElementById('roomMetaInfo').textContent =
      `${room.config.maxPlayers} Slots · ${room.config.aiBots} Bots · ${timeText} · ${room.config.skills ? 'Skills On' : 'No Skills'}`;

    const listEl = document.getElementById('roomPlayersList');
    listEl.innerHTML = '';
    room.members.forEach(m => {
      const isMe = m.id === mp.clientId;
      const row = document.createElement('div');
      row.className = `task-item ${isMe ? 'active-prof' : ''}`;

      const nameSpan = document.createElement('span');
      nameSpan.textContent = String(m.name || 'Player');

      const tagsSpan = document.createElement('span');
      if (m.isHost) {
        const hostTag = document.createElement('span');
        hostTag.className = 'host-tag';
        hostTag.textContent = 'HOST';
        tagsSpan.appendChild(hostTag);
      }
      if (isMe) {
        if (m.isHost) tagsSpan.appendChild(document.createTextNode(' '));
        const youTag = document.createElement('span');
        youTag.className = 'task-reward';
        youTag.textContent = 'YOU';
        tagsSpan.appendChild(youTag);
      }

      row.appendChild(nameSpan);
      row.appendChild(tagsSpan);
      listEl.appendChild(row);
    });

    for (let i = room.members.length; i < room.config.maxPlayers; i++) {
      const slot = document.createElement('div');
      slot.className = 'task-item slot-empty';
      slot.innerHTML = `<span>Waiting for player ${i + 1}...</span><span class="task-reward">OPEN</span>`;
      listEl.appendChild(slot);
    }

    const startBtn = document.getElementById('startRoomMatchBtn');
    const waitHint = document.getElementById('waitingHostHint');
    startBtn.classList.toggle('hidden', !isHost);
    waitHint.classList.toggle('hidden', isHost);
    if (isHost) {
      startBtn.disabled = room.members.length < 2;
      startBtn.textContent = room.members.length < 2
        ? 'NEED AT LEAST 2 PLAYERS'
        : `START MATCH (${room.members.length} PLAYERS)`;
    }
  }

  function updateMyRoleUI() {
    if (mode !== 'FRIENDS') {
      myRoleBadge.classList.add('hidden');
      return;
    }
    const isTraitor = mp.myRole === 'TRAITOR';
    myRoleBadge.textContent = mp.myRole;
    myRoleBadge.classList.remove('hidden');
    myRoleBadge.classList.toggle('traitor', isTraitor);
  }

  function showMySecretRoleCard(role) {
    const isTraitor = role === 'TRAITOR';
    document.getElementById('roleTitle').textContent = role;
    document.getElementById('roleTitle').style.color = isTraitor ? '#e06c75' : '#64ffda';
    document.getElementById('roleDesc').textContent = isTraitor
      ? 'Eliminate Survivors without getting caught. Use F for 5s Fake Survivor mask.'
      : 'Spot the nervous crimson heartbeat ring. Use M to Manipulate nearby suspects.';
    roleScreen.classList.remove('hidden');
    clearTimeout(mp.roleBannerTimer);
    mp.roleBannerTimer = setTimeout(() => {
      roleScreen.classList.add('hidden');
    }, 3200);
  }

  function handleServerMessage(msg) {
    if (msg.type === 'welcome') {
      mp.clientId = msg.clientId;
      return;
    }
    if (msg.type === 'room:list') {
      renderOpenRooms(msg.rooms);
      return;
    }
    if (msg.type === 'room:error') {
      showFriendsError(msg.error);
      showRoomError(msg.error);
      return;
    }
    if (msg.type === 'room:joined') {
      mp.clientId = msg.youId;
      mp.room = msg.room;
      showFriendsError('');
      showRoomError('');
      hostScreen.classList.add('hidden');
      roomScreen.classList.remove('hidden');
      renderRoomScreen();
      return;
    }
    if (msg.type === 'room:update') {
      mp.room = msg.room;
      if (msg.backToLobby) {
        endScreen.classList.add('hidden');
        roomScreen.classList.remove('hidden');
      }
      renderRoomScreen();
      return;
    }
    if (msg.type === 'room:left') {
      stopHttpPolling();
      mp.room = null;
      roomScreen.classList.add('hidden');
      hostScreen.classList.remove('hidden');
      dispatchMp({ type: 'room:list' });
      return;
    }
    if (msg.type === 'match:started') {
      mode = 'FRIENDS';
      mp.clientId = msg.youId;
      mp.myRole = msg.yourRole;
      mp.skills = msg.skills;
      mp.lastFxSeq = 0;
      mp.self = {
        fakeSurvivorTimer: 0,
        fakeSurvivorLeft: 1,
        manipulateLeft: 1,
        fireCooldown: 0
      };
      maxTimeLimit = msg.maxTimeLimit;
      timeRemaining = maxTimeLimit > 0 ? maxTimeLimit : 9999;
      safeZoneRadius = SAFEZONE_START;
      players = [];
      bullets = [];
      particles = [];
      echoes = [];
      deathMarkers = [];
      activePlayerIndex = 0;

      roomScreen.classList.add('hidden');
      modeBadge.textContent = `ROOM ${msg.roomCode}`;
      strikeBtn.textContent = 'FIRE';
      enterPlayingState();
      updateMyRoleUI();
      showMySecretRoleCard(msg.yourRole);
      if (mp.transport === 'http') startHttpMatchPolling();
      return;
    }
    if (msg.type === 'role:assigned') {
      mp.myRole = msg.yourRole;
      if (mp.myRole === 'TRAITOR') mp.self.fakeSurvivorLeft = 1;
      updateMyRoleUI();
      updateSkillIndicators();
      triggerAlert(`YOU ARE NOW THE ${mp.myRole}`);
      return;
    }
    if (msg.type === 'match:alert' || msg.type === 'match:private_notice') {
      triggerAlert(msg.text);
      return;
    }
    if (msg.type === 'match:fx') {
      if (msg.kind === 'gunshot') {
        spawnParticles(msg.x, msg.y, '#ffd166', 4, 110);
        playGunshot();
        if (msg.shooterId === mp.clientId) {
          const w = getWeapon(loadout.weaponId);
          screenShake = Math.max(screenShake, w.id === 'shotgun' ? 8 : 4.5);
          vibrate(25);
        }
      } else if (msg.kind === 'hit') {
        spawnParticles(msg.x, msg.y, '#e06c75', 8, 170);
      } else if (msg.kind === 'death') {
        spawnParticles(msg.x, msg.y, '#e06c75', 22, 230);
        screenShake = Math.max(screenShake, 12);
      } else if (msg.kind === 'wall') {
        spawnParticles(msg.x, msg.y, msg.color || '#ccd6f6', 4, 110);
      }
      return;
    }
    if (msg.type === 'match:state') {
      if (mode !== 'FRIENDS') return;
      timeRemaining = msg.timeRemaining;
      maxTimeLimit = msg.maxTimeLimit;
      safeZoneRadius = msg.safeZoneRadius;
      bullets = msg.bullets || [];
      deathMarkers = msg.deathMarkers || [];
      echoes = msg.echoes || [];
      if (msg.self) mp.self = msg.self;

      const prevById = new Map(players.map(pl => [pl.id, pl]));
      players = (msg.players || []).map(sp => {
        const prev = prevById.get(sp.id);
        return {
          ...sp,
          targetX: sp.x,
          targetY: sp.y,
          x: prev ? prev.x : sp.x,
          y: prev ? prev.y : sp.y,
          angle: sp.id === mp.clientId && prev ? prev.angle : sp.angle
        };
      });
      const myIdx = players.findIndex(pl => pl.id === mp.clientId);
      activePlayerIndex = myIdx >= 0 ? myIdx : 0;
      return;
    }
    if (msg.type === 'match:ended') {
      if (msg.room) mp.room = msg.room;
      if (window.HuntStorage) HuntStorage.completeTask('friends_match');
      refreshHubUI();
      const isHost = mp.room && mp.room.hostId === mp.clientId;
      endMatch(
        msg.eyebrow || 'RESULT',
        msg.title || 'MATCH ENDED',
        msg.message || '',
        isHost ? 'RETURN TO ROOM' : 'BACK TO ROOM',
        () => {
          if (isHost) {
            dispatchMp({ type: 'room:rematch' });
          } else if (mp.room) {
            roomScreen.classList.remove('hidden');
            renderRoomScreen();
            if (mp.transport === 'http') startHttpRoomPolling();
          } else {
            hostScreen.classList.remove('hidden');
          }
        }
      );
    }
  }

  function createMultiplayerRoom() {
    showFriendsError('');
    const name = getDefaultCallsign();
    const maxPlayers = parseInt(document.getElementById('realPlayersSelect').value, 10) || 4;
    const aiBots = parseInt(document.getElementById('aiBotsSelect').value, 10) || 0;
    const timeLimit = parseInt(document.getElementById('matchTimeSelect').value, 10);
    const skills = document.getElementById('skillsToggle').checked;

    ensureSocket(() => {
      dispatchMp({
        type: 'room:create',
        name,
        loadout,
        config: { maxPlayers, aiBots, timeLimit, skills }
      });
    });
  }

  function joinRoomByCode(code) {
    showFriendsError('');
    const cleanCode = String(code || '').trim().toUpperCase();
    if (cleanCode.length < 4) {
      showFriendsError('Enter a valid room code.');
      return;
    }
    const name = getDefaultCallsign();
    ensureSocket(() => {
      dispatchMp({ type: 'room:join', code: cleanCode, name, loadout });
    });
  }

  function enterPlayingState() {
    state = 'PLAYING';
    clearInputs();
    startScreen.classList.add('hidden');
    hostScreen.classList.add('hidden');
    roomScreen.classList.add('hidden');
    if (mode === 'SOLO') roleScreen.classList.add('hidden');
    pauseScreen.classList.add('hidden');
    endScreen.classList.add('hidden');
    hud.classList.remove('hidden');
    deathBanner.classList.add('hidden');
    deathBannerTimer = 0;
    alertVignette.classList.remove('storm', 'flash');
    updateControlsVisibility();
    updateMyRoleUI();
    updateSkillIndicators();

    if (!rafId) {
      lastFrameTime = performance.now();
      rafId = requestAnimationFrame(loop);
    }
  }

  function updateSkillIndicators() {
    const active = players[activePlayerIndex];
    if (!active) return;

    const skillsEnabled = mode === 'SOLO' || mp.skills;
    const isTraitor = mode === 'FRIENDS' ? mp.myRole === 'TRAITOR' : active.isTraitor;
    const keyChar = isTraitor ? 'F' : 'M';
    const charges = mode === 'FRIENDS'
      ? (isTraitor ? mp.self.fakeSurvivorLeft : mp.self.manipulateLeft)
      : (isTraitor ? active.fakeSurvivorLeft : active.manipulateLeft);
    const fakeTimer = mode === 'FRIENDS' ? (mp.self.fakeSurvivorTimer || 0) : active.fakeSurvivorTimer;

    skillBtn.textContent = keyChar;
    skillBtn.classList.toggle('hidden', !skillsEnabled);
    skillBtn.classList.toggle('spent', charges <= 0);

    desktopSkillKey.textContent = keyChar;
    desktopSkillName.textContent = isTraitor ? 'FAKE SURVIVOR' : (mode === 'SOLO' ? 'SCAN TRAITOR' : 'MANIPULATE');

    if (!skillsEnabled) {
      desktopSkillBtn.classList.add('hidden');
    } else {
      desktopSkillBtn.classList.remove('hidden');
      if (isTraitor && fakeTimer > 0) {
        desktopSkillState.textContent = `ACTIVE ${fakeTimer.toFixed(1)}s`;
        desktopSkillBtn.classList.remove('spent');
      } else if (charges > 0) {
        desktopSkillState.textContent = `${charges} CHARGE`;
        desktopSkillBtn.classList.remove('spent');
      } else {
        desktopSkillState.textContent = 'DEPLETED';
        desktopSkillBtn.classList.add('spent');
      }
    }

    const w = getWeapon(loadout.weaponId);
    hudWeaponName.textContent = w.name;
    const hpPct = clamp((active.hp / active.maxHp) * 100, 0, 100);
    hudHpFill.style.width = `${hpPct}%`;
    hudHpFill.style.backgroundColor = hpPct > 50 ? '#64ffda' : (hpPct > 25 ? '#ffd166' : '#e06c75');
    hudHpText.textContent = active.alive ? `${Math.max(0, Math.ceil(active.hp))} HP` : 'SPECTATING';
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
    if (mode !== 'SOLO') return;
    const player = players[0];
    const traitor = players.find(p => p.isTraitor);
    if (!player.alive) {
      return endMatch('ELIMINATED', 'YOU WERE TAKEN OUT', 'Caught in the crossfire across Indore.', 'RETRY LEVEL', () => startSoloLevel(currentLevel));
    }
    if (!traitor || !traitor.alive) {
      if (window.HuntStorage) HuntStorage.recordLevelWin(currentLevel);
      selectedSoloLevel = currentLevel + 1;
      refreshHubUI();
      return endMatch('VICTORY', `LEVEL ${currentLevel} CLEAR`, 'You hunted down and eliminated the Traitor.', 'NEXT LEVEL', () => startSoloLevel(currentLevel + 1));
    }
  }

  function fireGun(shooter) {
    if (!shooter || !shooter.alive || shooter.fireCooldown > 0) return;
    const w = shooter.isBot ? WEAPONS[1] : getWeapon(loadout.weaponId);

    shooter.fireCooldown = shooter.isBot ? 0.95 : w.fireRate;
    shooter.muzzleTimer = 0.08;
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
    const active = players[activePlayerIndex];
    if (!active || !active.alive) return;
    if (mode === 'FRIENDS') {
      if (mp.self.fireCooldown > 0) return;
      mp.self.fireCooldown = getWeapon(loadout.weaponId).fireRate;
      dispatchMp({ type: 'player:fire', angle: active.angle });
      return;
    }
    fireGun(active);
  }

  function performSkill() {
    if (state !== 'PLAYING') return;
    if (mode === 'FRIENDS') {
      if (!mp.skills) return;
      dispatchMp({ type: 'player:skill' });
      return;
    }
    const actor = players[activePlayerIndex];
    if (!actor || !actor.alive) return;

    if (actor.isTraitor) {
      if (actor.fakeSurvivorLeft <= 0) return;
      actor.fakeSurvivorLeft -= 1;
      actor.fakeSurvivorTimer = 5.0;
      actor.nervousTimer = 0;
      playTone(520, 0.12, 'sine', 0.05);
      vibrate(30);
      triggerAlert('MASK ACTIVE · 5s FAKE SURVIVOR');
    } else {
      if (actor.manipulateLeft <= 0) return;
      actor.manipulateLeft -= 1;
      const traitor = players.find(p => p.alive && p.isTraitor);
      if (traitor) {
        const z = getZoneAt(traitor.x, traitor.y);
        traitor.nervousTimer = 5.0;
        triggerAlert(`SCAN: TRAITOR IN ${z.name}`);
      }
    }
    updateSkillIndicators();
  }

  function endMatch(eyebrow, title, message, primaryLabel, onPrimary) {
    state = 'ENDED';
    clearInputs();
    hud.classList.add('hidden');
    desktopHudBar.classList.add('hidden');
    touchControls.classList.add('hidden');
    roleScreen.classList.add('hidden');
    pauseScreen.classList.add('hidden');
    alertVignette.classList.remove('storm', 'flash');
    canvas.classList.remove('desktop-aim');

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

  function pauseGame() {
    if (state !== 'PLAYING') return;
    state = 'PAUSED';
    clearInputs();
    document.getElementById('pauseSubtitle').textContent =
      mode === 'SOLO' ? `Solo · Level ${currentLevel}` : `Play With Friends · ${players.filter(p => p.alive).length} Alive`;
    pauseScreen.classList.remove('hidden');
    updateControlsVisibility();
  }

  function resumeGame() {
    if (state !== 'PAUSED') return;
    pauseScreen.classList.add('hidden');
    state = 'PLAYING';
    lastFrameTime = performance.now();
    updateControlsVisibility();
  }

  // --- INPUT LISTENERS (Desktop Mouse Aim + Keyboard + Mobile Dual-Touch) ---
  function updateAimFromMouse() {
    const active = players[activePlayerIndex];
    if (!active || !active.alive) return;
    const w = window.innerWidth;
    const h = window.innerHeight;
    active.angle = Math.atan2(mouse.y - h / 2, mouse.x - w / 2);
  }

  canvas.addEventListener('mousemove', (e) => {
    const rect = canvas.getBoundingClientRect();
    mouse.x = e.clientX - rect.left;
    mouse.y = e.clientY - rect.top;
    mouse.overCanvas = true;
    if (!isTouchMode()) {
      mouse.active = true;
      if (state === 'PLAYING') updateAimFromMouse();
    }
  });

  canvas.addEventListener('mouseleave', () => {
    mouse.overCanvas = false;
    mouse.down = false;
  });

  canvas.addEventListener('mousedown', (e) => {
    if (e.button !== 0 || state !== 'PLAYING' || isTouchMode()) return;
    const rect = canvas.getBoundingClientRect();
    mouse.x = e.clientX - rect.left;
    mouse.y = e.clientY - rect.top;
    mouse.active = true;
    mouse.overCanvas = true;
    mouse.down = true;
    updateAimFromMouse();
    performStrike();
  });

  window.addEventListener('mouseup', () => {
    mouse.down = false;
  });

  window.addEventListener('blur', clearInputs);

  window.addEventListener('keydown', (e) => {
    const tag = (e.target && e.target.tagName) || '';
    if (tag === 'INPUT' || tag === 'SELECT' || tag === 'TEXTAREA') return;

    const k = e.key.toLowerCase();
    keys[k] = true;

    if (e.key === 'Escape') {
      if (state === 'PLAYING') { pauseGame(); return; }
      if (state === 'PAUSED' && settingsScreen.classList.contains('hidden')) { resumeGame(); return; }
    }

    if (state !== 'PLAYING') return;
    if (!roleScreen.classList.contains('hidden') && (e.code === 'Space' || e.key === 'Enter')) {
      e.preventDefault();
      roleScreen.classList.add('hidden');
      return;
    }
    if (e.code === 'Space') { e.preventDefault(); performStrike(); }
    if (k === 'm' || k === 'f') performSkill();
  });

  window.addEventListener('keyup', (e) => {
    keys[e.key.toLowerCase()] = false;
  });

  // Mobile Left Virtual Joystick
  joystickZone.addEventListener('touchstart', (e) => {
    const t = e.changedTouches[0];
    const rect = joystickZone.getBoundingClientRect();
    mouse.active = false;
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
    joystick.id = null;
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

  // Mobile Aiming: drag on FIRE button OR drag anywhere on the canvas
  let aimTouchId = null;
  let aimStartX = 0;
  let aimStartY = 0;
  let canvasAimTouchId = null;

  canvas.addEventListener('touchstart', (e) => {
    if (state !== 'PLAYING') return;
    for (const t of e.changedTouches) {
      if (canvasAimTouchId === null) {
        canvasAimTouchId = t.identifier;
        const active = players[activePlayerIndex];
        if (active) {
          active.angle = Math.atan2(t.clientY - window.innerHeight / 2, t.clientX - window.innerWidth / 2);
        }
      }
    }
  }, { passive: true });

  canvas.addEventListener('touchmove', (e) => {
    if (state !== 'PLAYING' || canvasAimTouchId === null) return;
    for (const t of e.changedTouches) {
      if (t.identifier === canvasAimTouchId) {
        e.preventDefault();
        const active = players[activePlayerIndex];
        if (active) {
          active.angle = Math.atan2(t.clientY - window.innerHeight / 2, t.clientX - window.innerWidth / 2);
        }
      }
    }
  }, { passive: false });

  canvas.addEventListener('touchend', (e) => {
    for (const t of e.changedTouches) {
      if (t.identifier === canvasAimTouchId) canvasAimTouchId = null;
    }
  });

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

  strikeBtn.addEventListener('touchend', () => { aimTouchId = null; });
  strikeBtn.addEventListener('click', (e) => {
    if (e.detail > 0 && !('ontouchstart' in window)) performStrike();
  });

  skillBtn.addEventListener('click', performSkill);
  desktopSkillBtn.addEventListener('click', performSkill);

  // --- UPDATE LOOP ---
  function update(dt) {
    if (state !== 'PLAYING') return;

    matchElapsed += dt;
    screenShake = Math.max(0, screenShake - dt * 28);

    if (deathBannerTimer > 0) {
      deathBannerTimer -= dt;
      if (deathBannerTimer <= 0) deathBanner.classList.add('hidden');
    }

    const active = players[activePlayerIndex];

    // Online Multiplayer Client Update (server owns simulation; client renders & sends input)
    if (mode === 'FRIENDS') {
      if (maxTimeLimit > 0) {
        timerDisplay.textContent = formatTime(timeRemaining);
        timerDisplay.classList.toggle('low', timeRemaining <= 15);
      } else {
        timerDisplay.textContent = '∞';
        timerDisplay.classList.remove('low');
      }

      if (active && active.alive) {
        let mx = joystick.dx;
        let my = joystick.dy;
        if (keys['w'] || keys['arrowup']) my -= 1;
        if (keys['s'] || keys['arrowdown']) my += 1;
        if (keys['a'] || keys['arrowleft']) mx -= 1;
        if (keys['d'] || keys['arrowright']) mx += 1;
        const mlen = Math.hypot(mx, my);
        const normDx = mlen > 0.05 ? mx / Math.max(mlen, 1) : 0;
        const normDy = mlen > 0.05 ? my / Math.max(mlen, 1) : 0;

        if (mlen > 0.05 && !mouse.active && aimTouchId === null && canvasAimTouchId === null) {
          active.angle = Math.atan2(normDy, normDx);
        }
        if (mouse.active && !isTouchMode()) {
          updateAimFromMouse();
          if (mouse.down && mp.self.fireCooldown <= 0) {
            performStrike();
          }
        }

        if (mp.self.fireCooldown > 0) mp.self.fireCooldown = Math.max(0, mp.self.fireCooldown - dt);

        const now = performance.now();
        const sendInterval = mp.transport === 'http' ? 85 : 55;
        const stopChanged = (normDx === 0 && normDy === 0) && (mp.lastSentDx !== 0 || mp.lastSentDy !== 0);
        const changed = stopChanged ||
          Math.abs(normDx - mp.lastSentDx) > 0.04 ||
          Math.abs(normDy - mp.lastSentDy) > 0.04 ||
          Math.abs(active.angle - mp.lastSentAngle) > 0.05;
        if (changed || now - mp.lastInputAt > sendInterval) {
          mp.lastInputAt = now;
          mp.lastSentDx = normDx;
          mp.lastSentDy = normDy;
          mp.lastSentAngle = active.angle;
          dispatchMp({ type: 'player:input', dx: normDx, dy: normDy, angle: active.angle });
        }

        const z = getZoneAt(active.x, active.y);
        zoneBadge.textContent = z.name;
        const dCenter = Math.hypot(active.x - WORLD_SIZE / 2, active.y - WORLD_SIZE / 2);
        alertVignette.classList.toggle('storm', dCenter >= safeZoneRadius - PLAYER_RADIUS - 14);
      }

      const lerpRate = Math.min(1, dt * 18);
      for (const p of players) {
        if (typeof p.targetX === 'number') {
          p.x += (p.targetX - p.x) * lerpRate;
          p.y += (p.targetY - p.y) * lerpRate;
        }
      }

      // Smoothly extrapolate projectile movement between network snapshots
      for (const b of bullets) {
        if (typeof b.vx === 'number' && typeof b.vy === 'number') {
          b.x += b.vx * dt;
          b.y += b.vy * dt;
        }
      }

      particles = particles.filter(pt => {
        pt.x += pt.vx * dt;
        pt.y += pt.vy * dt;
        pt.life -= dt;
        return pt.life > 0;
      });

      const aliveCount = players.filter(p => p.alive).length;
      aliveDisplay.textContent = `${aliveCount} ALIVE`;

      if (active) {
        const w = getWeapon(loadout.weaponId);
        const targetInRange = active.alive && players.some(p => p.alive && p.id !== active.id && dist(active, p) < w.range);
        strikeBtn.classList.toggle('ready', targetInRange);
        updateSkillIndicators();
      }
      return;
    }

    // Solo Mode Local Simulation
    if (maxTimeLimit > 0) {
      timeRemaining = Math.max(0, timeRemaining - dt);
      const progress = 1 - timeRemaining / maxTimeLimit;
      safeZoneRadius = SAFEZONE_START - (SAFEZONE_START - safeZoneTarget) * progress;
      timerDisplay.textContent = formatTime(timeRemaining);
      timerDisplay.classList.toggle('low', timeRemaining <= 15);

      if (timeRemaining <= 0) {
        return endMatch('TIME UP', 'THE TRAITOR ESCAPED', 'Time ran out across Indore.', 'RETRY', () => {
          startSoloLevel(currentLevel);
        });
      }
    } else {
      timerDisplay.textContent = '∞';
      timerDisplay.classList.remove('low');
    }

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
        if (!mouse.active && aimTouchId === null && canvasAimTouchId === null) {
          active.angle = Math.atan2(vy, vx);
        }
      }

      if (mouse.active && !isTouchMode()) {
        updateAimFromMouse();
        if (mouse.down && active.fireCooldown <= 0) {
          performStrike();
        }
      }

      const z = getZoneAt(active.x, active.y);
      zoneBadge.textContent = z.name;

      const dCenter = Math.hypot(active.x - WORLD_SIZE / 2, active.y - WORLD_SIZE / 2);
      alertVignette.classList.toggle('storm', dCenter >= safeZoneRadius - PLAYER_RADIUS - 14);
    }

    for (const p of players) {
      if (!p.alive) continue;
      enforceSafeZone(p);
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
        const levelBotSpeed = BOT_SPEED + Math.min((currentLevel - 1) * 10, 70);
        const traitorAggroDelay = Math.max(2.5, 10 - (currentLevel - 1) * 1.4);
        const traitorSeekRange = 320 + Math.min((currentLevel - 1) * 28, 160);

        p.aiWait -= dt;
        const dToCenter = Math.hypot(p.x - WORLD_SIZE / 2, p.y - WORLD_SIZE / 2);
        const dToTarget = Math.hypot(p.aiTarget.x - p.x, p.aiTarget.y - p.y);

        if (p.isTraitor && currentLevel >= 3 && p.hp < 65 && p.fakeSurvivorLeft > 0) {
          p.fakeSurvivorLeft -= 1;
          p.fakeSurvivorTimer = 5.0;
          p.nervousTimer = 0;
        }

        const prey = (p.isTraitor && matchElapsed > traitorAggroDelay)
          ? players.filter(o => o.alive && o.id !== p.id).sort((a, b) => dist(p, a) - dist(p, b))[0]
          : null;

        if (prey && currentLevel >= 2 && dist(p, prey) < traitorSeekRange * 1.35) {
          p.aiTarget = { x: prey.x, y: prey.y };
        } else if (dToCenter > safeZoneRadius - 40 || dToTarget < 24 || p.aiWait <= 0) {
          const angle = Math.random() * Math.PI * 2;
          const r = Math.random() * Math.min(Math.max(safeZoneRadius - 80, 100), 680);
          p.aiTarget = {
            x: WORLD_SIZE / 2 + Math.cos(angle) * r,
            y: WORLD_SIZE / 2 + Math.sin(angle) * r
          };
          p.aiWait = 2.5 + Math.random() * 2.5;
        }

        const ax = (p.aiTarget.x - p.x) / Math.max(dToTarget, 1);
        const ay = (p.aiTarget.y - p.y) / Math.max(dToTarget, 1);
        moveWithCollisions(p, ax * levelBotSpeed * dt, ay * levelBotSpeed * dt);
        p.angle = Math.atan2(ay, ax);

        if (prey && p.fireCooldown <= 0 && dist(p, prey) < traitorSeekRange) {
          p.angle = Math.atan2(prey.y - p.y, prey.x - p.x);
          fireGun(p);
        }
      }
    }

    const nextBullets = [];
    for (const b of bullets) {
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.life -= dt;

      if (b.life <= 0 || b.x < 40 || b.x > WORLD_SIZE - 40 || b.y < 40 || b.y > WORLD_SIZE - 40) continue;

      if (Math.hypot(b.x - WORLD_SIZE / 2, b.y - WORLD_SIZE / 2) >= safeZoneRadius) {
        spawnParticles(b.x, b.y, '#e06c75', 3, 90);
        continue;
      }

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
      updateSkillIndicators();
    }
  }

  // --- UPGRADED TACTICAL OPERATOR ---
  function drawCharacter(p, isActive) {
    const w = getWeapon(p.weaponId || (isActive ? loadout.weaponId : 'rifle'));
    const baseArmor = p.armorColor || (isActive ? loadout.armorColor : '#26364f');
    const armorFill = p.hitFlash > 0 ? '#e06c75' : baseArmor;
    const isNervous = mode === 'FRIENDS' ? Boolean(p.isNervous) : (p.isTraitor && p.nervousTimer > 0 && p.fakeSurvivorTimer <= 0);
    const visorFill = isNervous
      ? '#e06c75'
      : (p.visorColor || (isActive ? loadout.visorColor : '#8892b0'));
    const stride = Math.sin(p.pulsePhase * 2.2) * 3.5;

    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(p.angle);

    ctx.fillStyle = 'rgba(2, 8, 18, 0.58)';
    ctx.beginPath();
    ctx.ellipse(-3, 6, 20, 16, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#0b1220';
    ctx.beginPath();
    ctx.roundRect(-5 + stride, -12, 10, 5.5, 2);
    ctx.roundRect(-5 - stride, 6.5, 10, 5.5, 2);
    ctx.fill();

    ctx.fillStyle = '#182235';
    ctx.strokeStyle = 'rgba(204, 214, 246, 0.28)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.roundRect(-17, -10, 10, 20, 3);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#2d3b55';
    ctx.fillRect(-15, -6, 6, 4);
    ctx.fillRect(-15, 2, 6, 4);

    ctx.fillStyle = armorFill;
    ctx.strokeStyle = isActive ? '#e6f1ff' : '#8892b0';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.roundRect(-8, -15, 15, 30, 6);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = 'rgba(255, 255, 255, 0.08)';
    ctx.fillRect(-6, -14, 10, 6);
    ctx.fillRect(-6, 8, 10, 6);

    ctx.fillStyle = armorFill;
    ctx.beginPath();
    ctx.roundRect(1, -13, 12, 5.5, 2.5);
    ctx.roundRect(2, 6.5, 14, 5.5, 2.5);
    ctx.fill();

    ctx.fillStyle = '#1e293b';
    ctx.beginPath();
    ctx.arc(13, -7.5, 3.2, 0, Math.PI * 2);
    ctx.arc(15, 7, 3.2, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#0f172a';
    ctx.fillRect(-3, 2, 10, 4.5);
    ctx.fillStyle = '#334155';
    ctx.fillRect(6, 1.5, 13, 5.5);
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(11, 7, 4, 3);
    ctx.fillStyle = '#cbd5e1';
    ctx.fillRect(9, 2.5, 8, 2.2);
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(19, 3, w.barrel - 8, 3);
    ctx.fillStyle = '#64748b';
    ctx.fillRect(19 + (w.barrel - 10), 2.5, 3, 4);

    if (p.muzzleTimer > 0) {
      const tip = 19 + (w.barrel - 8);
      ctx.fillStyle = '#ffd166';
      ctx.beginPath();
      ctx.moveTo(tip, 4.5);
      ctx.lineTo(tip + 15, -3);
      ctx.lineTo(tip + 9, 4.5);
      ctx.lineTo(tip + 15, 12);
      ctx.closePath();
      ctx.fill();
    }

    if (isActive) {
      const tip = 19 + (w.barrel - 8);
      const sightLen = Math.min(w.range - 20, 220);
      ctx.strokeStyle = 'rgba(100, 255, 218, 0.34)';
      ctx.lineWidth = 1.2;
      ctx.setLineDash([6, 6]);
      ctx.beginPath();
      ctx.moveTo(tip, 4.5);
      ctx.lineTo(tip + sightLen, 4.5);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    const helmGrad = ctx.createRadialGradient(-2, -2, 2, 0, 0, 10);
    helmGrad.addColorStop(0, p.hitFlash > 0 ? '#ffb3ba' : (isActive ? '#f1f5f9' : '#b8c4dc'));
    helmGrad.addColorStop(1, p.hitFlash > 0 ? '#e06c75' : (isActive ? '#64748b' : '#475569'));
    ctx.fillStyle = helmGrad;
    ctx.beginPath();
    ctx.arc(0, 0, 9.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 1.4;
    ctx.stroke();

    ctx.fillStyle = visorFill;
    ctx.shadowColor = visorFill;
    ctx.shadowBlur = 8;
    ctx.beginPath();
    ctx.roundRect(4.5, -5.5, 5.2, 11, 2);
    ctx.fill();
    ctx.shadowBlur = 0;

    ctx.fillStyle = '#0f172a';
    ctx.fillRect(6.5, -2, 3.5, 4);

    ctx.restore();
  }

  function drawDesktopReticle(camX, camY) {
    if (state !== 'PLAYING' || !mouse.active || !mouse.overCanvas || isTouchMode()) return;
    const active = players[activePlayerIndex];
    if (!active || !active.alive) return;

    const worldX = camX + mouse.x;
    const worldY = camY + mouse.y;
    const onTarget = players.some(p => p.alive && p.id !== active.id && Math.hypot(p.x - worldX, p.y - worldY) <= PLAYER_RADIUS + 14);
    const recoilGap = active.fireCooldown > 0 ? 11 : 7;
    const color = onTarget ? '#e06c75' : '#64ffda';

    ctx.save();
    ctx.translate(mouse.x, mouse.y);
    ctx.strokeStyle = color;
    ctx.lineWidth = 1.6;

    ctx.beginPath();
    ctx.arc(0, 0, recoilGap + 5, 0, Math.PI * 2);
    ctx.stroke();

    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      ctx.beginPath();
      ctx.moveTo(dx * (recoilGap - 1), dy * (recoilGap - 1));
      ctx.lineTo(dx * (recoilGap + 9), dy * (recoilGap + 9));
      ctx.stroke();
    }

    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(0, 0, 2.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // --- MAP RENDERER ---
  function draw() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    ctx.fillStyle = '#071324';
    ctx.fillRect(0, 0, w, h);

    const active = players[activePlayerIndex] || { x: WORLD_SIZE / 2, y: WORLD_SIZE / 2 };
    const sx = (Math.random() - 0.5) * screenShake;
    const sy = (Math.random() - 0.5) * screenShake;
    const baseCamX = active.x - w / 2;
    const baseCamY = active.y - h / 2;
    const camX = baseCamX + sx;
    const camY = baseCamY + sy;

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

    // Trees & Foliage
    const trees = [
      { x: 250, y: 1520, r: 18 }, { x: 310, y: 1740, r: 22 }, { x: 540, y: 1540, r: 19 },
      { x: 560, y: 1720, r: 16 }, { x: 1430, y: 1530, r: 20 }, { x: 1730, y: 1540, r: 18 },
      { x: 1440, y: 1750, r: 17 }, { x: 1720, y: 1730, r: 21 }, { x: 860, y: 250, r: 16 },
      { x: 1120, y: 255, r: 17 }, { x: 870, y: 460, r: 15 }, { x: 1130, y: 455, r: 16 }
    ];
    for (const tr of trees) {
      ctx.fillStyle = 'rgba(2, 8, 18, 0.45)';
      ctx.beginPath(); ctx.arc(tr.x + 5, tr.y + 6, tr.r, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#1b4332';
      ctx.beginPath(); ctx.arc(tr.x, tr.y, tr.r, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#2d6a4f';
      ctx.beginPath(); ctx.arc(tr.x - 3, tr.y - 3, tr.r * 0.65, 0, Math.PI * 2); ctx.fill();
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

    // Zebra Crosswalks
    ctx.fillStyle = 'rgba(204, 214, 246, 0.28)';
    for (const pt of intersections) {
      for (let s = -14; s <= 14; s += 7) {
        ctx.fillRect(pt.x + s - 2, pt.y - 52, 4, 14);
        ctx.fillRect(pt.x + s - 2, pt.y + 38, 4, 14);
        ctx.fillRect(pt.x - 52, pt.y + s - 2, 14, 4);
        ctx.fillRect(pt.x + 38, pt.y + s - 2, 14, 4);
      }
    }

    // Warm Streetlight Glows
    for (let lx = 240; lx <= 1760; lx += 220) {
      for (const ly of [612, 668, 1332, 1388]) {
        const lg = ctx.createRadialGradient(lx, ly, 2, lx, ly, 36);
        lg.addColorStop(0, 'rgba(255, 209, 102, 0.16)');
        lg.addColorStop(1, 'rgba(255, 209, 102, 0)');
        ctx.fillStyle = lg;
        ctx.beginPath(); ctx.arc(lx, ly, 36, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = 'rgba(255, 209, 102, 0.6)';
        ctx.beginPath(); ctx.arc(lx, ly, 2.2, 0, Math.PI * 2); ctx.fill();
      }
    }

    // Railway Tracks at Indore Junction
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

    // Detailed Building Rooftops + Props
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

      ctx.fillStyle = '#253958';
      ctx.fillRect(o.x + 20, o.y + 18, 22, 16);
      ctx.strokeStyle = 'rgba(204, 214, 246, 0.28)';
      ctx.strokeRect(o.x + 20, o.y + 18, 22, 16);

      if (o.w > 100 && o.h > 80) {
        ctx.fillStyle = '#1f3352';
        ctx.beginPath(); ctx.arc(o.x + o.w - 28, o.y + 28, 11, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = 'rgba(204, 214, 246, 0.25)';
        ctx.stroke();
      }

      if (o.w >= 140) {
        ctx.fillStyle = 'rgba(100, 255, 218, 0.08)';
        ctx.strokeStyle = 'rgba(100, 255, 218, 0.28)';
        ctx.fillRect(o.x + o.w / 2 - 20, o.y + o.h / 2 - 12, 40, 24);
        ctx.strokeRect(o.x + o.w / 2 - 20, o.y + o.h / 2 - 12, 40, 24);
      }
    }

    // Locked Region Outside Boundary
    ctx.save();
    ctx.fillStyle = 'rgba(4, 10, 22, 0.52)';
    ctx.beginPath();
    ctx.rect(0, 0, WORLD_SIZE, WORLD_SIZE);
    ctx.arc(WORLD_SIZE / 2, WORLD_SIZE / 2, safeZoneRadius, 0, Math.PI * 2, true);
    ctx.fill('evenodd');
    ctx.restore();

    ctx.strokeStyle = 'rgba(224, 108, 117, 0.72)';
    ctx.lineWidth = 3.5;
    ctx.setLineDash([14, 8]);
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
      const isNervous = mode === 'FRIENDS' ? Boolean(p.isNervous) : (p.nervousTimer > 0 && p.fakeSurvivorTimer <= 0);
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

      const fakeRem = mode === 'FRIENDS' ? (isActive ? (mp.self.fakeSurvivorTimer || 0) : 0) : p.fakeSurvivorTimer;
      if (fakeRem > 0 && isActive) {
        ctx.strokeStyle = '#64ffda';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(p.x, p.y, PLAYER_RADIUS + 8, -Math.PI / 2, -Math.PI / 2 + (fakeRem / 5) * Math.PI * 2);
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

    if (state === 'PLAYING' || state === 'PAUSED') {
      drawMinimap(w);
      drawDesktopReticle(baseCamX, baseCamY);
    }
  }

  function drawMinimap(screenW) {
    const hudH = hud ? hud.getBoundingClientRect().height : 56;
    const r = clamp(screenW * 0.11, 40, 56);
    const cx = screenW - r - 14;
    const cy = r + hudH + 8;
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

  // --- OPERATORS (CHARACTER ROSTER + REALISTIC LOBBY RENDER) ---
  const CHARACTERS = [
    { id: 'vanguard', name: 'VANGUARD', tag: 'RECON', armor: '#2d4a7a', visor: '#64ffda', skin: '#d9a982', pants: '#27303f', style: 'helmet' },
    { id: 'spectre', name: 'SPECTRE', tag: 'STEALTH', armor: '#2b2f3a', visor: '#a8dadc', skin: '#8d5a3b', pants: '#161a22', style: 'hood' },
    { id: 'warden', name: 'WARDEN', tag: 'HEAVY', armor: '#4c4632', visor: '#ffd166', skin: '#c68e65', pants: '#3a3a2a', style: 'cap' },
    { id: 'nova', name: 'NOVA', tag: 'SCOUT', armor: '#1f4e4b', visor: '#f4a261', skin: '#e8b996', pants: '#1f2f33', style: 'beanie' }
  ];

  function getCharacter(id) {
    return CHARACTERS.find(c => c.id === id) || CHARACTERS[0];
  }

  function shade(hex, a) {
    const n = parseInt(hex.slice(1), 16);
    const f = v => Math.max(0, Math.min(255, v + a));
    return `rgb(${f(n >> 16)},${f((n >> 8) & 255)},${f(n & 255)})`;
  }

  function lin(c, x0, y0, x1, y1, stops) {
    const g = c.createLinearGradient(x0, y0, x1, y1);
    stops.forEach(([o, col]) => g.addColorStop(o, col));
    return g;
  }

  function rr(c, x, y, w, h, r) {
    c.beginPath();
    c.roundRect(x, y, w, h, r);
  }

  function drawWeaponArt(c, id, visor) {
    const L = { pistol: 36, smg: 64, rifle: 86, shotgun: 90 }[id] || 80;
    if (id === 'pistol') {
      c.fillStyle = lin(c, 0, -9, 0, 3, [[0, '#4a5568'], [1, '#161b24']]);
      rr(c, -6, -9, L - 4, 12, 3); c.fill();
      c.fillStyle = '#10141c';
      rr(c, -4, 2, 11, 22, 3); c.fill();
      return;
    }
    c.fillStyle = '#1a2130'; rr(c, -50, -6, 28, 14, 3); c.fill();
    c.fillStyle = lin(c, 0, -9, 0, 8, [[0, '#556074'], [1, '#141922']]);
    rr(c, -24, -9, L - 8, 17, 3); c.fill();
    c.fillStyle = '#0a0d13'; rr(c, L - 34, -5, 40, 6, 2); c.fill();
    c.fillStyle = '#10141c'; rr(c, -6, 6, 13, id === 'smg' ? 30 : 24, 3); c.fill();
    if (id === 'rifle') {
      c.fillStyle = '#1a2130'; rr(c, -4, -19, 28, 10, 4); c.fill();
      c.fillStyle = visor; c.shadowColor = visor; c.shadowBlur = 8;
      c.beginPath(); c.arc(24, -14, 3.6, 0, Math.PI * 2); c.fill();
      c.shadowBlur = 0;
    }
    if (id === 'shotgun') { c.fillStyle = '#2a3345'; rr(c, 22, 6, 30, 9, 4); c.fill(); }
    c.fillStyle = 'rgba(255,255,255,.2)'; rr(c, -20, -8, L - 18, 2, 1); c.fill();
  }

  function drawOperator(c, ch, armor, visor, weaponId, t) {
    const bob = Math.sin(t * 1.9) * 1.6;
    const dark = shade(armor, -40), lite = shade(armor, 38);
    c.lineJoin = 'round';
    c.lineCap = 'round';

    c.fillStyle = 'rgba(0,0,0,.5)';
    c.beginPath(); c.ellipse(0, 3, 62, 10, 0, 0, Math.PI * 2); c.fill();

    for (const s of [-1, 1]) {
      const x = s < 0 ? -30 : 2;
      c.fillStyle = lin(c, x, 0, x + 28, 0, [[0, shade(ch.pants, 24)], [1, shade(ch.pants, -14)]]);
      rr(c, x, -162, 28, 144, 9); c.fill();
      c.fillStyle = dark; rr(c, x + 3, -102, 22, 26, 7); c.fill();
      c.strokeStyle = 'rgba(255,255,255,.14)'; c.lineWidth = 1; c.stroke();
      c.fillStyle = lin(c, 0, -26, 0, 0, [[0, '#2a2f3a'], [1, '#0d1016']]);
      rr(c, s < 0 ? -35 : 1, -26, 34, 26, 8); c.fill();
      c.fillStyle = 'rgba(255,255,255,.13)'; rr(c, s < 0 ? -31 : 5, -24, 22, 3, 2); c.fill();
    }
    c.fillStyle = '#10141c'; rr(c, -35, -170, 70, 15, 5); c.fill();
    c.fillStyle = visor; c.globalAlpha = 0.85; rr(c, -5, -167, 10, 9, 2); c.fill(); c.globalAlpha = 1;

    c.save();
    c.translate(0, bob);

    c.fillStyle = lin(c, -46, 0, 46, 0, [[0, shade(ch.pants, 12)], [0.5, shade(ch.pants, 34)], [1, shade(ch.pants, 4)]]);
    c.beginPath(); c.moveTo(-46, -262); c.quadraticCurveTo(0, -278, 46, -262); c.lineTo(34, -160); c.lineTo(-34, -160); c.closePath(); c.fill();

    c.fillStyle = lin(c, -40, -262, 40, -166, [[0, lite], [1, dark]]);
    c.strokeStyle = 'rgba(230,241,255,.38)'; c.lineWidth = 1.5;
    c.beginPath(); c.moveTo(-39, -258); c.quadraticCurveTo(0, -272, 39, -258); c.lineTo(33, -168); c.lineTo(-33, -168); c.closePath(); c.fill(); c.stroke();

    c.fillStyle = 'rgba(0,0,0,.24)'; rr(c, -25, -246, 50, 46, 8); c.fill();
    c.strokeStyle = 'rgba(255,255,255,.15)'; c.stroke();
    c.fillStyle = visor; c.globalAlpha = 0.85; rr(c, -25, -251, 50, 3, 1.5); c.fill(); c.globalAlpha = 1;
    for (let i = -1; i <= 1; i++) {
      c.fillStyle = dark; rr(c, i * 17 - 7, -194, 14, 24, 3); c.fill();
      c.strokeStyle = 'rgba(255,255,255,.2)'; c.lineWidth = 1; c.stroke();
    }

    const front = weaponId === 'pistol' ? [14, -196] : [38, -192];
    const rear = [-8, -190];
    c.save(); c.translate(-6, -196); c.rotate(0.12); drawWeaponArt(c, weaponId, visor); c.restore();
    const limb = (pts, w, col) => {
      c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.moveTo(pts[0][0], pts[0][1]);
      for (let i = 1; i < pts.length; i++) c.lineTo(pts[i][0], pts[i][1]);
      c.stroke();
    };
    const sleeve = shade(ch.pants, 20);
    limb([[-46, -254], [-61, -214], rear], 17, sleeve);
    limb([[46, -254], [63, -216], front], 17, sleeve);
    limb([[-61, -214], rear], 11, shade(armor, -6));
    limb([[63, -216], front], 11, shade(armor, -6));
    for (const h of [rear, front]) {
      c.fillStyle = lin(c, h[0] - 8, h[1] - 8, h[0] + 8, h[1] + 8, [[0, '#2f3746'], [1, '#0b0e14']]);
      c.beginPath(); c.arc(h[0], h[1], 8.5, 0, Math.PI * 2); c.fill();
    }
    for (const s of [-1, 1]) {
      c.fillStyle = lin(c, s * 46 - 15, -272, s * 46 + 15, -240, [[0, lite], [1, dark]]);
      c.strokeStyle = 'rgba(255,255,255,.28)'; c.lineWidth = 1.2;
      c.beginPath(); c.arc(s * 46, -256, 15, 0, Math.PI * 2); c.fill(); c.stroke();
    }

    c.fillStyle = shade(ch.skin, -34); rr(c, -9, -294, 18, 20, 5); c.fill();
    if (ch.style === 'hood') {
      c.fillStyle = lin(c, -30, 0, 30, 0, [[0, shade(ch.pants, 10)], [1, shade(ch.pants, -6)]]);
      c.beginPath(); c.ellipse(0, -302, 30, 34, 0, 0, Math.PI * 2); c.fill();
    }
    const hg = c.createRadialGradient(-7, -310, 4, 0, -302, 30);
    hg.addColorStop(0, shade(ch.skin, 26)); hg.addColorStop(1, shade(ch.skin, -40));
    c.fillStyle = hg;
    c.beginPath(); c.ellipse(0, -304, 20, 25, 0, 0, Math.PI * 2); c.fill();
    c.fillStyle = shade(ch.skin, -22);
    c.beginPath(); c.ellipse(-20, -302, 4, 7, 0, 0, Math.PI * 2); c.ellipse(20, -302, 4, 7, 0, 0, Math.PI * 2); c.fill();
    c.fillStyle = 'rgba(0,0,0,.14)';
    c.beginPath(); c.ellipse(0, -290, 17, 10, 0, 0, Math.PI); c.fill();
    c.strokeStyle = 'rgba(0,0,0,.28)'; c.lineWidth = 2;
    c.beginPath(); c.moveTo(-7, -283); c.quadraticCurveTo(0, -280, 7, -283); c.stroke();
    c.beginPath(); c.moveTo(0, -300); c.lineTo(-2, -291); c.lineTo(2, -290); c.stroke();

    c.fillStyle = '#0b0f16'; rr(c, -23, -315, 46, 16, 7); c.fill();
    c.fillStyle = lin(c, -20, 0, 20, 0, [[0, visor], [1, shade(visor, -70)]]);
    c.shadowColor = visor; c.shadowBlur = 14;
    rr(c, -19, -313, 38, 12, 5); c.fill();
    c.shadowBlur = 0;
    c.fillStyle = 'rgba(255,255,255,.4)'; rr(c, -15, -312, 13, 3, 2); c.fill();

    const domeFill = lin(c, -25, -340, 25, -306, [[0, lite], [1, dark]]);
    if (ch.style === 'helmet' || ch.style === 'cap') {
      c.fillStyle = domeFill; c.strokeStyle = 'rgba(255,255,255,.3)'; c.lineWidth = 1.2;
      c.beginPath(); c.ellipse(0, -312, 25, 27, 0, Math.PI, 0); c.closePath(); c.fill(); c.stroke();
      c.fillStyle = 'rgba(255,255,255,.22)'; rr(c, -4, -338, 8, 14, 3); c.fill();
      if (ch.style === 'helmet') { c.fillStyle = dark; rr(c, -25, -322, 50, 8, 3); c.fill(); }
      else { c.fillStyle = dark; c.beginPath(); c.ellipse(0, -318, 30, 6, 0, 0, Math.PI * 2); c.fill(); }
    } else if (ch.style === 'beanie') {
      c.fillStyle = '#3a2418'; c.beginPath(); c.ellipse(-22, -294, 5, 13, 0, 0, Math.PI * 2); c.ellipse(22, -294, 5, 13, 0, 0, Math.PI * 2); c.fill();
      c.fillStyle = domeFill; c.beginPath(); c.ellipse(0, -314, 25, 24, 0, Math.PI, 0); c.closePath(); c.fill();
      c.fillStyle = lite; rr(c, -25, -324, 50, 11, 5); c.fill();
      c.strokeStyle = 'rgba(0,0,0,.18)'; c.lineWidth = 1;
      for (let x = -20; x <= 20; x += 6) { c.beginPath(); c.moveTo(x, -323); c.lineTo(x, -314); c.stroke(); }
    } else {
      c.fillStyle = domeFill; c.beginPath(); c.ellipse(0, -314, 28, 26, 0, Math.PI, 0); c.closePath(); c.fill();
    }
    c.restore();
  }

  function paintScene(c, w, h, ch, armor, visor, weaponId, t, mini) {
    c.clearRect(0, 0, w, h);
    const cx = w / 2, feet = h * 0.93, s = (h * 0.86) / 345;
    const g = c.createRadialGradient(cx, h * 0.5, 10, cx, h * 0.5, Math.min(w * 0.5, h * 0.62));
    g.addColorStop(0, 'rgba(100,255,218,.18)'); g.addColorStop(1, 'rgba(10,25,47,0)');
    c.fillStyle = g; c.fillRect(0, 0, w, h);

    const pg = c.createRadialGradient(cx, feet, 2, cx, feet, w * 0.36);
    pg.addColorStop(0, 'rgba(100,255,218,.24)'); pg.addColorStop(1, 'rgba(100,255,218,0)');
    c.fillStyle = pg; c.beginPath(); c.ellipse(cx, feet, w * 0.36, w * 0.09, 0, 0, Math.PI * 2); c.fill();
    c.strokeStyle = 'rgba(100,255,218,.45)'; c.lineWidth = 2;
    c.beginPath(); c.ellipse(cx, feet, w * 0.36, w * 0.09, 0, 0, Math.PI * 2); c.stroke();
    c.strokeStyle = 'rgba(204,214,246,.22)'; c.setLineDash([8, 6]);
    c.beginPath(); c.ellipse(cx, feet, w * 0.46, w * 0.12, 0, 0, Math.PI * 2); c.stroke();
    c.setLineDash([]);
    if (!mini) {
      const p = (t * 0.6) % 1;
      c.strokeStyle = `rgba(100,255,218,${0.5 * (1 - p)})`;
      c.beginPath(); c.ellipse(cx, feet, w * (0.2 + 0.3 * p), w * (0.05 + 0.08 * p), 0, 0, Math.PI * 2); c.stroke();
    }

    c.save();
    c.translate(cx, feet);
    c.scale(s, s);
    drawOperator(c, ch, armor, visor, weaponId, t);
    c.restore();
  }

  // --- LIVE LOBBY CHARACTER PREVIEW ---
  const previewCanvas = document.getElementById('characterPreview');
  const pCtx = previewCanvas ? previewCanvas.getContext('2d') : null;

  function drawCharacterPreview(t) {
    if (!pCtx || !previewCanvas) return;
    t = typeof t === 'number' ? t : performance.now() / 1000;
    const ch = getCharacter(loadout.charId);
    const weapon = getWeapon(loadout.weaponId);
    const labelEl = document.getElementById('equippedWeaponLabel');
    if (labelEl && labelEl.textContent !== weapon.name) labelEl.textContent = weapon.name;
    const charLbl = document.getElementById('equippedCharLabel');
    const txt = `${ch.name} · ${ch.tag}`;
    if (charLbl && charLbl.textContent !== txt) charLbl.textContent = txt;
    const cap = document.querySelector('.preview-caption');
    if (cap && cap.textContent !== txt) cap.textContent = txt;
    paintScene(pCtx, previewCanvas.width, previewCanvas.height, ch, loadout.armorColor, loadout.visorColor, loadout.weaponId, t, false);
  }

  (function previewLoop() {
    if (state !== 'PLAYING' && !startScreen.classList.contains('hidden')) drawCharacterPreview();
    requestAnimationFrame(previewLoop);
  })();

  function renderCharacters() {
    const list = document.getElementById('characterList');
    list.innerHTML = '';
    CHARACTERS.forEach(ch => {
      const card = document.createElement('button');
      card.className = `char-card ${loadout.charId === ch.id ? 'selected' : ''}`;
      card.innerHTML = `<canvas width="120" height="160"></canvas><div class="char-name">${ch.name}</div><div class="char-tag">${ch.tag}</div>`;
      card.onclick = () => {
        loadout.charId = ch.id;
        loadout.armorColor = ch.armor;
        loadout.visorColor = ch.visor;
        renderCharacters();
        drawCharacterPreview();
      };
      list.appendChild(card);
      paintScene(card.querySelector('canvas').getContext('2d'), 120, 160, ch, ch.armor, ch.visor, loadout.weaponId, 0, true);
    });
  }

  document.getElementById('characterBtn')?.addEventListener('click', () => {
    renderCharacters();
    document.getElementById('characterScreen')?.classList.remove('hidden');
  });

  document.getElementById('closeCharacterBtn')?.addEventListener('click', () => {
    if (window.HuntStorage) HuntStorage.updateLoadout(loadout);
    drawCharacterPreview();
    document.getElementById('characterScreen')?.classList.add('hidden');
  });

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

  function syncSoundButtons() {
    const icon = settings.sound ? '🔊' : '🔇';
    const muteBtn = document.getElementById('muteBtn');
    const hubMuteBtn = document.getElementById('hubMuteBtn');
    if (muteBtn) muteBtn.textContent = icon;
    if (hubMuteBtn) hubMuteBtn.textContent = icon;
  }

  function updateLevelStepper() {
    const p = window.HuntStorage ? HuntStorage.getSafeProfile() : null;
    const maxLvl = p ? p.unlockedLevel : 1;
    selectedSoloLevel = clamp(selectedSoloLevel || maxLvl, 1, maxLvl);
    document.getElementById('continueBadge').textContent = `LVL ${selectedSoloLevel}`;
    document.getElementById('prevLevelBtn').disabled = selectedSoloLevel <= 1;
    document.getElementById('nextLevelBtn').disabled = selectedSoloLevel >= maxLvl;
  }

  function refreshHubUI() {
    const p = window.HuntStorage ? HuntStorage.getSafeProfile() : null;
    document.getElementById('profileName').textContent = p ? p.name : 'Guest';
    document.getElementById('avatarDot').textContent = p ? p.name[0].toUpperCase() : 'G';
    if (p && p.settings) settings = { ...settings, ...p.settings };
    if (p && p.loadout) loadout = { ...loadout, ...p.loadout };

    const maxLvl = p ? p.unlockedLevel : 1;
    selectedSoloLevel = selectedSoloLevel === null ? maxLvl : clamp(selectedSoloLevel, 1, maxLvl);
    updateLevelStepper();

    document.getElementById('statWins').textContent = p ? String(p.wins) : '0';
    document.getElementById('statXp').textContent = p ? String(p.xp) : '0';
    document.getElementById('statMaxLvl').textContent = String(maxLvl);

    const tasks = p ? p.dailyTasks : [];
    const doneCount = tasks.filter(t => t.done).length;
    document.getElementById('tasksSummaryLabel').textContent = `${doneCount}/3 COMPLETED`;

    document.getElementById('optSound').checked = settings.sound;
    document.getElementById('optVibrate').checked = settings.vibrate;
    document.getElementById('optContrast').checked = settings.contrast;
    document.getElementById('optForceTouch').checked = settings.forceTouch;
    syncSoundButtons();
    drawCharacterPreview();
  }

  document.getElementById('prevLevelBtn')?.addEventListener('click', () => {
    selectedSoloLevel = Math.max(1, selectedSoloLevel - 1);
    updateLevelStepper();
  });

  document.getElementById('nextLevelBtn')?.addEventListener('click', () => {
    const p = window.HuntStorage ? HuntStorage.getSafeProfile() : null;
    const maxLvl = p ? p.unlockedLevel : 1;
    selectedSoloLevel = Math.min(maxLvl, selectedSoloLevel + 1);
    updateLevelStepper();
  });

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
    startSoloLevel(selectedSoloLevel);
  });

  document.getElementById('friendsModeBtn').addEventListener('click', () => {
    startScreen.classList.add('hidden');
    showFriendsError('');
    const p = window.HuntStorage ? HuntStorage.getSafeProfile() : null;
    const nameInput = document.getElementById('mpPlayerName');
    if (nameInput && !nameInput.value.trim()) {
      nameInput.value = p ? p.name : 'Player';
    }
    hostScreen.classList.remove('hidden');
    ensureSocket(() => dispatchMp({ type: 'room:list' }));
  });

  document.getElementById('tabHostBtn')?.addEventListener('click', () => {
    document.getElementById('tabHostBtn').classList.add('active');
    document.getElementById('tabJoinBtn').classList.remove('active');
    document.getElementById('hostTabPane').classList.remove('hidden');
    document.getElementById('joinTabPane').classList.add('hidden');
    showFriendsError('');
  });

  document.getElementById('tabJoinBtn')?.addEventListener('click', () => {
    document.getElementById('tabJoinBtn').classList.add('active');
    document.getElementById('tabHostBtn').classList.remove('active');
    document.getElementById('joinTabPane').classList.remove('hidden');
    document.getElementById('hostTabPane').classList.add('hidden');
    showFriendsError('');
    ensureSocket(() => dispatchMp({ type: 'room:list' }));
  });

  document.getElementById('refreshRoomsBtn')?.addEventListener('click', () => {
    ensureSocket(() => dispatchMp({ type: 'room:list' }));
  });

  document.getElementById('joinCodeBtn')?.addEventListener('click', () => {
    joinRoomByCode(document.getElementById('joinCodeInput').value);
  });

  document.getElementById('backFromHostBtn').addEventListener('click', () => {
    stopHttpPolling();
    hostScreen.classList.add('hidden');
    startScreen.classList.remove('hidden');
  });

  document.getElementById('createMatchBtn').addEventListener('click', createMultiplayerRoom);

  document.getElementById('copyRoomCodeBtn')?.addEventListener('click', async () => {
    if (!mp.room) return;
    try {
      await navigator.clipboard.writeText(mp.room.code);
      const btn = document.getElementById('copyRoomCodeBtn');
      btn.textContent = 'COPIED';
      setTimeout(() => { btn.textContent = 'COPY'; }, 1400);
    } catch {}
  });

  document.getElementById('startRoomMatchBtn')?.addEventListener('click', () => {
    showRoomError('');
    dispatchMp({ type: 'room:start' });
  });

  document.getElementById('leaveRoomBtn')?.addEventListener('click', () => {
    dispatchMp({ type: 'room:leave' });
    stopHttpPolling();
    mp.room = null;
    roomScreen.classList.add('hidden');
    hostScreen.classList.remove('hidden');
    ensureSocket(() => dispatchMp({ type: 'room:list' }));
  });

  document.getElementById('deployMatchBtn')?.addEventListener('click', () => {
    clearTimeout(mp.roleBannerTimer);
    roleScreen.classList.add('hidden');
  });

  function toggleSoundSetting() {
    settings.sound = !settings.sound;
    syncSoundButtons();
    document.getElementById('optSound').checked = settings.sound;
    if (window.HuntStorage) HuntStorage.updateSettings({ sound: settings.sound });
  }

  document.getElementById('muteBtn').addEventListener('click', toggleSoundSetting);
  document.getElementById('hubMuteBtn')?.addEventListener('click', toggleSoundSetting);

  document.getElementById('pauseBtn').addEventListener('click', pauseGame);
  document.getElementById('resumeMatchBtn')?.addEventListener('click', resumeGame);
  document.getElementById('restartMatchBtn')?.addEventListener('click', () => {
    pauseScreen.classList.add('hidden');
    if (mode === 'SOLO') {
      startSoloLevel(currentLevel);
    } else {
      dispatchMp({ type: 'room:leave' });
      stopHttpPolling();
      mp.room = null;
      hud.classList.add('hidden');
      desktopHudBar.classList.add('hidden');
      touchControls.classList.add('hidden');
      state = 'MENU';
      hostScreen.classList.remove('hidden');
    }
  });
  document.getElementById('pauseSettingsBtn')?.addEventListener('click', () => {
    settingsScreen.classList.remove('hidden');
  });
  document.getElementById('exitToMenuBtn')?.addEventListener('click', () => {
    if (mode === 'FRIENDS') {
      dispatchMp({ type: 'room:leave' });
      stopHttpPolling();
      mp.room = null;
    }
    state = 'MENU';
    clearInputs();
    pauseScreen.classList.add('hidden');
    roleScreen.classList.add('hidden');
    hud.classList.add('hidden');
    desktopHudBar.classList.add('hidden');
    touchControls.classList.add('hidden');
    alertVignette.classList.remove('storm', 'flash');
    canvas.classList.remove('desktop-aim');
    startScreen.classList.remove('hidden');
    refreshHubUI();
  });

  document.getElementById('endMenuBtn').addEventListener('click', () => {
    if (mode === 'FRIENDS') {
      dispatchMp({ type: 'room:leave' });
      stopHttpPolling();
      mp.room = null;
    }
    endScreen.classList.add('hidden');
    startScreen.classList.remove('hidden');
    refreshHubUI();
  });

  // --- PROFILE MODAL WITH INLINE PIN ---
  function renderProfileList() {
    const listEl = document.getElementById('savedProfilesList');
    const pinBox = document.getElementById('pinPromptBox');
    const errEl = document.getElementById('profileError');
    pinBox.classList.add('hidden');
    errEl.classList.add('hidden');
    pendingUnlockProfile = null;
    listEl.innerHTML = '';

    if (!window.HuntStorage) return;
    const active = HuntStorage.getSafeProfile();
    const list = HuntStorage.listProfiles();

    list.forEach(prof => {
      const btn = document.createElement('button');
      const isCurrent = active && !active.isGuest && active.id === prof.id;
      btn.className = `task-item ${isCurrent ? 'active-prof' : ''}`;
      const profNameSpan = document.createElement('span');
      profNameSpan.textContent = `${String(prof.name || 'Player')} ${prof.hasPin ? '🔒' : ''}`;
      const profTagSpan = document.createElement('span');
      profTagSpan.className = 'task-reward';
      profTagSpan.textContent = isCurrent ? 'ACTIVE' : 'SWITCH';
      btn.appendChild(profNameSpan);
      btn.appendChild(profTagSpan);
      btn.onclick = async () => {
        errEl.classList.add('hidden');
        if (prof.hasPin) {
          pendingUnlockProfile = prof;
          document.getElementById('pinPromptLabel').textContent = `ENTER 4-DIGIT PIN FOR ${prof.name.toUpperCase()}`;
          document.getElementById('unlockPinInput').value = '';
          pinBox.classList.remove('hidden');
          document.getElementById('unlockPinInput').focus();
          return;
        }
        const res = await HuntStorage.unlockProfile(prof.id, '');
        if (!res.ok) {
          errEl.textContent = res.error;
          errEl.classList.remove('hidden');
          return;
        }
        selectedSoloLevel = res.profile.unlockedLevel;
        profileScreen.classList.add('hidden');
        refreshHubUI();
      };
      listEl.appendChild(btn);
    });
  }

  document.getElementById('profileBtn').addEventListener('click', () => {
    renderProfileList();
    profileScreen.classList.remove('hidden');
  });

  document.getElementById('confirmPinBtn')?.addEventListener('click', async () => {
    if (!pendingUnlockProfile) return;
    const errEl = document.getElementById('profileError');
    const pin = document.getElementById('unlockPinInput').value;
    const res = await HuntStorage.unlockProfile(pendingUnlockProfile.id, pin);
    if (!res.ok) {
      errEl.textContent = res.error;
      errEl.classList.remove('hidden');
      return;
    }
    pendingUnlockProfile = null;
    selectedSoloLevel = res.profile.unlockedLevel;
    profileScreen.classList.add('hidden');
    refreshHubUI();
  });

  document.getElementById('cancelPinBtn')?.addEventListener('click', () => {
    pendingUnlockProfile = null;
    document.getElementById('pinPromptBox').classList.add('hidden');
    document.getElementById('profileError').classList.add('hidden');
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
    selectedSoloLevel = 1;
    profileScreen.classList.add('hidden');
    refreshHubUI();
  });

  document.getElementById('closeProfileBtn').addEventListener('click', () => {
    if (window.HuntStorage) {
      HuntStorage.lockActiveProfile();
      selectedSoloLevel = null;
      refreshHubUI();
    }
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

  document.getElementById('guideBtn')?.addEventListener('click', () => guideScreen?.classList.remove('hidden'));
  document.getElementById('closeGuideBtn')?.addEventListener('click', () => guideScreen?.classList.add('hidden'));

  document.getElementById('settingsBtn').addEventListener('click', () => settingsScreen.classList.remove('hidden'));
  document.getElementById('closeSettingsBtn').addEventListener('click', () => {
    settings = {
      sound: document.getElementById('optSound').checked,
      vibrate: document.getElementById('optVibrate').checked,
      contrast: document.getElementById('optContrast').checked,
      forceTouch: document.getElementById('optForceTouch').checked
    };
    if (window.HuntStorage) HuntStorage.updateSettings(settings);
    syncSoundButtons();
    updateControlsVisibility();
    settingsScreen.classList.add('hidden');
  });
  document.getElementById('resetDataBtn').addEventListener('click', () => {
    if (window.HuntStorage && HuntStorage.getSafeProfile()) {
      HuntStorage.deleteActiveProfile();
      selectedSoloLevel = 1;
      refreshHubUI();
    }
    settingsScreen.classList.add('hidden');
  });

  // --- FULLSCREEN ---
  async function enterFullscreenAndLandscape() {
    try {
      const el = document.documentElement;
      if (!document.fullscreenElement && !document.webkitFullscreenElement) {
        if (el.requestFullscreen) await el.requestFullscreen();
        else if (el.webkitRequestFullscreen) el.webkitRequestFullscreen();
      }
      if (screen.orientation && screen.orientation.lock && window.innerWidth <= 900) {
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
    const splashTimer = setTimeout(dismissSplash, 2000);
    splashScreen.addEventListener('click', () => {
      clearTimeout(splashTimer);
      dismissSplash();
    });
  }
})();
