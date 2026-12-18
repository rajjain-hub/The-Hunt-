const http = require('http');
const path = require('path');
const express = require('express');
const { WebSocketServer } = require('ws');
const engine = require('./engine');

const app = express();
const PORT = Number(process.env.PORT) || 3000;
const HOST = '0.0.0.0';

const SAFE_PUBLIC_FILES = new Set([
  'index.html',
  'style.css',
  'game.js',
  'storage.js',
  'manifest.json',
  'logo.png',
  'favicon.png'
]);

app.use('/assets', express.static(path.join(__dirname, 'public', 'assets')));

app.get('/:file', (req, res, next) => {
  if (SAFE_PUBLIC_FILES.has(req.params.file)) {
    return res.sendFile(path.join(__dirname, req.params.file));
  }
  return next();
});

app.use('/api', engine.createApiRouter());

app.get('/', (_req, res) => {
  res.sendFile(path.join(__dirname, 'index.html'));
});

app.use((req, res) => {
  if (path.extname(req.path)) {
    return res.status(404).end();
  }
  return res.sendFile(path.join(__dirname, 'index.html'));
});

const server = http.createServer(app);
const wss = new WebSocketServer({ server });

let nextClientSeq = 1;
const matchTickHandles = new Map();

function stopWsTick(code) {
  const h = matchTickHandles.get(code);
  if (h) {
    clearInterval(h);
    matchTickHandles.delete(code);
  }
}

function startWsTick(room) {
  stopWsTick(room.code);
  const handle = setInterval(() => {
    if (room.status !== 'PLAYING' || !room.match) {
      stopWsTick(room.code);
      return;
    }
    const now = Date.now();
    const dt = Math.min((now - room.match.lastTick) / 1000, 0.05);
    room.match.lastTick = now;
    engine.stepMatchDelta(room, dt);

    if (room.status !== 'PLAYING' || !room.match) {
      stopWsTick(room.code);
      return;
    }

    for (const member of room.members) {
      engine.sendWsTo(member.id, engine.buildPublicSnapshot(room, member.id, room.match.fxSeq));
    }
  }, 33);
  matchTickHandles.set(room.code, handle);
}

function sendRaw(ws, payload) {
  if (ws && ws.readyState === 1) ws.send(JSON.stringify(payload));
}

async function cleanupWsClient(clientId) {
  engine.wsSockets.delete(clientId);
  const room = engine.findRoomForClientMem(clientId);
  if (!room) return;
  const r = engine.removeMemberFromRoomSync(room, clientId);
  if (r.empty) {
    stopWsTick(room.code);
    await engine.deleteRoom(room.code);
  } else if (r.removed) {
    await engine.saveRoom(room);
  }
}

wss.on('connection', (ws) => {
  const clientId = `u_${nextClientSeq++}`;
  engine.wsSockets.set(clientId, ws);
  sendRaw(ws, { type: 'welcome', clientId });

  ws.on('message', async (raw) => {
    let msg;
    try { msg = JSON.parse(String(raw)); } catch { return; }

    if (msg.type === 'room:list') {
      const rooms = await engine.listOpenRooms();
      sendRaw(ws, { type: 'room:list', rooms });
      return;
    }

    if (msg.type === 'room:create') {
      await cleanupWsClient(clientId);
      engine.wsSockets.set(clientId, ws);

      const code = await engine.generateRoomCode();
      const maxPlayers = engine.clamp(parseInt(msg.config && msg.config.maxPlayers, 10) || 4, 2, 6);
      const aiBots = engine.clamp(parseInt(msg.config && msg.config.aiBots, 10) || 0, 0, 4);
      const timeLimit = [0, 60, 90, 120, 180].includes(Number(msg.config && msg.config.timeLimit))
        ? Number(msg.config.timeLimit)
        : 90;
      const skills = msg.config ? Boolean(msg.config.skills) : true;

      const room = {
        code,
        hostId: clientId,
        status: 'WAITING',
        matchSeq: 0,
        config: { maxPlayers, aiBots, timeLimit, skills },
        members: [{
          id: clientId,
          secret: engine.createSecret(),
          name: engine.sanitizeName(msg.name, 'Host'),
          loadout: engine.sanitizeLoadout(msg.loadout)
        }],
        match: null,
        endedSummary: null
      };

      await engine.saveRoom(room);
      sendRaw(ws, { type: 'room:joined', youId: clientId, room: engine.publicRoomState(room) });
      return;
    }

    if (msg.type === 'room:join') {
      const code = String(msg.code || '').trim().toUpperCase();
      const room = engine.memRooms.get(code);
      if (!room) return sendRaw(ws, { type: 'room:error', error: `Room "${code}" not found.` });
      if (room.status !== 'WAITING') return sendRaw(ws, { type: 'room:error', error: 'Match has already started in that room.' });
      if (room.members.length >= room.config.maxPlayers) return sendRaw(ws, { type: 'room:error', error: 'Room is full.' });

      await cleanupWsClient(clientId);
      engine.wsSockets.set(clientId, ws);

      const slotNum = room.members.length + 1;
      const name = engine.sanitizeName(msg.name, `P${slotNum}`);
      const loadout = engine.sanitizeLoadout(msg.loadout);
      room.members.push({ id: clientId, secret: engine.createSecret(), name, loadout });
      await engine.saveRoom(room);

      sendRaw(ws, { type: 'room:joined', youId: clientId, room: engine.publicRoomState(room) });
      engine.broadcastRoomWs(room, {
        type: 'room:update',
        room: engine.publicRoomState(room),
        notice: `${name} joined the room`
      });
      return;
    }

    if (msg.type === 'room:leave') {
      await cleanupWsClient(clientId);
      engine.wsSockets.set(clientId, ws);
      sendRaw(ws, { type: 'room:left' });
      return;
    }

    const currentRoom = engine.findRoomForClientMem(clientId);
    if (!currentRoom) return;

    if (msg.type === 'room:start') {
      if (currentRoom.hostId !== clientId || currentRoom.status !== 'WAITING') return;
      if (currentRoom.members.length < 2) {
        return sendRaw(ws, { type: 'room:error', error: 'Need at least 2 real players to start.' });
      }
      engine.startServerMatch(currentRoom);
      await engine.saveRoom(currentRoom);
      startWsTick(currentRoom);
      return;
    }

    if (msg.type === 'room:rematch') {
      if (currentRoom.hostId !== clientId) return;
      stopWsTick(currentRoom.code);
      currentRoom.match = null;
      currentRoom.endedSummary = null;
      currentRoom.status = 'WAITING';
      await engine.saveRoom(currentRoom);
      engine.broadcastRoomWs(currentRoom, {
        type: 'room:update',
        room: engine.publicRoomState(currentRoom),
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
      player.inputDx = Number.isFinite(dx) ? engine.clamp(dx, -1, 1) : 0;
      player.inputDy = Number.isFinite(dy) ? engine.clamp(dy, -1, 1) : 0;
      if (Number.isFinite(angle)) player.angle = angle;
      return;
    }

    if (msg.type === 'player:fire') {
      const angle = Number(msg.angle);
      if (Number.isFinite(angle)) player.angle = angle;
      engine.fireServerGun(currentRoom, player);
      return;
    }

    if (msg.type === 'player:skill') {
      engine.activateServerSkill(currentRoom, player);
    }
  });

  ws.on('close', () => {
    cleanupWsClient(clientId).catch(() => {});
  });
});

server.listen(PORT, HOST, () => {
  console.log(`THE HUNT server + WebSocket listening on http://${HOST}:${PORT}`);
});
