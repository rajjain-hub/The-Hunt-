/**
 * THE HUNT — Complete game.js (Desktop Controls + Anti-Dogpile AI)
 * Vanilla JS + HTML5 Canvas
 */

(() => {
  'use strict';

  // ============================================================
  // 1. CONFIGURATION & CONSTANTS
  // ============================================================
  const CONFIG = {
    // World (~5 km central Indore / Rajwada tactical sector scaled to px)
    WORLD_WIDTH: 2400,
    WORLD_HEIGHT: 2400,
    GRID_SIZE: 120,

    // Player (Vanguard Recon / MK-14 Rifle)
    PLAYER_RADIUS: 18,
    PLAYER_MAX_HP: 100,
    PLAYER_WALK_SPEED: 220,
    PLAYER_SPRINT_SPEED: 320,
    PLAYER_MAG_SIZE: 20,
    PLAYER_RELOAD_MS: 1200,
    PLAYER_FIRE_COOLDOWN: 180,
    PLAYER_BULLET_SPEED: 900,
    PLAYER_BULLET_DAMAGE: 35,
    SPAWN_SHIELD_MS: 2000,

    // Enemy AI (Anti-Dogpile)
    MAX_ACTIVE_ATTACKERS: 2,
    BOT_RADIUS: 18,
    BOT_MAX_HP: 70,
    BOT_ALERT_RADIUS: 310,
    BOT_LOSE_RADIUS: 420,
    BOT_FIRE_COOLDOWN: 1100,
    BOT_REACTION_DELAY: 600,
    BOT_FLANK_DISTANCE: 190,
    BOT_MOVE_SPEED: 95,
    BOT_BULLET_SPEED: 460,
    BOT_BULLET_DAMAGE: 12,
    BOT_ACCURACY_SPREAD: 0.09,

    // Visual theme (dark navy & tactical silver/cyan)
    BG_COLOR: '#08111f',
    GRID_COLOR: 'rgba(130, 175, 220, 0.08)',
    WALL_FILL: '#152238',
    WALL_STROKE: '#2d476c',
    ACCENT_CYAN: '#38bdf8',
    ACCENT_RED: '#f87171',
    ACCENT_SILVER: '#cbd5e1'
  };

  // ============================================================
  // 2. CANVAS & DOM SETUP
  // ============================================================
  let canvas = document.getElementById('gameCanvas') || document.querySelector('canvas');
  if (!canvas) {
    canvas = document.createElement('canvas');
    canvas.id = 'gameCanvas';
    document.body.appendChild(canvas);
  }
  const ctx = canvas.getContext('2d');

  // Crisp crosshair & desktop selection lock
  canvas.style.cursor = 'crosshair';
  canvas.style.userSelect = 'none';
  canvas.style.display = 'block';

  function resizeCanvas() {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
  }
  window.addEventListener('resize', resizeCanvas);
  resizeCanvas();

  // ============================================================
  // 3. GAME STATE
  // ============================================================
  const state = {
    mode: 'menu', // 'menu' | 'playing' | 'paused' | 'eliminated' | 'victory'
    level: 1,
    score: 0,
    lastFrameTime: 0,
    rafId: null,
    noticeText: '',
    noticeUntil: 0
  };

  const camera = { x: 0, y: 0 };

  const keys = Object.create(null);
  const mouse = {
    screenX: canvas.width / 2,
    screenY: canvas.height / 2,
    worldX: canvas.width / 2,
    worldY: canvas.height / 2,
    down: false
  };

  let player = null;
  let enemies = [];
  let bullets = [];
  let obstacles = [];
  let objectives = [];
  let particles = [];

  // ============================================================
  // 4. MAP & LEVEL GENERATION (Central Indore / Rajwada Layout)
  // ============================================================
  function buildMap() {
    obstacles = [
      // Rajwada Palace central compound
      { x: 1020, y: 1020, w: 360, h: 120, label: 'RAJWADA' },
      { x: 1020, y: 1260, w: 120, h: 140, label: 'COURTYARD' },
      { x: 1260, y: 1260, w: 120, h: 140, label: 'GATE' },

      // Surrounding urban blocks
      { x: 420, y: 420, w: 260, h: 180, label: 'SARAFAS' },
      { x: 1720, y: 400, w: 280, h: 180, label: 'KANCH MANDIR' },
      { x: 380, y: 1580, w: 280, h: 200, label: 'GANDHI HALL' },
      { x: 1700, y: 1620, w: 260, h: 190, label: 'CHAPPAN' },

      // Cover walls / barriers
      { x: 840, y: 760, w: 180, h: 40 },
      { x: 1420, y: 760, w: 180, h: 40 },
      { x: 740, y: 1180, w: 50, h: 220 },
      { x: 1610, y: 1160, w: 50, h: 220 },
      { x: 960, y: 1680, w: 220, h: 45 },
      { x: 1280, y: 1680, w: 200, h: 45 }
    ];
  }

  function createPlayer() {
    return {
      x: 1200,
      y: 1920,
      radius: CONFIG.PLAYER_RADIUS,
      angle: -Math.PI / 2,
      hp: CONFIG.PLAYER_MAX_HP,
      maxHp: CONFIG.PLAYER_MAX_HP,
      ammo: CONFIG.PLAYER_MAG_SIZE,
      maxAmmo: CONFIG.PLAYER_MAG_SIZE,
      reloading: false,
      reloadEnd: 0,
      lastShot: 0,
      invulnUntil: performance.now() + CONFIG.SPAWN_SHIELD_MS
    };
  }

  function createEnemiesForLevel(level) {
    const spawnPoints = [
      { x: 900, y: 920 },
      { x: 1500, y: 920 },
      { x: 640, y: 1080 },
      { x: 1760, y: 1080 },
      { x: 580, y: 660 },
      { x: 1820, y: 660 },
      { x: 1200, y: 760 },
      { x: 860, y: 1500 },
      { x: 1540, y: 1500 },
      { x: 1200, y: 480 }
    ];

    const count = Math.min(4 + level, spawnPoints.length);
    const list = [];

    for (let i = 0; i < count; i++) {
      const sp = spawnPoints[i];
      list.push({
        id: i + 1,
        x: sp.x,
        y: sp.y,
        homeX: sp.x,
        homeY: sp.y,
        patrolAngle: (i * Math.PI) / 3,
        flankDir: i % 2 === 0 ? 1 : -1,
        radius: CONFIG.BOT_RADIUS,
        angle: Math.PI / 2,
        hp: CONFIG.BOT_MAX_HP + (level - 1) * 10,
        maxHp: CONFIG.BOT_MAX_HP + (level - 1) * 10,
        alive: true,
        state: 'patrol', // 'patrol' | 'attack' | 'flank'
        alertTime: null,
        lastShot: 0
      });
    }
    return list;
  }

  function createObjectives() {
    return [
      { x: 1200, y: 1200, radius: 26, label: 'INTEL NODE', active: true, done: false }
    ];
  }

  function startLevel(level = state.level) {
    state.level = level;
    state.mode = 'playing';
    bullets = [];
    particles = [];
    buildMap();
    player = createPlayer();
    enemies = createEnemiesForLevel(level);
    objectives = createObjectives();

    mouse.down = false;
    for (const k in keys) keys[k] = false;

    showNotice(`LEVEL ${level} — 2S SPAWN SHIELD ACTIVE`, 2000);
    updateCamera();
    syncMenuOverlays();
  }

  function showNotice(text, durationMs = 1800) {
    state.noticeText = text;
    state.noticeUntil = performance.now() + durationMs;
  }

  // ============================================================
  // 5. DESKTOP CONTROLS (WASD + Mouse Aim + Left Click)
  // ============================================================
  function updateMouseFromEvent(e) {
    const rect = canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return;

    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;

    mouse.screenX = (e.clientX - rect.left) * scaleX;
    mouse.screenY = (e.clientY - rect.top) * scaleY;
  }

  window.addEventListener('keydown', (e) => {
    const k = e.key.toLowerCase();
    keys[k] = true;

    if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k)) {
      e.preventDefault();
    }

    if (e.repeat) return;

    if (state.mode === 'playing') {
      if (k === 'r') startReload();
      if (k === 'e') tryInteract();
      if (k === 'p' || k === 'escape') togglePause();
    } else if (state.mode === 'paused') {
      if (k === 'p' || k === 'escape') togglePause();
    } else if (state.mode === 'eliminated' || state.mode === 'victory') {
      if (k === 'enter') startLevel(state.mode === 'victory' ? state.level + 1 : state.level);
    }
  });

  window.addEventListener('keyup', (e) => {
    keys[e.key.toLowerCase()] = false;
  });

  canvas.addEventListener('mousemove', updateMouseFromEvent);
  window.addEventListener('mousemove', (e) => {
    if (mouse.down) updateMouseFromEvent(e);
  });

  canvas.addEventListener('mousedown', (e) => {
    if (e.button === 0 && state.mode === 'playing') {
      mouse.down = true;
      updateMouseFromEvent(e);
    }
  });

  window.addEventListener('mouseup', (e) => {
    if (e.button === 0) mouse.down = false;
  });

  window.addEventListener('blur', () => {
    mouse.down = false;
    for (const k in keys) keys[k] = false;
  });

  canvas.addEventListener('contextmenu', (e) => e.preventDefault());

  function togglePause() {
    if (state.mode === 'playing') {
      state.mode = 'paused';
      mouse.down = false;
    } else if (state.mode === 'paused') {
      state.mode = 'playing';
      state.lastFrameTime = performance.now();
    }
    syncMenuOverlays();
  }

  // ============================================================
  // 6. COLLISION & LINE-OF-SIGHT HELPERS
  // ============================================================
  function clamp(v, min, max) {
    return Math.max(min, Math.min(max, v));
  }

  function resolveCircleObstacles(x, y, radius) {
    let rx = clamp(x, radius, CONFIG.WORLD_WIDTH - radius);
    let ry = clamp(y, radius, CONFIG.WORLD_HEIGHT - radius);

    for (const rect of obstacles) {
      const closestX = clamp(rx, rect.x, rect.x + rect.w);
      const closestY = clamp(ry, rect.y, rect.y + rect.h);
      const dx = rx - closestX;
      const dy = ry - closestY;
      const distSq = dx * dx + dy * dy;

      if (distSq < radius * radius) {
        const dist = Math.sqrt(distSq) || 0.001;
        const overlap = radius - dist;
        rx += (dx / dist) * overlap;
        ry += (dy / dist) * overlap;
      }
    }
    return { x: rx, y: ry };
  }

  function pointInRect(x, y, rect) {
    return x >= rect.x && x <= rect.x + rect.w && y >= rect.y && y <= rect.y + rect.h;
  }

  function segmentIntersectsRect(x1, y1, x2, y2, rect) {
    let t0 = 0;
    let t1 = 1;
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

  function isPlayerInvulnerable(now) {
    return Boolean(player && player.invulnUntil && now < player.invulnUntil);
  }

  // ============================================================
  // 7. PLAYER ACTIONS
  // ============================================================
  function startReload() {
    if (!player || player.reloading || player.ammo >= player.maxAmmo) return;
    player.reloading = true;
    player.reloadEnd = performance.now() + CONFIG.PLAYER_RELOAD_MS;
    showNotice('RELOADING...', CONFIG.PLAYER_RELOAD_MS);
  }

  function tryInteract() {
    if (!player) return;
    for (const obj of objectives) {
      if (!obj.active || obj.done) continue;
      const dist = Math.hypot(player.x - obj.x, player.y - obj.y);
      if (dist <= 75) {
        obj.done = true;
        state.score += 250;
        showNotice('INTEL SECURED (+250)', 1800);
        checkVictory();
        return;
      }
    }
  }

  function firePlayerBullet(now) {
    if (player.reloading) return;
    if (player.ammo <= 0) {
      startReload();
      return;
    }
    if (now - player.lastShot < CONFIG.PLAYER_FIRE_COOLDOWN) return;

    player.lastShot = now;
    player.ammo -= 1;

    const muzzleDist = player.radius + 10;
    const bx = player.x + Math.cos(player.angle) * muzzleDist;
    const by = player.y + Math.sin(player.angle) * muzzleDist;

    bullets.push({
      x: bx,
      y: by,
      vx: Math.cos(player.angle) * CONFIG.PLAYER_BULLET_SPEED,
      vy: Math.sin(player.angle) * CONFIG.PLAYER_BULLET_SPEED,
      damage: CONFIG.PLAYER_BULLET_DAMAGE,
      fromPlayer: true,
      life: 1.4
    });

    spawnMuzzleFlash(bx, by, CONFIG.ACCENT_CYAN);
  }

  function spawnMuzzleFlash(x, y, color) {
    for (let i = 0; i < 4; i++) {
      const a = Math.random() * Math.PI * 2;
      const s = 40 + Math.random() * 90;
      particles.push({
        x,
        y,
        vx: Math.cos(a) * s,
        vy: Math.sin(a) * s,
        life: 0.12 + Math.random() * 0.1,
        maxLife: 0.22,
        color
      });
    }
  }

  // ============================================================
  // 8. UPDATE LOOP (Player, Anti-Dogpile AI, Bullets)
  // ============================================================
  function updatePlayer(dt, now) {
    if (player.reloading && now >= player.reloadEnd) {
      player.reloading = false;
      player.ammo = player.maxAmmo;
    }

    let dx = 0;
    let dy = 0;
    if (keys['w'] || keys['arrowup']) dy -= 1;
    if (keys['s'] || keys['arrowdown']) dy += 1;
    if (keys['a'] || keys['arrowleft']) dx -= 1;
    if (keys['d'] || keys['arrowright']) dx += 1;

    if (dx !== 0 || dy !== 0) {
      const len = Math.hypot(dx, dy);
      const speed = keys['shift'] ? CONFIG.PLAYER_SPRINT_SPEED : CONFIG.PLAYER_WALK_SPEED;
      const resolved = resolveCircleObstacles(
        player.x + (dx / len) * speed * dt,
        player.y + (dy / len) * speed * dt,
        player.radius
      );
      player.x = resolved.x;
      player.y = resolved.y;
    }

    // Update camera smoothly so mouse world coords match exact player aim
    updateCamera();
    mouse.worldX = mouse.screenX + camera.x;
    mouse.worldY = mouse.screenY + camera.y;
    player.angle = Math.atan2(mouse.worldY - player.y, mouse.worldX - player.x);

    if (mouse.down) {
      firePlayerBullet(now);
    }
  }

  function updateCamera() {
    if (!player) return;
    const targetX = player.x - canvas.width / 2;
    const targetY = player.y - canvas.height / 2;
    camera.x = clamp(targetX, 0, Math.max(0, CONFIG.WORLD_WIDTH - canvas.width));
    camera.y = clamp(targetY, 0, Math.max(0, CONFIG.WORLD_HEIGHT - canvas.height));
  }

  function updateEnemies(dt, now) {
    const sorted = enemies
      .filter((bot) => bot.alive)
      .map((bot) => ({
        bot,
        dist: Math.hypot(player.x - bot.x, player.y - bot.y)
      }))
      .sort((a, b) => a.dist - b.dist);

    let activeAttackers = 0;

    for (const { bot, dist } of sorted) {
      const detectRadius = bot.alertTime !== null ? CONFIG.BOT_LOSE_RADIUS : CONFIG.BOT_ALERT_RADIUS;
      const canSee = dist <= detectRadius && hasLineOfSight(bot, player);

      if (canSee) {
        if (bot.alertTime === null) bot.alertTime = now;
        bot.angle = Math.atan2(player.y - bot.y, player.x - bot.x);

        if (activeAttackers < CONFIG.MAX_ACTIVE_ATTACKERS) {
          activeAttackers++;
          bot.state = 'attack';

          // Keep a comfortable firing distance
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
          const cooledDown = now - bot.lastShot >= CONFIG.BOT_FIRE_COOLDOWN;

          if (reacted && cooledDown && !isPlayerInvulnerable(now)) {
            bot.lastShot = now;
            const spread = (Math.random() - 0.5) * CONFIG.BOT_ACCURACY_SPREAD;
            const fireAngle = bot.angle + spread;
            const bx = bot.x + Math.cos(fireAngle) * (bot.radius + 8);
            const by = bot.y + Math.sin(fireAngle) * (bot.radius + 8);

            bullets.push({
              x: bx,
              y: by,
              vx: Math.cos(fireAngle) * CONFIG.BOT_BULLET_SPEED,
              vy: Math.sin(fireAngle) * CONFIG.BOT_BULLET_SPEED,
              damage: CONFIG.BOT_BULLET_DAMAGE,
              fromPlayer: false,
              life: 1.5
            });
            spawnMuzzleFlash(bx, by, CONFIG.ACCENT_RED);
          }
        } else {
          // Extra bots circle / flank instead of collectively firing
          bot.state = 'flank';
          const flankAngle = bot.angle + bot.flankDir * (Math.PI / 2);
          if (dist > CONFIG.BOT_FLANK_DISTANCE) {
            const moved = resolveCircleObstacles(
              bot.x + Math.cos(flankAngle) * CONFIG.BOT_MOVE_SPEED * 0.5 * dt,
              bot.y + Math.sin(flankAngle) * CONFIG.BOT_MOVE_SPEED * 0.5 * dt,
              bot.radius
            );
            bot.x = moved.x;
            bot.y = moved.y;
          }
        }
      } else {
        bot.alertTime = null;
        bot.state = 'patrol';
        bot.patrolAngle += dt * 0.6;
        const targetX = bot.homeX + Math.cos(bot.patrolAngle) * 70;
        const targetY = bot.homeY + Math.sin(bot.patrolAngle) * 70;
        const angle = Math.atan2(targetY - bot.y, targetX - bot.x);
        bot.angle = angle;
        const moved = resolveCircleObstacles(
          bot.x + Math.cos(angle) * CONFIG.BOT_MOVE_SPEED * 0.4 * dt,
          bot.y + Math.sin(angle) * CONFIG.BOT_MOVE_SPEED * 0.4 * dt,
          bot.radius
        );
        bot.x = moved.x;
        bot.y = moved.y;
      }
    }
  }

  function updateBullets(dt, now) {
    for (let i = bullets.length - 1; i >= 0; i--) {
      const b = bullets[i];
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.life -= dt;

      if (
        b.life <= 0 ||
        b.x < 0 ||
        b.y < 0 ||
        b.x > CONFIG.WORLD_WIDTH ||
        b.y > CONFIG.WORLD_HEIGHT
      ) {
        bullets.splice(i, 1);
        continue;
      }

      // Hit wall?
      if (obstacles.some((obs) => pointInRect(b.x, b.y, obs))) {
        spawnMuzzleFlash(b.x, b.y, CONFIG.ACCENT_SILVER);
        bullets.splice(i, 1);
        continue;
      }

      if (b.fromPlayer) {
        let hit = false;
        for (const bot of enemies) {
          if (!bot.alive) continue;
          if (Math.hypot(b.x - bot.x, b.y - bot.y) <= bot.radius + 4) {
            bot.hp -= b.damage;
            spawnMuzzleFlash(b.x, b.y, CONFIG.ACCENT_RED);
            hit = true;
            if (bot.hp <= 0) {
              bot.alive = false;
              state.score += 100;
              checkVictory();
            }
            break;
          }
        }
        if (hit) bullets.splice(i, 1);
      } else {
        if (Math.hypot(b.x - player.x, b.y - player.y) <= player.radius + 4) {
          if (!isPlayerInvulnerable(now)) {
            player.hp = Math.max(0, player.hp - b.damage);
            spawnMuzzleFlash(b.x, b.y, CONFIG.ACCENT_RED);
            if (player.hp <= 0) {
              state.mode = 'eliminated';
              mouse.down = false;
              syncMenuOverlays();
            }
          }
          bullets.splice(i, 1);
        }
      }
    }
  }

  function updateParticles(dt) {
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.life -= dt;
      if (p.life <= 0) particles.splice(i, 1);
    }
  }

  function checkVictory() {
    const aliveBots = enemies.filter((b) => b.alive).length;
    if (aliveBots === 0 && state.mode === 'playing') {
      state.mode = 'victory';
      mouse.down = false;
      syncMenuOverlays();
    }
  }

  // ============================================================
  // 9. RENDERING
  // ============================================================
  function render(now) {
    ctx.fillStyle = CONFIG.BG_COLOR;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.save();
    ctx.translate(-camera.x, -camera.y);

    // Tactical grid
    ctx.strokeStyle = CONFIG.GRID_COLOR;
    ctx.lineWidth = 1;
    const startX = Math.floor(camera.x / CONFIG.GRID_SIZE) * CONFIG.GRID_SIZE;
    const startY = Math.floor(camera.y / CONFIG.GRID_SIZE) * CONFIG.GRID_SIZE;
    for (let x = startX; x < camera.x + canvas.width + CONFIG.GRID_SIZE; x += CONFIG.GRID_SIZE) {
      ctx.beginPath();
      ctx.moveTo(x, camera.y);
      ctx.lineTo(x, camera.y + canvas.height);
      ctx.stroke();
    }
    for (let y = startY; y < camera.y + canvas.height + CONFIG.GRID_SIZE; y += CONFIG.GRID_SIZE) {
      ctx.beginPath();
      ctx.moveTo(camera.x, y);
      ctx.lineTo(camera.x + canvas.width, y);
      ctx.stroke();
    }

    // World border
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 4;
    ctx.strokeRect(0, 0, CONFIG.WORLD_WIDTH, CONFIG.WORLD_HEIGHT);

    // Objectives
    for (const obj of objectives) {
      if (!obj.active || obj.done) continue;
      ctx.strokeStyle = CONFIG.ACCENT_CYAN;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(obj.x, obj.y, obj.radius, 0, Math.PI * 2);
      ctx.stroke();

      ctx.fillStyle = 'rgba(56, 189, 248, 0.16)';
      ctx.fill();

      ctx.fillStyle = '#e2e8f0';
      ctx.font = 'bold 11px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('PRESS [E] — ' + obj.label, obj.x, obj.y - obj.radius - 10);
    }

    // Obstacles / Landmarks
    for (const rect of obstacles) {
      ctx.fillStyle = CONFIG.WALL_FILL;
      ctx.strokeStyle = CONFIG.WALL_STROKE;
      ctx.lineWidth = 2;
      ctx.fillRect(rect.x, rect.y, rect.w, rect.h);
      ctx.strokeRect(rect.x, rect.y, rect.w, rect.h);

      if (rect.label) {
        ctx.fillStyle = 'rgba(203, 213, 225, 0.45)';
        ctx.font = 'bold 12px system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(rect.label, rect.x + rect.w / 2, rect.y + rect.h / 2 + 4);
      }
    }

    // Enemies
    for (const bot of enemies) {
      if (!bot.alive) continue;
      ctx.save();
      ctx.translate(bot.x, bot.y);
      ctx.rotate(bot.angle);

      ctx.fillStyle = bot.state === 'attack' ? '#dc2626' : bot.state === 'flank' ? '#f59e0b' : '#64748b';
      ctx.beginPath();
      ctx.arc(0, 0, bot.radius, 0, Math.PI * 2);
      ctx.fill();

      // Gun barrel
      ctx.fillStyle = '#e2e8f0';
      ctx.fillRect(6, -3, 18, 6);
      ctx.restore();

      // Mini HP bar
      const pct = Math.max(0, bot.hp / bot.maxHp);
      ctx.fillStyle = 'rgba(15, 23, 42, 0.8)';
      ctx.fillRect(bot.x - 18, bot.y - bot.radius - 12, 36, 4);
      ctx.fillStyle = '#ef4444';
      ctx.fillRect(bot.x - 18, bot.y - bot.radius - 12, 36 * pct, 4);
    }

    // Player (Vanguard Recon)
    if (player) {
      if (isPlayerInvulnerable(now)) {
        ctx.strokeStyle = 'rgba(56, 189, 248, 0.7)';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(player.x, player.y, player.radius + 9, 0, Math.PI * 2);
        ctx.stroke();
      }

      ctx.save();
      ctx.translate(player.x, player.y);
      ctx.rotate(player.angle);

      // Operator body
      ctx.fillStyle = '#1e3a8a';
      ctx.strokeStyle = CONFIG.ACCENT_CYAN;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, player.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Visor
      ctx.fillStyle = '#2dd4bf';
      ctx.fillRect(4, -7, 8, 14);

      // MK-14 Rifle
      ctx.fillStyle = CONFIG.ACCENT_SILVER;
      ctx.fillRect(6, 5, 22, 5);
      ctx.restore();
    }

    // Bullets
    for (const b of bullets) {
      ctx.fillStyle = b.fromPlayer ? CONFIG.ACCENT_CYAN : CONFIG.ACCENT_RED;
      ctx.beginPath();
      ctx.arc(b.x, b.y, b.fromPlayer ? 4 : 4.5, 0, Math.PI * 2);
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

    // HUD & Status Overlays (Screen space)
    if (state.mode === 'playing' || state.mode === 'paused') {
      renderHUD(now);
    }

    if (state.mode === 'menu' && !document.getElementById('mainMenu')) {
      renderCanvasOverlay('THE HUNT', 'Click to deploy in Solo Level 1', 'PLAY SOLO');
    } else if (state.mode === 'paused') {
      renderCanvasOverlay('PAUSED', 'Press P or Esc to resume', 'RESUME');
    } else if (state.mode === 'eliminated' && !document.getElementById('eliminatedModal')) {
      renderCanvasOverlay('YOU WERE TAKEN OUT', 'Caught in the crossfire across Indore.', 'RETRY LEVEL');
    } else if (state.mode === 'victory') {
      renderCanvasOverlay('SECTOR CLEARED', `Level ${state.level} Complete — Score: ${state.score}`, 'NEXT LEVEL');
    }
  }

  function renderHUD(now) {
    const aliveBots = enemies.filter((b) => b.alive).length;

    // Top-left health & ammo bar
    ctx.fillStyle = 'rgba(10, 20, 38, 0.78)';
    ctx.fillRect(18, 18, 220, 68);
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.3)';
    ctx.lineWidth = 1;
    ctx.strokeRect(18, 18, 220, 68);

    ctx.fillStyle = '#e2e8f0';
    ctx.font = 'bold 12px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(`HP  ${Math.ceil(player.hp)} / ${player.maxHp}`, 30, 39);

    ctx.fillStyle = '#1e293b';
    ctx.fillRect(30, 46, 196, 8);
    ctx.fillStyle = player.hp > 35 ? '#22c55e' : '#ef4444';
    ctx.fillRect(30, 46, 196 * (player.hp / player.maxHp), 8);

    const ammoText = player.reloading ? 'RELOADING...' : `MK-14  ${player.ammo}/${player.maxAmmo}`;
    ctx.fillStyle = CONFIG.ACCENT_SILVER;
    ctx.fillText(ammoText, 30, 74);

    // Top-right mission info
    ctx.fillStyle = 'rgba(10, 20, 38, 0.78)';
    ctx.fillRect(canvas.width - 210, 18, 192, 54);
    ctx.strokeRect(canvas.width - 210, 18, 192, 54);
    ctx.fillStyle = '#f8fafc';
    ctx.textAlign = 'right';
    ctx.fillText(`LEVEL ${state.level}  •  HOSTILES: ${aliveBots}`, canvas.width - 30, 40);
    ctx.fillStyle = CONFIG.ACCENT_CYAN;
    ctx.fillText(`SCORE: ${state.score}`, canvas.width - 30, 60);

    // Brief status banner
    if (now < state.noticeUntil && state.noticeText) {
      ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
      ctx.fillRect(canvas.width / 2 - 150, 24, 300, 32);
      ctx.fillStyle = CONFIG.ACCENT_CYAN;
      ctx.textAlign = 'center';
      ctx.font = 'bold 12px system-ui, sans-serif';
      ctx.fillText(state.noticeText, canvas.width / 2, 44);
    }

    // Bottom-center desktop controls hint
    ctx.fillStyle = 'rgba(203, 213, 225, 0.55)';
    ctx.textAlign = 'center';
    ctx.font = '11px system-ui, sans-serif';
    ctx.fillText('WASD Move • Shift Sprint • Mouse Aim • Left Click Shoot • R Reload • E Interact • Esc Pause', canvas.width / 2, canvas.height - 16);
  }

  function renderCanvasOverlay(title, subtitle, buttonText) {
    ctx.fillStyle = 'rgba(4, 9, 20, 0.72)';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.fillStyle = '#f8fafc';
    ctx.textAlign = 'center';
    ctx.font = 'bold 34px system-ui, sans-serif';
    ctx.fillText(title, canvas.width / 2, canvas.height / 2 - 28);

    ctx.fillStyle = '#94a3b8';
    ctx.font = '15px system-ui, sans-serif';
    ctx.fillText(subtitle, canvas.width / 2, canvas.height / 2 + 8);

    ctx.fillStyle = '#e2e8f0';
    ctx.fillRect(canvas.width / 2 - 100, canvas.height / 2 + 34, 200, 44);
    ctx.fillStyle = '#0f172a';
    ctx.font = 'bold 14px system-ui, sans-serif';
    ctx.fillText(buttonText, canvas.width / 2, canvas.height / 2 + 61);
  }

  // Fallback canvas click handler if DOM menu buttons aren't present
  canvas.addEventListener('click', () => {
    if (state.mode === 'menu' && !document.getElementById('mainMenu')) {
      startLevel(1);
    } else if (state.mode === 'paused') {
      togglePause();
    } else if (state.mode === 'eliminated' && !document.getElementById('eliminatedModal')) {
      startLevel(state.level);
    } else if (state.mode === 'victory') {
      startLevel(state.level + 1);
    }
  });

  // ============================================================
  // 10. OPTIONAL DOM MENU HOOKS (Matches Existing HTML Buttons)
  // ============================================================
  function syncMenuOverlays() {
    const mainMenu = document.getElementById('mainMenu');
    const elimModal = document.getElementById('eliminatedModal');

    if (mainMenu) mainMenu.style.display = state.mode === 'menu' ? '' : 'none';
    if (elimModal) elimModal.style.display = state.mode === 'eliminated' ? '' : 'none';
  }

  function wireOptionalButtons() {
    const soloBtn = document.getElementById('soloBtn') || document.querySelector('[data-action="solo"]');
    if (soloBtn) soloBtn.addEventListener('click', () => startLevel(state.level));

    const retryBtn = document.getElementById('retryBtn') || document.querySelector('[data-action="retry"]');
    if (retryBtn) retryBtn.addEventListener('click', () => startLevel(state.level));

    const menuBtn = document.getElementById('menuBtn') || document.querySelector('[data-action="menu"]');
    if (menuBtn) menuBtn.addEventListener('click', () => {
      state.mode = 'menu';
      syncMenuOverlays();
    });
  }

  // Expose minimal API for your existing HTML inline onclick handlers
  window.TheHunt = {
    startLevel,
    retryLevel: () => startLevel(state.level),
    mainMenu: () => {
      state.mode = 'menu';
      syncMenuOverlays();
    },
    togglePause
  };

  // ============================================================
  // 11. MAIN GAME LOOP
  // ============================================================
  function loop(now) {
    const rawDt = (now - (state.lastFrameTime || now)) / 1000;
    state.lastFrameTime = now;
    const dt = Math.min(rawDt, 0.05); // Cap delta time to avoid tab-switch jumps

    if (state.mode === 'playing') {
      updatePlayer(dt, now);
      updateEnemies(dt, now);
      updateBullets(dt, now);
      updateParticles(dt);
    }

    render(now);
    state.rafId = requestAnimationFrame(loop);
  }

  // Boot
  wireOptionalButtons();
  buildMap();
  player = createPlayer();
  enemies = createEnemiesForLevel(1);
  objectives = createObjectives();
  syncMenuOverlays();
  state.lastFrameTime = performance.now();
  state.rafId = requestAnimationFrame(loop);
})();
