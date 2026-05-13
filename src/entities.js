import { C } from './constants.js';
import { SFX } from './sfx.js';
import { tileAt, isSolid } from './map.js';
import { applyGravity, moveX, moveY } from './physics.js';
import { damagePlayer } from './player.js';

export function makeEntity(x, y, w, h, type) {
  return { x, y, w, h, vx: 0, vy: 0, type, onGround: false, onUpdate: null, dead: false, data: {}, noPhysics: false };
}

export function updateEntities(state) {
  for (const ent of state.entities) {
    if (ent.dead) continue;
    if (ent.onUpdate) ent.onUpdate(state, ent);
    if (!ent.noPhysics) {
      applyGravity(ent);
      moveX(state, ent, ent.vx);
      moveY(state, ent, ent.vy);
    }
  }
  state.entities = state.entities.filter(e => !e.dead);
}

export function makeBullet(x, y, vx, vy) {
  const ent = makeEntity(x, y, 2, 2, 'bullet');
  ent.noPhysics = true;
  ent.vx = vx; ent.vy = vy;
  ent.data = { dist: 0 };
  ent.onUpdate = (state, e) => {
    e.x += e.vx;
    e.y += e.vy;
    e.data.dist += Math.hypot(e.vx, e.vy);
    if (e.data.dist > 400) { e.dead = true; return; }
    const tx = Math.floor((e.x + 1) / C.TW);
    const ty = Math.floor((e.y + 1) / C.TH);
    if (tileAt(state.level.tiles, tx, ty) !== C.TILE.EMPTY) { e.dead = true; return; }
    for (const other of state.entities) {
      if (other === e || other.type !== 'enemy' || other.dead) continue;
      if (e.x < other.x + other.w && e.x + e.w > other.x &&
          e.y < other.y + other.h && e.y + e.h > other.y) {
        other.dead = true;
        e.dead = true;
        return;
      }
    }
  };
  return ent;
}

export function makeJumper(x, y) {
  const ent = makeEntity(x, y, 7, 7, 'jumper');
  ent.data = { dir: 1, speed: 1.25 };
  ent.vx = 1.25;
  ent.onUpdate = (state, e) => {
    if (e.vx === 0) { e.data.dir *= -1; e.vx = e.data.speed * e.data.dir; }
    if (e.onGround) {
      e.vy = -3.8;
      e.vx = e.data.speed * e.data.dir;
    }
    const dx = state.player.x - e.x;
    const dy = state.player.y - e.y;
    if (Math.abs(dx) < 8 && Math.abs(dy) < 8) damagePlayer(state);
  };
  return ent;
}

export function makeEnemy(x, y) {
  const ent = makeEntity(x, y, 14, 8, 'enemy');
  ent.data = { dir: 1, speed: 0.5 };
  ent.vx = 0.5;
  ent.onUpdate = (state, e) => {
    let turn = e.vx === 0;
    if (!turn && e.onGround) {
      const groundTY = Math.floor((e.y + e.h) / C.TH);
      const leadTX = e.data.dir > 0
        ? Math.floor((e.x + e.w - 1) / C.TW) + 1
        : Math.floor(e.x / C.TW) - 1;
      if (!isSolid(state.level.tiles, leadTX, groundTY)) turn = true;
    }
    if (turn) e.data.dir *= -1;
    e.vx = e.data.speed * e.data.dir;
    const p = state.player;
    if (p.x < e.x + e.w && p.x + p.w > e.x && p.y < e.y + e.h && p.y + p.h > e.y)
      damagePlayer(state);
  };
  return ent;
}

export function makeCoin(x, y) {
  const ent = makeEntity(x + 1, y + 1, 6, 6, 'coin');
  ent.noPhysics = true;
  ent.data = { baseY: y + 1 };
  ent.onUpdate = (state, e) => {
    e.y = e.data.baseY + Math.sin(state.frameCount * 0.07) * 2;
    const p = state.player;
    if (p.x < e.x + e.w && p.x + p.w > e.x && p.y < e.y + e.h && p.y + p.h > e.y) {
      e.dead = true;
      state.score += 1;
      SFX.coin();
      for (let i = 0; i < 6; i++) {
        state.particles.push({
          x: e.x + 3, y: e.y + 3,
          vx: (Math.random() - 0.5) * 2.5, vy: -(0.8 + Math.random() * 1.2),
          life: 12 + Math.floor(Math.random() * 6), maxLife: 18,
          color: '#ffdd00',
        });
      }
    }
  };
  return ent;
}

export function makeBigCoin(x, y) {
  const ent = makeEntity(x, y, 8, 8, 'bigcoin');
  ent.noPhysics = true;
  ent.data = { baseY: y };
  ent.onUpdate = (state, e) => {
    e.y = e.data.baseY + Math.sin(state.frameCount * 0.07) * 2;
    const p = state.player;
    if (p.x < e.x + e.w && p.x + p.w > e.x && p.y < e.y + e.h && p.y + p.h > e.y) {
      e.dead = true;
      state.score += 5;
      SFX.bigCoin();
      for (let i = 0; i < 10; i++) {
        state.particles.push({
          x: e.x + 4, y: e.y + 4,
          vx: (Math.random() - 0.5) * 3.5, vy: -(1 + Math.random() * 1.5),
          life: 14 + Math.floor(Math.random() * 8), maxLife: 22,
          color: '#ffaa00',
        });
      }
    }
  };
  return ent;
}

export function makeShop(x, y) {
  const ent = makeEntity(x, y, 40, 64, 'shop');
  ent.noPhysics = true;
  return ent;
}

export function makeTree(groundX, groundY, variant) {
  const ent = makeEntity(groundX, groundY - 48, 16, 48, 'tree');
  ent.noPhysics = true;
  ent.data.variant = variant !== undefined ? variant : 0;
  return ent;
}

export function drawTree(ctx, sx, sy, variant) {
  if (variant === 0) {
    ctx.fillStyle = '#1c0a02'; ctx.fillRect(sx+9,  sy+22, 1, 26);
    ctx.fillStyle = '#3a1c0a'; ctx.fillRect(sx+6,  sy+22, 4, 26);
    ctx.fillStyle = '#5c3416'; ctx.fillRect(sx+6,  sy+22, 1, 25);
    ctx.fillStyle = '#2a1206';
    ctx.fillRect(sx+7, sy+28, 2, 1);
    ctx.fillRect(sx+6, sy+34, 3, 1);
    ctx.fillRect(sx+7, sy+40, 2, 1);
    ctx.fillStyle = '#2e1606';
    ctx.fillRect(sx+5, sy+44, 6, 4);
    ctx.fillRect(sx+4, sy+46, 1, 2);
    ctx.fillRect(sx+11, sy+46, 1, 2);
    ctx.fillStyle = '#142e06';
    ctx.fillRect(sx+5,  sy+0,  6,  1);
    ctx.fillRect(sx+3,  sy+1, 10,  1);
    ctx.fillRect(sx+1,  sy+2, 14,  1);
    ctx.fillRect(sx+0,  sy+3, 16, 13);
    ctx.fillRect(sx+0,  sy+16, 15,  1);
    ctx.fillRect(sx+1,  sy+17, 13,  1);
    ctx.fillRect(sx+2,  sy+18, 11,  1);
    ctx.fillRect(sx+3,  sy+19,  9,  1);
    ctx.fillRect(sx+4,  sy+20,  7,  1);
    ctx.fillRect(sx+5,  sy+21,  5,  1);
    ctx.fillRect(sx+6,  sy+22,  4,  1);
    ctx.fillStyle = '#244c10';
    ctx.fillRect(sx+4,  sy+1,  8,  1);
    ctx.fillRect(sx+2,  sy+2, 12,  1);
    ctx.fillRect(sx+1,  sy+3, 14, 13);
    ctx.fillRect(sx+1,  sy+16, 13,  1);
    ctx.fillRect(sx+2,  sy+17, 11,  1);
    ctx.fillRect(sx+3,  sy+18,  9,  1);
    ctx.fillRect(sx+4,  sy+19,  7,  1);
    ctx.fillRect(sx+5,  sy+20,  5,  1);
    ctx.fillRect(sx+6,  sy+21,  3,  1);
    ctx.fillStyle = '#3a7018';
    ctx.fillRect(sx+5,  sy+2,  6,  1);
    ctx.fillRect(sx+3,  sy+3, 10,  1);
    ctx.fillRect(sx+2,  sy+4, 12,  9);
    ctx.fillRect(sx+2,  sy+13, 10,  1);
    ctx.fillStyle = '#1a3a0a';
    ctx.fillRect(sx+2,  sy+14, 11,  3);
    ctx.fillRect(sx+3,  sy+17,  9,  1);
    ctx.fillRect(sx+4,  sy+18,  7,  1);
    ctx.fillRect(sx+5,  sy+19,  5,  1);
    ctx.fillRect(sx+6,  sy+20,  3,  1);
    ctx.fillStyle = '#0e2006';
    ctx.fillRect(sx+3,  sy+15,  9,  1);
    ctx.fillRect(sx+4,  sy+16,  7,  1);
    ctx.fillStyle = '#5aaa20';
    ctx.fillRect(sx+4,  sy+2,  6,  1);
    ctx.fillRect(sx+3,  sy+3,  7,  1);
    ctx.fillRect(sx+2,  sy+4,  7,  3);
    ctx.fillRect(sx+3,  sy+7,  5,  2);
    ctx.fillRect(sx+4,  sy+9,  3,  1);
    ctx.fillStyle = '#5aaa20';
    ctx.fillRect(sx+9,  sy+3,  5,  1);
    ctx.fillRect(sx+8,  sy+4,  6,  3);
    ctx.fillRect(sx+9,  sy+7,  5,  2);
    ctx.fillRect(sx+10, sy+9,  3,  1);
    ctx.fillStyle = '#7ed030';
    ctx.fillRect(sx+5,  sy+2,  4,  1);
    ctx.fillRect(sx+4,  sy+3,  4,  1);
    ctx.fillRect(sx+3,  sy+4,  4,  2);
    ctx.fillRect(sx+10, sy+3,  3,  1);
    ctx.fillRect(sx+9,  sy+4,  4,  2);
    ctx.fillRect(sx+10, sy+6,  2,  1);
    ctx.fillStyle = '#a0e840';
    ctx.fillRect(sx+6,  sy+2,  2,  1);
    ctx.fillRect(sx+5,  sy+3,  2,  1);
    ctx.fillRect(sx+11, sy+4,  1,  1);
    ctx.fillRect(sx+10, sy+5,  1,  1);
  } else {
    ctx.fillStyle = '#1e0e04'; ctx.fillRect(sx+9,  sy+36, 1,  12);
    ctx.fillStyle = '#3a1c08'; ctx.fillRect(sx+6,  sy+36, 4,  12);
    ctx.fillStyle = '#5e3010'; ctx.fillRect(sx+6,  sy+36, 1,  11);
    ctx.fillStyle = '#0c2006';
    ctx.fillRect(sx+1, sy+24, 14, 18); ctx.fillRect(sx+0, sy+32, 16, 8);
    ctx.fillStyle = '#164808';
    ctx.fillRect(sx+2, sy+25, 12, 17); ctx.fillRect(sx+1, sy+32, 14, 7);
    ctx.fillStyle = '#205e0c';
    ctx.fillRect(sx+2, sy+25, 7,  6);  ctx.fillRect(sx+1, sy+32, 8,  4);
    ctx.fillStyle = '#2c7c12';
    ctx.fillRect(sx+2, sy+25, 4,  3);  ctx.fillRect(sx+1, sy+32, 5,  2);
    ctx.fillStyle = '#3aa018';
    ctx.fillRect(sx+3, sy+25, 2,  1);  ctx.fillRect(sx+2, sy+27, 2,  1);
    ctx.fillStyle = '#0c2006';
    ctx.fillRect(sx+2, sy+12, 12, 14); ctx.fillRect(sx+1, sy+20, 14, 6);
    ctx.fillStyle = '#164808';
    ctx.fillRect(sx+3, sy+13, 10, 13); ctx.fillRect(sx+2, sy+20, 12, 5);
    ctx.fillStyle = '#205e0c';
    ctx.fillRect(sx+3, sy+13, 6,  5);  ctx.fillRect(sx+2, sy+20, 7,  3);
    ctx.fillStyle = '#2c7c12';
    ctx.fillRect(sx+3, sy+13, 4,  3);  ctx.fillRect(sx+2, sy+20, 4,  2);
    ctx.fillStyle = '#3aa018';
    ctx.fillRect(sx+4, sy+13, 2,  1);  ctx.fillRect(sx+3, sy+15, 2,  1);
    ctx.fillStyle = '#0c2006';
    ctx.fillRect(sx+3, sy+3, 10, 11); ctx.fillRect(sx+2, sy+10, 12, 4);
    ctx.fillStyle = '#164808';
    ctx.fillRect(sx+4, sy+4, 8,  10); ctx.fillRect(sx+3, sy+11, 10, 3);
    ctx.fillStyle = '#205e0c';
    ctx.fillRect(sx+4, sy+4, 5,  5);  ctx.fillRect(sx+3, sy+11, 6,  2);
    ctx.fillStyle = '#2c7c12';
    ctx.fillRect(sx+4, sy+4, 3,  3);
    ctx.fillStyle = '#3aa018';
    ctx.fillRect(sx+5, sy+4, 2,  1);  ctx.fillRect(sx+4, sy+6, 2,  1);
    ctx.fillStyle = '#0c2006';
    ctx.fillRect(sx+6, sy+0, 4, 4); ctx.fillRect(sx+5, sy+3, 6, 2);
    ctx.fillStyle = '#164808';
    ctx.fillRect(sx+7, sy+1, 2, 3); ctx.fillRect(sx+6, sy+4, 4, 1);
    ctx.fillStyle = '#3aa018';
    ctx.fillRect(sx+7, sy+1, 1, 1);
  }
}

export function makeStatue(groundX, groundY) {
  const ent = makeEntity(groundX, groundY - 32, 24, 32, 'statue');
  ent.noPhysics = true;
  return ent;
}

export function drawStatue(ctx, sx, sy) {
  ctx.fillStyle = '#888888'; ctx.fillRect(sx+5,  sy+0,  2,  3); ctx.fillRect(sx+17, sy+0,  2,  3);
  ctx.fillStyle = '#545454'; ctx.fillRect(sx+5,  sy+0,  1,  3); ctx.fillRect(sx+18, sy+0,  1,  3);
  ctx.fillStyle = '#aaaaaa'; ctx.fillRect(sx+6,  sy+0,  1,  1); ctx.fillRect(sx+17, sy+0,  1,  1);
  ctx.fillStyle = '#888888'; ctx.fillRect(sx+4,  sy+1, 16, 13);
  ctx.fillStyle = '#aaaaaa'; ctx.fillRect(sx+5,  sy+2,  5,  4);
  ctx.fillStyle = '#b2b2b2'; ctx.fillRect(sx+6,  sy+2,  3,  2);
  ctx.fillStyle = '#707070'; ctx.fillRect(sx+17, sy+2,  2, 10);
  ctx.fillStyle = '#545454';
  ctx.fillRect(sx+4,  sy+1, 16,  1); ctx.fillRect(sx+4, sy+13, 16,  1);
  ctx.fillRect(sx+4,  sy+1,  1, 13); ctx.fillRect(sx+19, sy+1,  1, 13);
  ctx.fillStyle = '#9a9a9a';
  ctx.fillRect(sx+5,  sy+4,  1,  8);
  ctx.fillRect(sx+18, sy+4,  1,  8);
  ctx.fillRect(sx+6,  sy+11, 12,  2);
  ctx.fillStyle = '#545454'; ctx.fillRect(sx+6,  sy+3,  5,  6);
  ctx.fillStyle = '#9a9a9a'; ctx.fillRect(sx+7,  sy+4,  3,  4);
  ctx.fillStyle = '#545454'; ctx.fillRect(sx+8,  sy+5,  1,  2);
  ctx.fillStyle = '#b2b2b2'; ctx.fillRect(sx+7,  sy+4,  1,  1);
  ctx.fillStyle = '#545454'; ctx.fillRect(sx+13, sy+3,  5,  6);
  ctx.fillStyle = '#9a9a9a'; ctx.fillRect(sx+14, sy+4,  3,  4);
  ctx.fillStyle = '#545454'; ctx.fillRect(sx+15, sy+5,  1,  2);
  ctx.fillStyle = '#b2b2b2'; ctx.fillRect(sx+14, sy+4,  1,  1);
  ctx.fillStyle = '#9a9a9a'; ctx.fillRect(sx+11, sy+8,  2,  3);
  ctx.fillStyle = '#b2b2b2'; ctx.fillRect(sx+11, sy+8,  1,  1);
  ctx.fillStyle = '#545454'; ctx.fillRect(sx+12, sy+10, 1,  1);
  ctx.fillStyle = '#888888'; ctx.fillRect(sx+3,  sy+14, 18, 13);
  ctx.fillStyle = '#9a9a9a'; ctx.fillRect(sx+3,  sy+14,  4, 13);
  ctx.fillStyle = '#707070'; ctx.fillRect(sx+17, sy+14,  3, 13);
  ctx.fillStyle = '#545454';
  ctx.fillRect(sx+3,  sy+14, 18,  1); ctx.fillRect(sx+3, sy+26, 18,  1);
  ctx.fillRect(sx+3,  sy+14,  1, 13); ctx.fillRect(sx+20, sy+14,  1, 13);
  ctx.fillStyle = '#545454';
  ctx.fillRect(sx+4,  sy+18,  4,  1); ctx.fillRect(sx+16, sy+18,  4,  1);
  ctx.fillRect(sx+4,  sy+22,  4,  1); ctx.fillRect(sx+16, sy+22,  4,  1);
  ctx.fillRect(sx+4,  sy+25,  4,  1); ctx.fillRect(sx+16, sy+25,  4,  1);
  ctx.fillStyle = '#9a9a9a'; ctx.fillRect(sx+8,  sy+15,  8, 11);
  ctx.fillStyle = '#aaaaaa'; ctx.fillRect(sx+9,  sy+16,  6,  7);
  ctx.fillStyle = '#888888';
  ctx.fillRect(sx+9,  sy+17,  2,  1); ctx.fillRect(sx+12, sy+17,  2,  1);
  ctx.fillRect(sx+9,  sy+19,  2,  1); ctx.fillRect(sx+12, sy+19,  2,  1);
  ctx.fillRect(sx+9,  sy+21,  2,  1); ctx.fillRect(sx+12, sy+21,  2,  1);
  ctx.fillStyle = '#888888'; ctx.fillRect(sx+5,  sy+27,  6,  1); ctx.fillRect(sx+13, sy+27,  6,  1);
  ctx.fillStyle = '#545454';
  ctx.fillRect(sx+5,  sy+27,  1,  1); ctx.fillRect(sx+7,  sy+27,  1,  1); ctx.fillRect(sx+10, sy+27,  1,  1);
  ctx.fillRect(sx+13, sy+27,  1,  1); ctx.fillRect(sx+16, sy+27,  1,  1); ctx.fillRect(sx+18, sy+27,  1,  1);
  ctx.fillStyle = '#b2b2b2'; ctx.fillRect(sx+2,  sy+28, 20,  1);
  ctx.fillStyle = '#9a9a9a'; ctx.fillRect(sx+2,  sy+29, 20,  1);
  ctx.fillStyle = '#707070'; ctx.fillRect(sx+2,  sy+30, 20,  1);
  ctx.fillStyle = '#545454'; ctx.fillRect(sx+2,  sy+31, 20,  1);
  ctx.fillStyle = '#545454'; ctx.fillRect(sx+20, sy+28,  2,  4);
  ctx.fillStyle = '#9a9a9a'; ctx.fillRect(sx+0,  sy+31, 24,  1);
}

export function makeSquirrel(x, y) {
  const ent = makeEntity(x, y, 7, 7, 'squirrel');
  ent.data = {
    state: 'idle',
    timer: 40 + Math.floor(Math.random() * 80),
    dir: Math.random() < 0.5 ? 1 : -1,
    hopCount: 0,
    hopTimer: 0,
    spawnX: x,
    spawnY: y,
  };
  ent.onUpdate = updateSquirrel;
  return ent;
}

export function updateSquirrel(state, ent) {
  const p = state.player;
  const d = ent.data;
  const tiles = state.level.tiles;
  const cx = ent.x + ent.w / 2, cy = ent.y + ent.h / 2;
  const px = p.x + p.w / 2,    py = p.y + p.h / 2;
  const dist = Math.sqrt((px - cx) ** 2 + (py - cy) ** 2);

  if (dist < 52 && d.state !== 'flee') {
    d.state = 'flee';
    d.dir = px < cx ? 1 : -1;
    d.timer = 90;
  }

  if (d.state === 'idle') {
    ent.vx *= 0.7;
    d.timer--;
    if (d.timer <= 0) {
      d.state = 'hop';
      d.hopCount = 1 + Math.floor(Math.random() * 3);
      d.hopTimer = 0;
      if (Math.random() < 0.4) d.dir *= -1;
    }
  } else if (d.state === 'hop') {
    ent.vx = d.dir * 0.8;
    d.hopTimer++;
    if (d.hopTimer % 28 === 1 && ent.onGround) {
      ent.vy = -2.4;
      d.hopCount--;
      if (d.hopCount <= 0) {
        d.state = 'idle';
        d.timer = 60 + Math.floor(Math.random() * 100);
      }
    }
    const chkX = ent.x + d.dir * (ent.w + 2);
    const midTY = Math.floor((ent.y + ent.h * 0.5) / C.TH);
    const fwdTX = Math.floor(chkX / C.TW);
    if (isSolid(tiles, fwdTX, midTY)) { d.dir *= -1; ent.vx *= -1; }
    else {
      const floorTX = Math.floor((ent.x + (d.dir > 0 ? ent.w + 1 : -1)) / C.TW);
      const floorTY = Math.floor((ent.y + ent.h + 1) / C.TH);
      if (!isSolid(tiles, floorTX, floorTY) && ent.onGround) d.dir *= -1;
    }
  } else if (d.state === 'flee') {
    ent.vx = d.dir * 2.4;
    const wallTX = Math.floor((ent.x + d.dir * (ent.w + 3)) / C.TW);
    const wallTY = Math.floor((ent.y + ent.h * 0.5) / C.TH);
    if (isSolid(tiles, wallTX, wallTY) && ent.onGround) ent.vy = -3.8;
    const floorTX = Math.floor((ent.x + (d.dir > 0 ? ent.w + 2 : -2)) / C.TW);
    const floorTY = Math.floor((ent.y + ent.h + 1) / C.TH);
    if (!isSolid(tiles, floorTX, floorTY) && ent.onGround) d.dir *= -1;
    d.timer--;
    if (d.timer <= 0 && dist > 72) {
      d.state = 'idle';
      d.timer = 60 + Math.floor(Math.random() * 80);
    }
  }
}

export function drawSquirrel(ctx, sx, sy, dir, state, fc) {
  ctx.save();
  if (dir === -1) { ctx.translate(sx + 7, 0); ctx.scale(-1, 1); sx = 0; }
  const dk = '#1a0c04', bd = '#8a3c14', bl = '#c05820', by = '#e0b050', tl = '#6a2e10', th = '#a84a1c';
  if (state === 'idle' || state === 'caught') {
    ctx.fillStyle = tl;
    ctx.fillRect(sx+0, sy+2, 2, 5);
    ctx.fillRect(sx+1, sy+1, 3, 2);
    ctx.fillRect(sx+2, sy+0, 2, 2);
    ctx.fillStyle = th;
    ctx.fillRect(sx+1, sy+2, 1, 3);
    ctx.fillRect(sx+2, sy+1, 1, 1);
    ctx.fillRect(sx+3, sy+0, 1, 1);
    ctx.fillStyle = dk; ctx.fillRect(sx+2, sy+2, 6, 6);
    ctx.fillStyle = bd; ctx.fillRect(sx+3, sy+2, 5, 6);
    ctx.fillStyle = bl; ctx.fillRect(sx+3, sy+2, 2, 4);
    ctx.fillStyle = by; ctx.fillRect(sx+5, sy+4, 2, 3);
    ctx.fillStyle = dk; ctx.fillRect(sx+3, sy+0, 5, 3);
    ctx.fillStyle = bd; ctx.fillRect(sx+4, sy+0, 4, 3);
    ctx.fillStyle = bl; ctx.fillRect(sx+4, sy+0, 2, 2);
    ctx.fillStyle = dk; ctx.fillRect(sx+4, sy-1, 2, 2);
    ctx.fillStyle = bl; ctx.fillRect(sx+5, sy-1, 1, 1);
    ctx.fillStyle = dk;
    ctx.fillRect(sx+6, sy+1, 1, 1);
    ctx.fillRect(sx+7, sy+2, 1, 1);
    ctx.fillRect(sx+3, sy+7, 2, 1);
    ctx.fillRect(sx+6, sy+7, 2, 1);
  } else {
    const f = Math.floor(fc / 7) % 2;
    ctx.fillStyle = tl;
    ctx.fillRect(sx+0, sy+1, 4, 3);
    ctx.fillRect(sx+0, sy+0, 2, 2);
    ctx.fillStyle = th;
    ctx.fillRect(sx+0, sy+1, 3, 1);
    ctx.fillStyle = dk; ctx.fillRect(sx+2, sy+2, 6, 5);
    ctx.fillStyle = bd; ctx.fillRect(sx+3, sy+2, 5, 5);
    ctx.fillStyle = bl; ctx.fillRect(sx+3, sy+2, 2, 3);
    ctx.fillStyle = by; ctx.fillRect(sx+5, sy+3, 2, 3);
    ctx.fillStyle = dk; ctx.fillRect(sx+4, sy+0, 4, 3);
    ctx.fillStyle = bd; ctx.fillRect(sx+5, sy+0, 3, 3);
    ctx.fillStyle = bl; ctx.fillRect(sx+5, sy+0, 2, 1);
    ctx.fillStyle = dk; ctx.fillRect(sx+5, sy-1, 2, 2);
    ctx.fillStyle = bl; ctx.fillRect(sx+6, sy-1, 1, 1);
    ctx.fillStyle = dk;
    ctx.fillRect(sx+7, sy+1, 1, 1);
    ctx.fillRect(sx+7, sy+2, 1, 1);
    ctx.fillStyle = bd;
    if (f === 0) { ctx.fillRect(sx+3, sy+6, 2, 1); ctx.fillRect(sx+6, sy+6, 2, 1); }
    else         { ctx.fillRect(sx+2, sy+6, 2, 1); ctx.fillRect(sx+5, sy+6, 2, 1); }
  }
  ctx.restore();
}

export function makeBird(x, y) {
  const ent = makeEntity(x, y, 10, 6, 'bird');
  ent.noPhysics = true;
  ent.data = {
    state: 'flying',
    timer: 100 + Math.floor(Math.random() * 120),
    dir: Math.random() < 0.5 ? 1 : -1,
    flyVy: -1.0,
    flyPhase: Math.random() * Math.PI * 2,
    spawnX: x, spawnY: y,
    perchY: y,
  };
  ent.onUpdate = updateBird;
  return ent;
}

export function updateBird(state, ent) {
  const p = state.player;
  const d = ent.data;
  const tiles = state.level.tiles;
  const cx = ent.x + ent.w / 2, cy = ent.y + ent.h / 2;
  const px = p.x + p.w / 2, py = p.y + p.h / 2;
  const dist = Math.sqrt((px - cx) ** 2 + (py - cy) ** 2);

  if (dist < 64 && d.state !== 'flee') {
    d.state = 'flee';
    d.dir = px < cx ? 1 : -1;
    d.timer = 90;
    d.flyVy = -2.0;
  }

  const solidAt = (nx, ny) => isSolid(tiles, Math.floor(nx / C.TW), Math.floor(ny / C.TH));

  if (d.state === 'flying') {
    d.flyPhase += 0.05;
    d.flyVy += (Math.sin(d.flyPhase) * 0.7 - d.flyVy) * 0.12;
    const nx = ent.x + d.dir * 1.2;
    const fwdEdge = d.dir > 0 ? nx + ent.w : nx;
    if (solidAt(fwdEdge, cy)) { d.dir *= -1; }
    else { ent.x = nx; }
    const ny = ent.y + d.flyVy;
    if (d.flyVy < 0 && solidAt(cx, ny)) { d.flyVy = 0.5; }
    else if (d.flyVy > 0 && solidAt(cx, ny + ent.h)) { d.flyVy = -0.5; }
    else { ent.y = ny; }
    if (ent.y < 0) { ent.y = 0; d.flyVy = Math.abs(d.flyVy); }
    d.timer--;
    if (d.timer <= 0) { d.state = 'landing'; d.timer = 80; }
  } else if (d.state === 'landing') {
    const nx = ent.x + d.dir * 0.6;
    const fwdEdge = d.dir > 0 ? nx + ent.w : nx;
    if (solidAt(fwdEdge, cy)) { d.dir *= -1; }
    else { ent.x = nx; }
    const ny = ent.y + 1.8;
    if (solidAt(cx, ny + ent.h)) {
      ent.y = Math.floor((ny + ent.h) / C.TH) * C.TH - ent.h;
      d.perchY = ent.y;
      d.state = 'perched';
      d.timer = 90 + Math.floor(Math.random() * 130);
    } else {
      ent.y = ny;
    }
    d.timer--;
    if (d.timer <= 0) { d.state = 'flying'; d.timer = 100 + Math.floor(Math.random() * 120); d.flyVy = -1.5; }
  } else if (d.state === 'perched') {
    ent.y = d.perchY;
    d.timer--;
    if (d.timer <= 0) {
      d.state = 'flying';
      d.timer = 100 + Math.floor(Math.random() * 120);
      d.flyVy = -2.5;
      d.flyPhase = 0;
    }
  } else if (d.state === 'flee') {
    d.flyVy += (-1.2 - d.flyVy) * 0.15;
    const nx = ent.x + d.dir * 2.8;
    const fwdEdge = d.dir > 0 ? nx + ent.w : nx;
    if (solidAt(fwdEdge, cy)) { d.dir *= -1; }
    else { ent.x = nx; }
    const ny = ent.y + d.flyVy;
    if (d.flyVy < 0 && solidAt(cx, ny)) { d.flyVy = 1.0; }
    else if (d.flyVy > 0 && solidAt(cx, ny + ent.h)) { d.flyVy = -2.0; }
    else { ent.y = ny; }
    if (ent.y < 0) { ent.y = 0; d.flyVy = Math.abs(d.flyVy); }
    d.timer--;
    if (d.timer <= 0 && dist > 90) {
      d.state = 'flying';
      d.timer = 100 + Math.floor(Math.random() * 100);
      d.flyPhase = 0;
    }
  }
}

export function drawBird(ctx, sx, sy, dir, birdState, fc) {
  ctx.save();
  if (dir === -1) { ctx.translate(sx + 10, 0); ctx.scale(-1, 1); sx = 0; }
  const body = '#8090a8', hi = '#a8bccc', sh = '#506070',
        beak = '#d8a820', eye = '#0a0a18', breast = '#c09870', feet = '#c0a030';
  if (birdState === 'perched') {
    ctx.fillStyle = sh; ctx.fillRect(sx, sy + 2, 3, 3);
    ctx.fillStyle = body; ctx.fillRect(sx + 2, sy + 2, 6, 4);
    ctx.fillStyle = breast; ctx.fillRect(sx + 5, sy + 3, 3, 3);
    ctx.fillStyle = body; ctx.fillRect(sx + 6, sy, 4, 4);
    ctx.fillStyle = hi; ctx.fillRect(sx + 6, sy, 2, 2);
    ctx.fillStyle = beak; ctx.fillRect(sx + 10, sy + 1, 2, 1);
    ctx.fillStyle = eye; ctx.fillRect(sx + 9, sy + 1, 1, 1);
    ctx.fillStyle = feet;
    ctx.fillRect(sx + 3, sy + 6, 1, 2); ctx.fillRect(sx + 2, sy + 7, 4, 1);
    ctx.fillRect(sx + 7, sy + 6, 1, 2); ctx.fillRect(sx + 6, sy + 7, 4, 1);
  } else {
    const f = Math.floor(fc / 7) % 2;
    ctx.fillStyle = sh; ctx.fillRect(sx, sy + 2, 3, 2);
    ctx.fillStyle = body; ctx.fillRect(sx + 2, sy + 2, 6, 3);
    ctx.fillStyle = breast; ctx.fillRect(sx + 5, sy + 3, 3, 2);
    ctx.fillStyle = body; ctx.fillRect(sx + 6, sy + 1, 4, 3);
    ctx.fillStyle = hi; ctx.fillRect(sx + 6, sy + 1, 2, 2);
    ctx.fillStyle = beak; ctx.fillRect(sx + 10, sy + 2, 2, 1);
    ctx.fillStyle = eye; ctx.fillRect(sx + 9, sy + 2, 1, 1);
    ctx.fillStyle = sh;
    if (f === 0) {
      ctx.fillRect(sx + 1, sy - 2, 7, 2);
      ctx.fillRect(sx + 3, sy,     3, 1);
    } else {
      ctx.fillRect(sx + 1, sy + 4, 7, 2);
      ctx.fillRect(sx + 3, sy + 2, 3, 1);
    }
  }
  ctx.restore();
}

export function makeFish(x, y) {
  const ent = makeEntity(x, y, 8, 4, 'fish');
  ent.noPhysics = true;
  ent.data = {
    state: 'swim',
    dir: Math.random() < 0.5 ? 1 : -1,
    timer: 60 + Math.floor(Math.random() * 120),
    phase: Math.random() * Math.PI * 2,
    col: Math.floor(Math.random() * 3),
    spawnX: x,
    spawnY: y,
  };
  ent.onUpdate = updateFish;
  return ent;
}

export function updateFish(state, ent) {
  const p = state.player;
  const d = ent.data;
  const tiles = state.level.tiles;
  const cx = ent.x + ent.w / 2, cy = ent.y + ent.h / 2;
  const dist = Math.hypot(p.x + p.w / 2 - cx, p.y + p.h / 2 - cy);

  if (dist < 64 && d.state !== 'flee') {
    d.state = 'flee';
    d.dir = (p.x + p.w / 2) < cx ? 1 : -1;
    d.timer = 80;
  }

  const speed = d.state === 'flee' ? 0.9 : 0.25;
  const probeX = ent.x + (d.dir > 0 ? ent.w + 3 : -4);
  const aheadTile = tileAt(tiles, Math.floor(probeX / C.TW), Math.floor(cy / C.TH));
  if (aheadTile !== C.TILE.WATER) d.dir *= -1;

  ent.x += d.dir * speed;
  d.phase += 0.055;
  const waveY = d.spawnY + Math.sin(d.phase) * 10;
  const waveTile = tileAt(tiles, Math.floor(cx / C.TW), Math.floor((waveY + 2) / C.TH));
  if (waveTile === C.TILE.WATER) ent.y += (waveY - ent.y) * 0.08;

  if (d.state === 'flee') {
    d.timer--;
    if (d.timer <= 0 && dist > 90) { d.state = 'swim'; d.timer = 80 + Math.floor(Math.random() * 120); }
  } else {
    d.timer--;
    if (d.timer <= 0) {
      if (Math.random() < 0.35) d.dir *= -1;
      d.timer = 60 + Math.floor(Math.random() * 120);
    }
  }
}

export function drawFish(ctx, sx, sy, dir, col, fc) {
  const PALETTES = [
    { body: '#c03008', hi: '#f05020', sh: '#801800', belly: '#f09050', fin: '#e06030' },
    { body: '#1848b0', hi: '#3878e0', sh: '#102870', belly: '#70b0f0', fin: '#5090d8' },
    { body: '#187840', hi: '#28b860', sh: '#0a4820', belly: '#70e098', fin: '#38a858' },
  ];
  const { body, hi, sh, belly, fin } = PALETTES[col] || PALETTES[0];
  const flap = Math.floor(fc / 7) % 2;
  ctx.save();
  if (dir === -1) { ctx.translate(sx * 2 + 8, 0); ctx.scale(-1, 1); }
  ctx.fillStyle = sh;
  if (flap === 0) {
    ctx.fillRect(sx,     sy,     3, 2);
    ctx.fillRect(sx,     sy + 2, 3, 2);
    ctx.fillRect(sx + 1, sy + 1, 1, 2);
  } else {
    ctx.fillRect(sx,     sy + 1, 3, 2);
    ctx.fillRect(sx + 1, sy,     2, 1);
    ctx.fillRect(sx + 1, sy + 3, 2, 1);
  }
  ctx.fillStyle = body; ctx.fillRect(sx + 2, sy, 5, 4);
  ctx.fillStyle = hi;   ctx.fillRect(sx + 3, sy, 3, 4);
  ctx.fillStyle = belly; ctx.fillRect(sx + 4, sy + 1, 2, 2);
  ctx.fillStyle = sh;
  ctx.fillRect(sx + 3, sy + 2, 1, 1);
  ctx.fillRect(sx + 5, sy + 1, 1, 1);
  ctx.fillStyle = fin;
  ctx.fillRect(sx + 4, sy - 1, 2, 1);
  ctx.fillRect(sx + 5, sy - 2, 1, 1);
  ctx.fillStyle = '#ffffff'; ctx.fillRect(sx + 6, sy + 1, 2, 2);
  ctx.fillStyle = '#0a0a18'; ctx.fillRect(sx + 7, sy + 1, 1, 1);
  ctx.fillStyle = '#0a0a18'; ctx.fillRect(sx + 7, sy + 3, 1, 1);
  ctx.restore();
}

export function makeMovingPlatform(ax, ay, bx, by, material='wood', w=24) {
  const ent = makeEntity(ax, ay, w, 4, 'mplatform');
  ent.noPhysics = true;
  const len = Math.hypot(bx - ax, by - ay) || 1;
  ent.data = { ax, ay, bx, by, len, speed: 0.8, t: 0, dir: 1, prevX: ax, prevY: ay, material };
  ent.onUpdate = (state, e) => {
    const d = e.data;
    d.prevX = e.x;
    d.prevY = e.y;
    d.t += d.dir * d.speed / d.len;
    if (d.t >= 1) { d.t = 1; d.dir = -1; }
    if (d.t <= 0) { d.t = 0; d.dir =  1; }
    e.x = d.ax + (d.bx - d.ax) * d.t;
    e.y = d.ay + (d.by - d.ay) * d.t;
  };
  return ent;
}

export function carryPlayerOnPlatforms(state) {
  const p = state.player;
  if (p.dead) return;
  const wasOnPlatform  = p.onPlatform;
  const prevMaterial   = p.platformMaterial;
  const prevPVx        = p.platformVx;
  const prevPVy        = p.platformVy;
  p.onPlatform = false;
  p.platformMaterial = null;

  for (const e of state.entities) {
    if (e.type !== 'mplatform' || e.dead) continue;
    const d = e.data;
    const dx = e.x - d.prevX, dy = e.y - d.prevY;
    const feetY    = p.y + p.h;
    const hOverlap = p.x + p.w > e.x + 1 && p.x < e.x + e.w - 1;
    const nearTop  = feetY >= e.y - 1 && feetY <= e.y + e.h;
    if (hOverlap && nearTop && p.vy >= 0) {
      p.y = e.y - p.h;
      p.x += dx;
      p.vy = 0;
      p.onGround      = true;
      p.coyote        = C.COYOTE_FRAMES;
      p.fallDist      = 0;
      p.onPlatform    = true;
      p.platformVx    = dx;
      p.platformVy    = dy;
      p.platformMaterial = d.material;
      break;
    }
  }

  if (wasOnPlatform && !p.onPlatform) {
    const carry = prevMaterial === 'ice' ? 0.9 : 0.45;
    p.vx += prevPVx * carry;
    if (prevPVy < 0) p.vy += prevPVy * 0.6;
  }
}
