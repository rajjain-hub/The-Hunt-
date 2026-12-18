const http = require('http');
const path = require('path');
const express = require('express');
const { WebSocketServer } = require('ws');

const app = express();
const PORT = Number(process.env.PORT) || 3000;
const HOST = '0.0.0.0';

app.use(express.static(__dirname));

app.get('*', (_req, res) => {
  res.sendFile(path.join(__dirname, 'index.html'));
});

const server = http.createServer(app);
const wss = new WebSocketServer({ server });

// --- SHARED ARENA CONSTANTS (Central Indore ~5 km Tactical Map) ---
const WORLD_SIZE = 2000;
const PLAYER_RADIUS = 18;
const BULLET_DAMAGE = 34;
const MANIPULATE_RANGE = 240;
const PLAYER_SPEED = 245;
const BOT_SPEED = 148;
const SAFEZONE_START = 920;
const SAFEZONE_TARGET = 260;

const WEAPONS = [
  { id: 'pistol', name: 'P9 TACTICAL', damage: 26, fireRate: 0.24, speed: 740, range: 380, barrel: 18, pellets: 1, spread: 0.03 },
  { id: 'rifle', name: 'MK-14 RIFLE', damage: 34, fireRate: 0.28, speed: 820, range: 480, barrel: 26, pellets: 1, spread: 0.02 },
  { id: 'smg', name: 'VEX SMG', damage: 20, fireRate: 0.14, speed: 760, range: 390, barrel: 20, pellets: 1, spread: 0.07 },
  { id: 'shotgun', name: 'BREACHER SG', damage: 22, fireRate: 0.62, speed: 680, range: 260, barrel: 22, pellets: 4, spread: 0.22 }
];

const VISOR_COLORS = ['#64ffda', '#ffd166', '#e06c75', '#a8dadc', '#f4a261', '#e6f1ff'];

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

function getWeapon(id) {
  return WEAPONS.find(w => w.id === id) || WEAPONS[1];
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

function enforceSafeZone(entity, safeZoneRadius) {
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

function moveWithCollisions(entity, dx, dy, safeZoneRadius) {
  const nx = clamp(entity.x + dx, 80, WORLD_SIZE - 80);
  if (!collidesObstacle(nx, entity.y, PLAYER_RADIUS)) entity.x = nx;
  const ny = clamp(entity.y + dy, 80, WORLD_SIZE - 80);
  if (!collidesObstacle(entity.x, ny, PLAYER_RADIUS)) entity.y = ny;
  enforceSafeZone(entity, safeZoneRadius);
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

// --- MULTIPLAYER ROOMS ---
const rooms = new Map();
let nextClientSeq = 1;

function generateRoomCode() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  for (let attempt = 0; attempt < 20; attempt++) {
    let code = '';
    for (let i = 0; i < 6; i++) code += chars[Math.floor(Math.random() * chars.length)];
    if (!rooms.has(code)) return code;
  }
  return String(Date.now()).slice(-6);
}

function sanitizeName(raw, fallback) {
  const clean = String(raw || '').trim().replace(/\s+/g, ' ').slice(0, 14);
  return clean.length >= 1 ? clean : fallback;
}

function sanitizeLoadout(raw) {
  const weapon = getWeapon(raw && raw.weaponId);
  return {
    charId: String((raw && raw.charId) || 'vanguard'),
    weaponId: weapon.id,
    armorColor: typeof (raw && raw.armorColor) === 'string' ? raw.armorColor : '#2d4a7a',
    visorColor: typeof (raw && raw.visorColor) === 'string' ? raw.visorColor : '#64ffda'
  };
}

function sendTo(ws, payload) {
  if (ws && ws.readyState === 1) {
    ws.send(JSON.stringify(payload));
  }
}

function broadcastRoom(room, payload) {
  const raw = JSON.stringify(payload);
  for (const member of room.members.values()) {
    if (member.ws && member.ws.readyState === 1) {
      member.ws.send(raw);
    }
  }
}

function publicRoomState(room) {
  return {
    code: room.code,
    hostId: room.hostId,
    status: room.status,
    config: room.config,
    members: Array.from(room.members.values()).map((m, idx) => ({
      id: m.id,
      name: m.name,
      isHost: m.id === room.hostId,
      slot: idx + 1,
      weaponId: m.loadout.weaponId,
      armorColor: m.loadout.armorColor,
      visorColor: m.loadout.visorColor
    }))
  };
}

function listOpenRooms() {
  const list = [];
  for (const room of rooms.values()) {
    if (room.status !== 'WAITING') continue;
    const host = room.members.get(room.hostId);
    list.push({
      code: room.code,
      hostName: host ? host.name : 'Host',
      playerCount: room.members.size,
      maxPlayers: room.config.maxPlayers,
      timeLimit: room.config.timeLimit,
      aiBots: room.config.aiBots
    });
  }
  return list;
}

function cleanupMatch(room) {
  if (room.match && room.match.tickHandle) {
    clearInterval(room.match.tickHandle);
    room.match.tickHandle = null;
  }
  room.match = null;
}

function removeMemberFromRoom(clientId) {
  for (const [code, room] of rooms.entries()) {
    if (!room.members.has(clientId)) continue;
    const leaving = room.members.get(clientId);
    room.members.delete(clientId);

    if (room.members.size === 0) {
      cleanupMatch(room);
      rooms.delete(code);
      return;
    }

    if (room.hostId === clientId) {
      const nextHost = room.members.values().next().value;
      room.hostId = nextHost.id;
    }

    if (room.status === 'PLAYING' && room.match) {
      const player = room.match.players.find(p => p.id === clientId);
      if (player && player.alive) {
        recordMatchDeath(room, player, `${player.label} DISCONNECTED`);
        checkServerMatchOutcome(room);
      }
    } else {
      broadcastRoom(room, {
        type: 'room:update',
        room: publicRoomState(room),
        notice: `${leaving.name} left the room`
      });
    }
    return;
  }
}

function makeServerPlayer(id, label, isBot, isTraitor, index, total, loadout) {
  const pos = spawnPointForIndex(index, total);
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
    weaponId: isBot ? 'rifle' : loadout.weaponId,
    armorColor: isBot ? '#26364f' : loadout.armorColor,
    visorColor: isBot ? '#8892b0' : (loadout.visorColor || VISOR_COLORS[index % VISOR_COLORS.length]),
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
    aiWait: 0,
    inputDx: 0,
    inputDy: 0
  };
}

function startServerMatch(room) {
  cleanupMatch(room);
  room.status = 'PLAYING';

  const members = Array.from(room.members.values());
  const botCount = room.config.aiBots;
  const total = members.length + botCount;

  // Secretly pick one joined human player on the server; never exposed to host or other clients
  const traitorMemberIndex = Math.floor(Math.random() * members.length);

  const players = [];
  members.forEach((m, i) => {
    players.push(makeServerPlayer(m.id, m.name, false, i === traitorMemberIndex, i, total, m.loadout));
  });
  for (let b = 0; b < botCount; b++) {
    players.push(makeServerPlayer(`bot_${b + 1}`, `BOT ${b + 1}`, true, false, members.length + b, total, {}));
  }

  const timeLimit = room.config.timeLimit;
  const match = {
    players,
    bullets: [],
    echoes: [],
    deathMarkers: [],
    maxTimeLimit: timeLimit,
    timeRemaining: timeLimit > 0 ? timeLimit : 9999,
    matchElapsed: 0,
    safeZoneRadius: SAFEZONE_START,
    safeZoneTarget: SAFEZONE_TARGET,
    lastTick: Date.now(),
    tickHandle: null
  };
  room.match = match;

  // Send each client ONLY their own private role
  for (const m of members) {
    const p = players.find(pl => pl.id === m.id);
    sendTo(m.ws, {
      type: 'match:started',
      roomCode: room.code,
      youId: m.id,
      yourRole: p && p.isTraitor ? 'TRAITOR' : 'SURVIVOR',
      skills: room.config.skills,
      maxTimeLimit: match.maxTimeLimit
    });
  }

  match.tickHandle = setInterval(() => tickServerMatch(room), 33);
}

function recordMatchDeath(room, victim, customBanner) {
  if (!room.match || !victim.alive) return;
  victim.alive = false;
  victim.hp = 0;
  const z = getZoneAt(victim.x, victim.y);
  room.match.deathMarkers.push({ x: victim.x, y: victim.y, zoneName: z.name });
  broadcastRoom(room, {
    type: 'match:fx',
    kind: 'death',
    x: victim.x,
    y: victim.y
  });
  broadcastRoom(room, {
    type: 'match:alert',
    text: customBanner || `ELIMINATED: ${z.name}`
  });
}

function endServerMatch(room, eyebrow, title, message) {
  if (!room.match || room.status === 'ENDED') return;
  const traitor = room.match.players.find(p => !p.isBot && p.isTraitor);
  const traitorReveal = traitor ? ` (Traitor: ${traitor.label})` : '';
  cleanupMatch(room);
  room.status = 'ENDED';
  broadcastRoom(room, {
    type: 'match:ended',
    eyebrow,
    title,
    message: message + traitorReveal,
    room: publicRoomState(room)
  });
}

function checkServerMatchOutcome(room) {
  const m = room.match;
  if (!m) return;
  const aliveHumans = m.players.filter(p => p.alive && !p.isBot);

  if (aliveHumans.length === 0) {
    return endServerMatch(room, 'RESULT', 'MATCH TIED', 'No real players remain standing.');
  }
  if (aliveHumans.length === 1) {
    return endServerMatch(room, 'CHAMPION', `${aliveHumans[0].label} WINS`, 'Last surviving player in Indore.');
  }

  const hasAliveTraitor = aliveHumans.some(p => p.isTraitor);
  if (!hasAliveTraitor) {
    m.players.forEach(p => { p.isTraitor = false; });
    const next = aliveHumans[Math.floor(Math.random() * aliveHumans.length)];
    next.isTraitor = true;
    next.nervousTimer = 2.5;
    next.fakeSurvivorLeft = 1;
    broadcastRoom(room, { type: 'match:alert', text: 'ROLE SHIFTED' });
    const nextMember = room.members.get(next.id);
    if (nextMember) {
      sendTo(nextMember.ws, { type: 'role:assigned', yourRole: 'TRAITOR' });
    }
  }
}

function fireServerGun(room, shooter) {
  const m = room.match;
  if (!m || !shooter || !shooter.alive || shooter.fireCooldown > 0) return;
  const w = getWeapon(shooter.weaponId);

  shooter.fireCooldown = w.fireRate;
  shooter.muzzleTimer = 0.08;
  // Server-only traitor check: sets nervousTimer without exposing traitor flag
  if (shooter.isTraitor) shooter.nervousTimer = Math.max(shooter.nervousTimer, 3.2);

  const muzzleX = shooter.x + Math.cos(shooter.angle) * (PLAYER_RADIUS + w.barrel - 4);
  const muzzleY = shooter.y + Math.sin(shooter.angle) * (PLAYER_RADIUS + w.barrel - 4);

  for (let i = 0; i < w.pellets; i++) {
    const a = shooter.angle + (Math.random() - 0.5) * w.spread;
    m.bullets.push({
      ownerId: shooter.id,
      damage: w.damage,
      x: muzzleX,
      y: muzzleY,
      vx: Math.cos(a) * w.speed,
      vy: Math.sin(a) * w.speed,
      life: w.range / w.speed
    });
  }

  broadcastRoom(room, {
    type: 'match:fx',
    kind: 'gunshot',
    shooterId: shooter.id,
    x: muzzleX,
    y: muzzleY
  });
}

function tickServerMatch(room) {
  const m = room.match;
  if (!m || room.status !== 'PLAYING') return;

  const now = Date.now();
  const dt = Math.min((now - m.lastTick) / 1000, 0.05);
  m.lastTick = now;
  m.matchElapsed += dt;

  if (m.maxTimeLimit > 0) {
    m.timeRemaining = Math.max(0, m.timeRemaining - dt);
    const progress = 1 - m.timeRemaining / m.maxTimeLimit;
    m.safeZoneRadius = SAFEZONE_START - (SAFEZONE_START - m.safeZoneTarget) * progress;
    if (m.timeRemaining <= 0) {
      return endServerMatch(room, 'TIME UP', 'THE TRAITOR ESCAPED', 'Time ran out across Indore.');
    }
  }

  for (const p of m.players) {
    if (!p.alive) continue;
    enforceSafeZone(p, m.safeZoneRadius);
    p.fireCooldown = Math.max(0, p.fireCooldown - dt);
    p.muzzleTimer = Math.max(0, p.muzzleTimer - dt);
    p.hitFlash = Math.max(0, p.hitFlash - dt);
    p.nervousTimer = Math.max(0, p.nervousTimer - dt);
    p.fakeSurvivorTimer = Math.max(0, p.fakeSurvivorTimer - dt);
    p.pulsePhase += dt * (p.nervousTimer > 0 && p.fakeSurvivorTimer <= 0 ? 5.2 : 1.7);

    p.echoTimer -= dt;
    if (p.echoTimer <= 0) {
      const z = getZoneAt(p.x, p.y);
      m.echoes.push({ x: p.x, y: p.y, life: z.twist === 'echo' ? 2.4 : 1.1, maxLife: z.twist === 'echo' ? 2.4 : 1.1 });
      p.echoTimer = 0.28;
    }

    if (p.isBot) {
      p.aiWait -= dt;
      const dToCenter = Math.hypot(p.x - WORLD_SIZE / 2, p.y - WORLD_SIZE / 2);
      const dToTarget = Math.hypot(p.aiTarget.x - p.x, p.aiTarget.y - p.y);
      if (dToCenter > m.safeZoneRadius - 40 || dToTarget < 24 || p.aiWait <= 0) {
        const angle = Math.random() * Math.PI * 2;
        const r = Math.random() * Math.min(Math.max(m.safeZoneRadius - 80, 100), 680);
        p.aiTarget = {
          x: WORLD_SIZE / 2 + Math.cos(angle) * r,
          y: WORLD_SIZE / 2 + Math.sin(angle) * r
        };
        p.aiWait = 2.5 + Math.random() * 2.5;
      }
      const ax = (p.aiTarget.x - p.x) / Math.max(dToTarget, 1);
      const ay = (p.aiTarget.y - p.y) / Math.max(dToTarget, 1);
      moveWithCollisions(p, ax * BOT_SPEED * dt, ay * BOT_SPEED * dt, m.safeZoneRadius);
      p.angle = Math.atan2(ay, ax);
    } else {
      const len = Math.hypot(p.inputDx, p.inputDy);
      if (len > 0.05) {
        const vx = (p.inputDx / Math.max(len, 1)) * PLAYER_SPEED * dt;
        const vy = (p.inputDy / Math.max(len, 1)) * PLAYER_SPEED * dt;
        moveWithCollisions(p, vx, vy, m.safeZoneRadius);
      }
    }
  }

  const nextBullets = [];
  for (const b of m.bullets) {
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    b.life -= dt;

    if (b.life <= 0 || b.x < 40 || b.x > WORLD_SIZE - 40 || b.y < 40 || b.y > WORLD_SIZE - 40) continue;

    if (Math.hypot(b.x - WORLD_SIZE / 2, b.y - WORLD_SIZE / 2) >= m.safeZoneRadius) {
      broadcastRoom(room, { type: 'match:fx', kind: 'wall', x: b.x, y: b.y, color: '#e06c75' });
      continue;
    }

    if (collidesObstacle(b.x, b.y, 3)) {
      broadcastRoom(room, { type: 'match:fx', kind: 'wall', x: b.x, y: b.y, color: '#ccd6f6' });
      continue;
    }

    let hit = false;
    for (const p of m.players) {
      if (!p.alive || p.id === b.ownerId) continue;
      if (Math.hypot(p.x - b.x, p.y - b.y) < PLAYER_RADIUS + 4) {
        hit = true;
        p.hp -= (b.damage || BULLET_DAMAGE);
        p.hitFlash = 0.14;
        p.nervousTimer = Math.max(p.nervousTimer, 3.0);
        broadcastRoom(room, { type: 'match:fx', kind: 'hit', x: b.x, y: b.y });

        if (p.hp <= 0) {
          const shooter = m.players.find(s => s.id === b.ownerId);
          if (shooter && !shooter.isBot && !shooter.isTraitor && (!p.isTraitor || p.fakeSurvivorTimer > 0)) {
            recordMatchDeath(room, shooter);
          } else {
            recordMatchDeath(room, p);
          }
          checkServerMatchOutcome(room);
        }
        break;
      }
    }
    if (!hit) nextBullets.push(b);
  }
  m.bullets = nextBullets;
  m.echoes = m.echoes.filter(e => { e.life -= dt; return e.life > 0; });

  if (room.status !== 'PLAYING') return;

  // Sanitized public snapshot: NEVER includes isTraitor or secret timers for ANY player
  const publicPlayers = m.players.map(p => ({
    id: p.id,
    label: p.label,
    isBot: p.isBot,
    alive: p.alive,
    hp: Math.round(p.hp),
    maxHp: p.maxHp,
    x: Math.round(p.x * 10) / 10,
    y: Math.round(p.y * 10) / 10,
    angle: Math.round(p.angle * 1000) / 1000,
    weaponId: p.weaponId,
    armorColor: p.armorColor,
    visorColor: p.visorColor,
    muzzleTimer: p.muzzleTimer,
    hitFlash: p.hitFlash,
    pulsePhase: Math.round(p.pulsePhase * 100) / 100,
    isNervous: p.nervousTimer > 0 && p.fakeSurvivorTimer <= 0
  }));

  const publicBullets = m.bullets.map(b => ({
    x: Math.round(b.x),
    y: Math.round(b.y),
    vx: Math.round(b.vx),
    vy: Math.round(b.vy)
  }));

  for (const member of room.members.values()) {
    const selfPlayer = m.players.find(pl => pl.id === member.id);
    sendTo(member.ws, {
      type: 'match:state',
      timeRemaining: m.timeRemaining,
      maxTimeLimit: m.maxTimeLimit,
      safeZoneRadius: m.safeZoneRadius,
      players: publicPlayers,
      bullets: publicBullets,
      deathMarkers: m.deathMarkers,
      echoes: m.echoes,
      self: selfPlayer ? {
        fakeSurvivorTimer: selfPlayer.fakeSurvivorTimer,
        fakeSurvivorLeft: selfPlayer.fakeSurvivorLeft,
        manipulateLeft: selfPlayer.manipulateLeft,
        fireCooldown: selfPlayer.fireCooldown
      } : null
    });
  }
}

wss.on('connection', (ws) => {
  const clientId = `u_${nextClientSeq++}`;
  sendTo(ws, { type: 'welcome', clientId });

  ws.on('message', (raw) => {
    let msg;
    try {
      msg = JSON.parse(String(raw));
    } catch {
      return;
    }

    if (msg.type === 'room:list') {
      sendTo(ws, { type: 'room:list', rooms: listOpenRooms() });
      return;
    }

    if (msg.type === 'room:create') {
      removeMemberFromRoom(clientId);
      const code = generateRoomCode();
      const maxPlayers = clamp(parseInt(msg.config && msg.config.maxPlayers, 10) || 4, 2, 6);
      const aiBots = clamp(parseInt(msg.config && msg.config.aiBots, 10) || 0, 0, 4);
      const timeLimit = [0, 60, 90, 120, 180].includes(Number(msg.config && msg.config.timeLimit))
        ? Number(msg.config.timeLimit)
        : 90;
      const skills = msg.config ? Boolean(msg.config.skills) : true;

      const room = {
        code,
        hostId: clientId,
        status: 'WAITING',
        config: { maxPlayers, aiBots, timeLimit, skills },
        members: new Map(),
        match: null
      };

      const name = sanitizeName(msg.name, 'Host');
      const loadout = sanitizeLoadout(msg.loadout);
      room.members.set(clientId, { id: clientId, ws, name, loadout });
      rooms.set(code, room);

      sendTo(ws, {
        type: 'room:joined',
        youId: clientId,
        room: publicRoomState(room)
      });
      return;
    }

    if (msg.type === 'room:join') {
      const code = String(msg.code || '').trim().toUpperCase();
      const room = rooms.get(code);
      if (!room) {
        sendTo(ws, { type: 'room:error', error: `Room "${code}" not found.` });
        return;
      }
      if (room.status !== 'WAITING') {
        sendTo(ws, { type: 'room:error', error: 'Match has already started in that room.' });
        return;
      }
      if (room.members.size >= room.config.maxPlayers) {
        sendTo(ws, { type: 'room:error', error: 'Room is full.' });
        return;
      }

      removeMemberFromRoom(clientId);
      const slotNum = room.members.size + 1;
      const name = sanitizeName(msg.name, `P${slotNum}`);
      const loadout = sanitizeLoadout(msg.loadout);
      room.members.set(clientId, { id: clientId, ws, name, loadout });

      sendTo(ws, {
        type: 'room:joined',
        youId: clientId,
        room: publicRoomState(room)
      });

      broadcastRoom(room, {
        type: 'room:update',
        room: publicRoomState(room),
        notice: `${name} joined the room`
      });
      return;
    }

    if (msg.type === 'room:leave') {
      removeMemberFromRoom(clientId);
      sendTo(ws, { type: 'room:left' });
      return;
    }

    // Lookup client's current room
    let currentRoom = null;
    for (const r of rooms.values()) {
      if (r.members.has(clientId)) { currentRoom = r; break; }
    }
    if (!currentRoom) return;

    if (msg.type === 'room:start') {
      if (currentRoom.hostId !== clientId) return;
      if (currentRoom.status !== 'WAITING') return;
      if (currentRoom.members.size < 2) {
        sendTo(ws, { type: 'room:error', error: 'Need at least 2 real players to start.' });
        return;
      }
      startServerMatch(currentRoom);
      return;
    }

    if (msg.type === 'room:rematch') {
      if (currentRoom.hostId !== clientId) return;
      cleanupMatch(currentRoom);
      currentRoom.status = 'WAITING';
      broadcastRoom(currentRoom, {
        type: 'room:update',
        room: publicRoomState(currentRoom),
        backToLobby: true
      });
      return;
    }

    if (currentRoom.status !== 'PLAYING' || !currentRoom.match) return;
    const player = currentRoom.match.players.find(p => p.id === clientId);
    if (!player || !player.alive) return;

    if (msg.type === 'player:input') {
      const dx = Number(msg.dx);
      const dy = Number(msg.dy);
      const angle = Number(msg.angle);
      player.inputDx = Number.isFinite(dx) ? clamp(dx, -1, 1) : 0;
      player.inputDy = Number.isFinite(dy) ? clamp(dy, -1, 1) : 0;
      if (Number.isFinite(angle)) player.angle = angle;
      return;
    }

    if (msg.type === 'player:fire') {
      const angle = Number(msg.angle);
      if (Number.isFinite(angle)) player.angle = angle;
      fireServerGun(currentRoom, player);
      return;
    }

    if (msg.type === 'player:skill') {
      if (!currentRoom.config.skills) return;
      if (player.isTraitor) {
        if (player.fakeSurvivorLeft <= 0) return;
        player.fakeSurvivorLeft -= 1;
        player.fakeSurvivorTimer = 5.0;
        player.nervousTimer = 0;
        sendTo(ws, { type: 'match:private_notice', text: 'MASK ACTIVE · 5s FAKE SURVIVOR' });
      } else {
        if (player.manipulateLeft <= 0) return;
        let target = null;
        let minD = MANIPULATE_RANGE;
        for (const other of currentRoom.match.players) {
          if (other.id === player.id || !other.alive) continue;
          const d = dist(player, other);
          if (d < minD) { minD = d; target = other; }
        }
        if (!target) {
          sendTo(ws, { type: 'match:private_notice', text: 'NO TARGET IN RANGE FOR MANIPULATE' });
          return;
        }
        player.manipulateLeft -= 1;
        target.nervousTimer = 4.0;
        sendTo(ws, { type: 'match:private_notice', text: `MANIPULATED ${target.label}` });
      }
    }
  });

  ws.on('close', () => {
    removeMemberFromRoom(clientId);
  });
});

server.listen(PORT, HOST, () => {
  console.log(`THE HUNT server + WebSocket listening on http://${HOST}:${PORT}`);
});
