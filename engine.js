const crypto = require('crypto');
const express = require('express');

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

function createSecret() {
  return crypto.randomBytes(16).toString('hex');
}

// --- STORAGE BACKEND (In-Memory + Optional Upstash / Vercel KV REST) ---
const memRooms = globalThis.__THE_HUNT_ROOMS__ || (globalThis.__THE_HUNT_ROOMS__ = new Map());
const wsSockets = globalThis.__THE_HUNT_SOCKETS__ || (globalThis.__THE_HUNT_SOCKETS__ = new Map()); // clientId -> ws

function getRedisConfig() {
  const url = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN;
  if (url && token) return { url: url.replace(/\/$/, ''), token };
  return null;
}

async function redisPipeline(commands) {
  const cfg = getRedisConfig();
  if (!cfg) return null;
  const res = await fetch(`${cfg.url}/pipeline`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${cfg.token}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify(commands)
  });
  if (!res.ok) throw new Error(`Redis error ${res.status}`);
  return res.json();
}

function serializeRoom(room) {
  return JSON.stringify(room);
}

function deserializeRoom(raw) {
  if (!raw) return null;
  const parsed = typeof raw === 'string' ? JSON.parse(raw) : raw;
  if (parsed && !Array.isArray(parsed.members)) parsed.members = [];
  return parsed;
}

function pruneStaleMemRooms() {
  const now = Date.now();
  const maxIdleMs = 30 * 60 * 1000;
  for (const [code, room] of memRooms.entries()) {
    const lastActive = room.updatedAt || (room.match && room.match.lastTick) || 0;
    if (lastActive && now - lastActive > maxIdleMs) {
      memRooms.delete(code);
    }
  }
}

async function saveRoom(room) {
  room.updatedAt = Date.now();
  memRooms.set(room.code, room);
  if (!getRedisConfig()) return;
  const cmds = [
    ['SET', `hunt:room:${room.code}`, serializeRoom(room), 'EX', 3600],
    room.status === 'WAITING'
      ? ['SADD', 'hunt:open_rooms', room.code]
      : ['SREM', 'hunt:open_rooms', room.code]
  ];
  await redisPipeline(cmds).catch(() => {});
}

async function deleteRoom(code) {
  memRooms.delete(code);
  if (!getRedisConfig()) return;
  await redisPipeline([
    ['DEL', `hunt:room:${code}`],
    ['SREM', 'hunt:open_rooms', code]
  ]).catch(() => {});
}

async function loadRoom(code, applyPendingInputs = false) {
  const cleanCode = String(code || '').trim().toUpperCase();
  if (!cleanCode) return null;

  let room = null;
  if (getRedisConfig()) {
    const out = await redisPipeline([['GET', `hunt:room:${cleanCode}`]]).catch(() => null);
    const raw = out && out[0] && out[0].result;
    room = deserializeRoom(raw);
    if (room) memRooms.set(cleanCode, room);
  } else {
    room = memRooms.get(cleanCode) || null;
  }

  if (room && applyPendingInputs && getRedisConfig() && room.status === 'PLAYING' && room.match) {
    const keys = room.members.map(m => `hunt:in:${cleanCode}:${m.id}`);
    if (keys.length > 0) {
      const out = await redisPipeline([['MGET', ...keys]]).catch(() => null);
      const vals = out && out[0] && Array.isArray(out[0].result) ? out[0].result : [];
      room.members.forEach((m, idx) => {
        if (!vals[idx]) return;
        try {
          const inp = JSON.parse(vals[idx]);
          const p = room.match.players.find(pl => pl.id === m.id);
          if (p && p.alive && (!inp.ts || inp.ts >= (p.lastInputTs || 0))) {
            p.inputDx = clamp(Number(inp.dx) || 0, -1, 1);
            p.inputDy = clamp(Number(inp.dy) || 0, -1, 1);
            if (Number.isFinite(Number(inp.angle))) p.angle = Number(inp.angle);
            p.lastInputTs = inp.ts || Date.now();
          }
        } catch {}
      });
    }
  }

  return room;
}

async function savePlayerInputToStore(code, clientId, dx, dy, angle) {
  if (!getRedisConfig()) return;
  const payload = JSON.stringify({ dx, dy, angle, ts: Date.now() });
  await redisPipeline([
    ['SET', `hunt:in:${code}:${clientId}`, payload, 'EX', 600]
  ]).catch(() => {});
}

async function listOpenRooms() {
  if (getRedisConfig()) {
    const idxOut = await redisPipeline([['SMEMBERS', 'hunt:open_rooms']]).catch(() => null);
    const codes = (idxOut && idxOut[0] && Array.isArray(idxOut[0].result)) ? idxOut[0].result : [];
    if (codes.length === 0) return [];
    const roomOut = await redisPipeline(codes.map(c => ['GET', `hunt:room:${c}`])).catch(() => null);
    const list = [];
    const stale = [];
    codes.forEach((c, i) => {
      const raw = roomOut && roomOut[i] && roomOut[i].result;
      const room = deserializeRoom(raw);
      if (!room || room.status !== 'WAITING') {
        stale.push(c);
        return;
      }
      const host = room.members.find(m => m.id === room.hostId);
      list.push({
        code: room.code,
        hostName: host ? host.name : 'Host',
        playerCount: room.members.length,
        maxPlayers: room.config.maxPlayers,
        timeLimit: room.config.timeLimit,
        aiBots: room.config.aiBots
      });
    });
    if (stale.length > 0) {
      redisPipeline(stale.map(c => ['SREM', 'hunt:open_rooms', c])).catch(() => {});
    }
    return list;
  }

  pruneStaleMemRooms();
  const list = [];
  for (const room of memRooms.values()) {
    if (room.status !== 'WAITING') continue;
    const host = room.members.find(m => m.id === room.hostId);
    list.push({
      code: room.code,
      hostName: host ? host.name : 'Host',
      playerCount: room.members.length,
      maxPlayers: room.config.maxPlayers,
      timeLimit: room.config.timeLimit,
      aiBots: room.config.aiBots
    });
  }
  return list;
}

async function generateRoomCode() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  for (let attempt = 0; attempt < 20; attempt++) {
    let code = '';
    for (let i = 0; i < 6; i++) code += chars[Math.floor(Math.random() * chars.length)];
    const exists = await loadRoom(code);
    if (!exists) return code;
  }
  return String(Date.now()).slice(-6);
}

// --- PUBLIC SERIALIZERS (NEVER EXPOSE secret OR isTraitor) ---
function publicRoomState(room) {
  return {
    code: room.code,
    hostId: room.hostId,
    status: room.status,
    matchSeq: room.matchSeq || 0,
    config: room.config,
    members: room.members.map((m, idx) => ({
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

function sendWsTo(clientId, payload) {
  const ws = wsSockets.get(clientId);
  if (ws && ws.readyState === 1) {
    ws.send(JSON.stringify(payload));
  }
}

function broadcastRoomWs(room, payload) {
  const raw = JSON.stringify(payload);
  for (const m of room.members) {
    const ws = wsSockets.get(m.id);
    if (ws && ws.readyState === 1) {
      ws.send(raw);
    }
  }
}

function pushFx(room, evt) {
  const m = room.match;
  if (!m) return;
  m.fxSeq = (m.fxSeq || 0) + 1;
  const entry = { seq: m.fxSeq, ...evt };
  m.fxLog.push(entry);
  if (m.fxLog.length > 90) m.fxLog.shift();

  // Also forward immediately over WebSockets if connected
  if (evt.targetId) {
    if (evt.kind === 'role') {
      sendWsTo(evt.targetId, { type: 'role:assigned', yourRole: evt.yourRole });
    } else if (evt.kind === 'notice') {
      sendWsTo(evt.targetId, { type: 'match:private_notice', text: evt.text });
    }
  } else if (evt.kind === 'alert') {
    broadcastRoomWs(room, { type: 'match:alert', text: evt.text });
  } else {
    broadcastRoomWs(room, { type: 'match:fx', ...evt });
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
    inputDy: 0,
    lastInputTs: 0
  };
}

function startServerMatch(room) {
  room.status = 'PLAYING';
  room.matchSeq = (room.matchSeq || 0) + 1;
  room.endedSummary = null;

  const members = room.members;
  const botCount = room.config.aiBots;
  const total = members.length + botCount;

  // Secretly pick one joined human player on the server; NEVER exposed to host or other clients
  const traitorMemberIndex = Math.floor(Math.random() * members.length);

  const players = [];
  members.forEach((m, i) => {
    players.push(makeServerPlayer(m.id, m.name, false, i === traitorMemberIndex, i, total, m.loadout));
  });
  for (let b = 0; b < botCount; b++) {
    players.push(makeServerPlayer(`bot_${b + 1}`, `BOT ${b + 1}`, true, false, members.length + b, total, {}));
  }

  const timeLimit = room.config.timeLimit;
  room.match = {
    players,
    bullets: [],
    echoes: [],
    deathMarkers: [],
    fxLog: [],
    fxSeq: 0,
    maxTimeLimit: timeLimit,
    timeRemaining: timeLimit > 0 ? timeLimit : 9999,
    matchElapsed: 0,
    safeZoneRadius: SAFEZONE_START,
    safeZoneTarget: SAFEZONE_TARGET,
    lastTick: Date.now()
  };

  for (const m of members) {
    const p = players.find(pl => pl.id === m.id);
    sendWsTo(m.id, {
      type: 'match:started',
      roomCode: room.code,
      youId: m.id,
      yourRole: p && p.isTraitor ? 'TRAITOR' : 'SURVIVOR',
      skills: room.config.skills,
      maxTimeLimit: room.match.maxTimeLimit
    });
  }
}

function recordMatchDeath(room, victim, customBanner) {
  if (!room.match || !victim.alive) return;
  victim.alive = false;
  victim.hp = 0;
  const z = getZoneAt(victim.x, victim.y);
  room.match.deathMarkers.push({ x: victim.x, y: victim.y, zoneName: z.name });
  pushFx(room, { kind: 'death', x: victim.x, y: victim.y });
  pushFx(room, { kind: 'alert', text: customBanner || `ELIMINATED: ${z.name}` });
}

function endServerMatch(room, eyebrow, title, message) {
  if (!room.match || room.status === 'ENDED') return;
  const traitor = room.match.players.find(p => !p.isBot && p.isTraitor);
  const traitorReveal = traitor ? ` (Traitor: ${traitor.label})` : '';
  room.match = null;
  room.status = 'ENDED';
  const summary = {
    eyebrow,
    title,
    message: message + traitorReveal,
    room: publicRoomState(room)
  };
  room.endedSummary = summary;
  broadcastRoomWs(room, { type: 'match:ended', ...summary });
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
    pushFx(room, { kind: 'alert', text: 'ROLE SHIFTED' });
    pushFx(room, { kind: 'role', targetId: next.id, yourRole: 'TRAITOR' });
  }
}

function fireServerGun(room, shooter) {
  const m = room.match;
  if (!m || !shooter || !shooter.alive || shooter.fireCooldown > 0) return false;
  const w = getWeapon(shooter.weaponId);

  shooter.fireCooldown = w.fireRate;
  shooter.muzzleTimer = 0.08;
  // Server-only traitor check: never exposed in public state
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

  pushFx(room, {
    kind: 'gunshot',
    shooterId: shooter.id,
    x: muzzleX,
    y: muzzleY
  });
  return true;
}

function activateServerSkill(room, player) {
  const m = room.match;
  if (!m || !player || !player.alive || !room.config.skills) return null;

  if (player.isTraitor) {
    if (player.fakeSurvivorLeft <= 0) return null;
    player.fakeSurvivorLeft -= 1;
    player.fakeSurvivorTimer = 5.0;
    player.nervousTimer = 0;
    const text = 'MASK ACTIVE · 5s FAKE SURVIVOR';
    pushFx(room, { kind: 'notice', targetId: player.id, text });
    return text;
  }

  if (player.manipulateLeft <= 0) return null;
  let target = null;
  let minD = MANIPULATE_RANGE;
  for (const other of m.players) {
    if (other.id === player.id || !other.alive) continue;
    const d = dist(player, other);
    if (d < minD) { minD = d; target = other; }
  }
  if (!target) {
    const text = 'NO TARGET IN RANGE FOR MANIPULATE';
    pushFx(room, { kind: 'notice', targetId: player.id, text });
    return text;
  }
  player.manipulateLeft -= 1;
  target.nervousTimer = 4.0;
  const text = `MANIPULATED ${target.label}`;
  pushFx(room, { kind: 'notice', targetId: player.id, text });
  return text;
}

function stepMatchDelta(room, dt) {
  const m = room.match;
  if (!m || room.status !== 'PLAYING' || dt <= 0) return;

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
      pushFx(room, { kind: 'wall', x: b.x, y: b.y, color: '#e06c75' });
      continue;
    }

    if (collidesObstacle(b.x, b.y, 3)) {
      pushFx(room, { kind: 'wall', x: b.x, y: b.y, color: '#ccd6f6' });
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
        pushFx(room, { kind: 'hit', x: b.x, y: b.y });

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
}

// Advances simulation deterministically up to Date.now() — works without background setInterval on Vercel!
function stepMatchToNow(room) {
  const m = room && room.match;
  if (!m || room.status !== 'PLAYING') return false;
  const now = Date.now();
  let remaining = Math.min(Math.max((now - m.lastTick) / 1000, 0), 1.2);
  if (remaining < 0.025) return false;
  m.lastTick = now;

  while (remaining > 0.001 && room.status === 'PLAYING' && room.match) {
    const step = Math.min(remaining, 0.033);
    stepMatchDelta(room, step);
    remaining -= step;
  }
  return true;
}

function buildPublicSnapshot(room, memberId, lastFxSeq = 0) {
  const m = room.match;
  if (!m) return null;

  // NEVER includes isTraitor or any member secret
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

  const selfPlayer = m.players.find(pl => pl.id === memberId);
  const fxEvents = (m.fxLog || []).filter(e => e.seq > lastFxSeq && (!e.targetId || e.targetId === memberId));

  return {
    type: 'match:state',
    timeRemaining: m.timeRemaining,
    maxTimeLimit: m.maxTimeLimit,
    safeZoneRadius: m.safeZoneRadius,
    players: publicPlayers,
    bullets: publicBullets,
    deathMarkers: m.deathMarkers,
    echoes: m.echoes,
    fxSeq: m.fxSeq || 0,
    fxEvents,
    self: selfPlayer ? {
      yourRole: selfPlayer.isTraitor ? 'TRAITOR' : 'SURVIVOR',
      fakeSurvivorTimer: selfPlayer.fakeSurvivorTimer,
      fakeSurvivorLeft: selfPlayer.fakeSurvivorLeft,
      manipulateLeft: selfPlayer.manipulateLeft,
      fireCooldown: selfPlayer.fireCooldown
    } : null
  };
}

function removeMemberFromRoomSync(room, clientId) {
  const idx = room.members.findIndex(m => m.id === clientId);
  if (idx === -1) return { removed: false, empty: false };
  const [leaving] = room.members.splice(idx, 1);

  if (room.members.length === 0) {
    room.match = null;
    return { removed: true, empty: true, leaving };
  }

  if (room.hostId === clientId) {
    room.hostId = room.members[0].id;
  }

  if (room.status === 'PLAYING' && room.match) {
    const player = room.match.players.find(p => p.id === clientId);
    if (player && player.alive) {
      recordMatchDeath(room, player, `${player.label} DISCONNECTED`);
      checkServerMatchOutcome(room);
    }
  } else {
    broadcastRoomWs(room, {
      type: 'room:update',
      room: publicRoomState(room),
      notice: `${leaving.name} left the room`
    });
  }
  return { removed: true, empty: false, leaving };
}

function findRoomForClientMem(clientId) {
  for (const room of memRooms.values()) {
    if (room.members.some(m => m.id === clientId)) return room;
  }
  return null;
}

// --- EXPRESS HTTP SERVERLESS API ROUTER (Used directly on Vercel & Node) ---
function createApiRouter() {
  const router = express.Router();
  router.use(express.json({ limit: '64kb' }));

  router.get('/health', (_req, res) => {
    res.json({ ok: true, store: getRedisConfig() ? 'redis' : 'memory' });
  });

  router.get('/rooms', async (_req, res) => {
    const rooms = await listOpenRooms();
    res.json({ rooms });
  });

  router.post('/room/create', async (req, res) => {
    pruneStaleMemRooms();
    const body = req.body || {};
    // Always mint a fresh server-assigned clientId to prevent collisions or kicking another player
    const clientId = `u_${crypto.randomBytes(6).toString('hex')}`;

    const code = await generateRoomCode();
    const cfg = body.config || {};
    const maxPlayers = clamp(parseInt(cfg.maxPlayers, 10) || 4, 2, 6);
    const aiBots = clamp(parseInt(cfg.aiBots, 10) || 0, 0, 4);
    const timeLimit = [0, 60, 90, 120, 180].includes(Number(cfg.timeLimit)) ? Number(cfg.timeLimit) : 90;
    const skills = cfg.skills !== undefined ? Boolean(cfg.skills) : true;

    const secret = createSecret();
    const name = sanitizeName(body.name, 'Host');
    const loadout = sanitizeLoadout(body.loadout);

    const room = {
      code,
      hostId: clientId,
      status: 'WAITING',
      matchSeq: 0,
      updatedAt: Date.now(),
      config: { maxPlayers, aiBots, timeLimit, skills },
      members: [{ id: clientId, secret, name, loadout }],
      match: null,
      endedSummary: null
    };

    await saveRoom(room);
    res.json({
      youId: clientId,
      playerSecret: secret,
      room: publicRoomState(room)
    });
  });

  router.post('/room/join', async (req, res) => {
    const body = req.body || {};
    const code = String(body.code || '').trim().toUpperCase();
    const room = await loadRoom(code);
    if (!room) return res.status(404).json({ error: `Room "${code}" not found.` });
    if (room.status !== 'WAITING') return res.status(409).json({ error: 'Match has already started in that room.' });
    if (room.members.length >= room.config.maxPlayers) return res.status(409).json({ error: 'Room is full.' });

    // Only allow re-joining an existing slot if the caller proves ownership with matching playerSecret
    const existing = body.clientId && body.secret
      ? room.members.find(m => m.id === body.clientId && m.secret === body.secret)
      : null;
    if (existing) {
      return res.json({
        youId: existing.id,
        playerSecret: existing.secret,
        room: publicRoomState(room)
      });
    }

    const clientId = `u_${crypto.randomBytes(6).toString('hex')}`;
    const secret = createSecret();
    const name = sanitizeName(body.name, `P${room.members.length + 1}`);
    const loadout = sanitizeLoadout(body.loadout);
    room.members.push({ id: clientId, secret, name, loadout });
    await saveRoom(room);

    res.json({
      youId: clientId,
      playerSecret: secret,
      room: publicRoomState(room)
    });
  });

  router.post('/room/leave', async (req, res) => {
    const body = req.body || {};
    const room = await loadRoom(body.code);
    if (!room) return res.json({ ok: true });
    const member = room.members.find(m => m.id === body.clientId && m.secret === body.secret);
    if (!member) return res.json({ ok: true });

    const r = removeMemberFromRoomSync(room, member.id);
    if (r.empty) await deleteRoom(room.code);
    else await saveRoom(room);
    res.json({ ok: true });
  });

  router.post('/room/start', async (req, res) => {
    const body = req.body || {};
    const room = await loadRoom(body.code);
    if (!room) return res.status(404).json({ error: 'Room not found.' });
    const member = room.members.find(m => m.id === body.clientId && m.secret === body.secret);
    if (!member || room.hostId !== member.id) return res.status(403).json({ error: 'Only the Host can start the match.' });
    if (room.status !== 'WAITING') return res.status(409).json({ error: 'Match already started.' });
    if (room.members.length < 2) return res.status(400).json({ error: 'Need at least 2 real players to start.' });

    startServerMatch(room);
    await saveRoom(room);

    const selfPlayer = room.match.players.find(p => p.id === member.id);
    res.json({
      room: publicRoomState(room),
      started: {
        type: 'match:started',
        roomCode: room.code,
        matchSeq: room.matchSeq,
        youId: member.id,
        yourRole: selfPlayer && selfPlayer.isTraitor ? 'TRAITOR' : 'SURVIVOR',
        skills: room.config.skills,
        maxTimeLimit: room.match.maxTimeLimit
      }
    });
  });

  router.post('/room/rematch', async (req, res) => {
    const body = req.body || {};
    const room = await loadRoom(body.code);
    if (!room) return res.status(404).json({ error: 'Room not found.' });
    const member = room.members.find(m => m.id === body.clientId && m.secret === body.secret);
    if (!member || room.hostId !== member.id) return res.status(403).json({ error: 'Only the Host can reset the room.' });

    room.match = null;
    room.endedSummary = null;
    room.status = 'WAITING';
    await saveRoom(room);

    broadcastRoomWs(room, {
      type: 'room:update',
      room: publicRoomState(room),
      backToLobby: true
    });

    res.json({ room: publicRoomState(room), backToLobby: true });
  });

  router.get('/room/poll', async (req, res) => {
    const code = req.query.code;
    const clientId = req.query.clientId;
    const secret = req.query.secret;
    const room = await loadRoom(code);
    if (!room) return res.status(404).json({ error: 'Room closed.' });

    const member = room.members.find(m => m.id === clientId && m.secret === secret);
    if (!member) return res.status(403).json({ error: 'Unauthorized room access.' });

    if (room.status === 'PLAYING' && room.match) {
      const selfPlayer = room.match.players.find(p => p.id === member.id);
      return res.json({
        status: room.status,
        room: publicRoomState(room),
        started: {
          type: 'match:started',
          roomCode: room.code,
          matchSeq: room.matchSeq,
          youId: member.id,
          yourRole: selfPlayer && selfPlayer.isTraitor ? 'TRAITOR' : 'SURVIVOR',
          skills: room.config.skills,
          maxTimeLimit: room.match.maxTimeLimit
        }
      });
    }

    res.json({
      status: room.status,
      room: publicRoomState(room),
      ended: room.status === 'ENDED' ? room.endedSummary : null
    });
  });

  router.get('/match/state', async (req, res) => {
    const code = req.query.code;
    const clientId = req.query.clientId;
    const secret = req.query.secret;
    const lastFxSeq = parseInt(req.query.lastFxSeq, 10) || 0;

    const room = await loadRoom(code, true);
    if (!room) return res.status(404).json({ error: 'Match room ended or expired.' });

    const member = room.members.find(m => m.id === clientId && m.secret === secret);
    if (!member) return res.status(403).json({ error: 'Unauthorized match access.' });

    if (room.status === 'PLAYING' && room.match) {
      const stepped = stepMatchToNow(room);
      if (stepped) await saveRoom(room);
    }

    if (room.status === 'ENDED') {
      return res.json({
        status: 'ENDED',
        ended: room.endedSummary,
        room: publicRoomState(room)
      });
    }

    if (room.status === 'WAITING') {
      return res.json({
        status: 'WAITING',
        backToLobby: true,
        room: publicRoomState(room)
      });
    }

    res.json({
      status: 'PLAYING',
      state: buildPublicSnapshot(room, member.id, lastFxSeq)
    });
  });

  router.post('/match/input', async (req, res) => {
    const body = req.body || {};
    const room = await loadRoom(body.code);
    if (!room || room.status !== 'PLAYING' || !room.match) return res.json({ ok: false });

    const member = room.members.find(m => m.id === body.clientId && m.secret === body.secret);
    if (!member) return res.status(403).json({ error: 'Unauthorized' });

    const player = room.match.players.find(p => p.id === member.id);
    if (!player || !player.alive) return res.json({ ok: false });

    const dx = Number(body.dx);
    const dy = Number(body.dy);
    const angle = Number(body.angle);
    const ndx = Number.isFinite(dx) ? clamp(dx, -1, 1) : 0;
    const ndy = Number.isFinite(dy) ? clamp(dy, -1, 1) : 0;

    player.inputDx = ndx;
    player.inputDy = ndy;
    if (Number.isFinite(angle)) player.angle = angle;
    player.lastInputTs = Date.now();

    if (getRedisConfig()) {
      await savePlayerInputToStore(room.code, member.id, ndx, ndy, player.angle);
    }
    res.json({ ok: true });
  });

  router.post('/match/fire', async (req, res) => {
    const body = req.body || {};
    const room = await loadRoom(body.code, true);
    if (!room || room.status !== 'PLAYING' || !room.match) return res.json({ ok: false });

    const member = room.members.find(m => m.id === body.clientId && m.secret === body.secret);
    if (!member) return res.status(403).json({ error: 'Unauthorized' });

    stepMatchToNow(room);
    if (room.status !== 'PLAYING' || !room.match) {
      await saveRoom(room);
      return res.json({ ok: false, status: room.status, ended: room.endedSummary });
    }

    const player = room.match.players.find(p => p.id === member.id);
    if (!player || !player.alive) return res.json({ ok: false });

    const angle = Number(body.angle);
    if (Number.isFinite(angle)) player.angle = angle;

    const fired = fireServerGun(room, player);
    if (fired) await saveRoom(room);
    res.json({ ok: fired });
  });

  router.post('/match/skill', async (req, res) => {
    const body = req.body || {};
    const room = await loadRoom(body.code, true);
    if (!room || room.status !== 'PLAYING' || !room.match) return res.json({ ok: false });

    const member = room.members.find(m => m.id === body.clientId && m.secret === body.secret);
    if (!member) return res.status(403).json({ error: 'Unauthorized' });

    stepMatchToNow(room);
    const player = room.match && room.match.players.find(p => p.id === member.id);
    if (!player || !player.alive) return res.json({ ok: false });

    const notice = activateServerSkill(room, player);
    await saveRoom(room);
    res.json({ ok: Boolean(notice), notice });
  });

  return router;
}

module.exports = {
  SAFEZONE_START,
  clamp,
  memRooms,
  wsSockets,
  loadRoom,
  saveRoom,
  deleteRoom,
  listOpenRooms,
  generateRoomCode,
  sanitizeName,
  sanitizeLoadout,
  createSecret,
  publicRoomState,
  sendWsTo,
  broadcastRoomWs,
  startServerMatch,
  fireServerGun,
  activateServerSkill,
  stepMatchDelta,
  buildPublicSnapshot,
  removeMemberFromRoomSync,
  findRoomForClientMem,
  createApiRouter
};
