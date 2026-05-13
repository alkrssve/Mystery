import { C, PLAYER_COLORS } from './constants.js';
import { SFX } from './sfx.js';
import { saveCaveTiles } from './storage.js';
import { pixelText, pixelTextW, drawPlayerHat, drawSignDialog, uiCtx, tileset, lightCanvas, lightCtx } from './render.js';

const CAVE_FLOOR_Y = 160, CAVE_CEIL_Y = 24, CAVE_WALL_L = 8, CAVE_WALL_R = 320, CAVE_EXIT_Y = 148;

export function makeCaveTiles() {
  const t = Array.from({length: 23}, () => new Array(40).fill(0));
  const V = [C.TILE.DIRT, C.TILE.MOSSY, C.TILE.POLE];
  const dv = (col, row) => V[(col * 3 + row * 7) % V.length];
  for (let r = 0; r < 23; r++) t[r][0] = dv(0, r);
  for (let r = 20; r < 23; r++) for (let c = 0; c < 40; c++) t[r][c] = dv(c, r);
  const ci = [1,1,1,0,1,0,1,1,0,0,1,1,0,1,0,1,0,0,1,1,0,1,1,0,0,1,1,0,1,0,0,0,1,0,1,1,0,1,1,0];
  for (let c = 0; c < 40; c++) {
    for (let r = 0; r <= 2; r++) t[r][c] = dv(c, r);
    if (ci[c]) t[3][c] = dv(c, 3);
  }
  return t;
}

function caveTileIsSolid(tiles, tx, ty) {
  if (tx < 0 || ty < 0 || tx >= 40 || ty >= 23) return false;
  const id = tiles[ty] && tiles[ty][tx];
  return id === C.TILE.DIRT || id === C.TILE.MOSSY || id === C.TILE.VINE || id === C.TILE.POLE || id === C.TILE.CONCRETE || id === C.TILE.HARDWOOD;
}

function caveMoveX(c, tiles) {
  const PW = 6, PH = 7;
  c.px += c.pvx;
  const left = Math.floor(c.px / 8);
  const right = Math.floor((c.px + PW - 1) / 8);
  const top = Math.floor(c.py / 8);
  const bot = Math.floor((c.py + PH - 1) / 8);
  for (let ty = top; ty <= bot; ty++) {
    if (c.pvx > 0 && caveTileIsSolid(tiles, right, ty)) { c.px = right * 8 - PW; c.pvx = 0; break; }
    if (c.pvx < 0 && caveTileIsSolid(tiles, left, ty))  { c.px = (left + 1) * 8;  c.pvx = 0; break; }
  }
}

function caveLoS(tiles, x0, y0, x1, y1) {
  let dx = Math.abs(x1 - x0), dy = Math.abs(y1 - y0);
  let sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1;
  let err = dx - dy, x = x0, y = y0;
  for (;;) {
    if (x === x1 && y === y1) return true;
    if ((x !== x0 || y !== y0) && caveTileIsSolid(tiles, x, y)) return false;
    const e2 = 2 * err;
    const mx = e2 > -dy, my = e2 < dx;
    if (mx && my && caveTileIsSolid(tiles, x + sx, y) && caveTileIsSolid(tiles, x, y + sy)) return false;
    if (mx) { err -= dy; x += sx; }
    if (my) { err += dx; y += sy; }
  }
}

function caveMoveY(c, tiles) {
  const PW = 6, PH = 7;
  c.py += c.pvy;
  const left = Math.floor(c.px / 8);
  const right = Math.floor((c.px + PW - 1) / 8);
  if (c.pvy >= 0) {
    const bot = Math.floor((c.py + PH) / 8);
    for (let tx = left; tx <= right; tx++) {
      if (caveTileIsSolid(tiles, tx, bot)) { c.py = bot * 8 - PH; c.pvy = 0; c.ponGround = true; break; }
    }
  }
  if (c.pvy < 0) {
    const top = Math.floor(c.py / 8);
    for (let tx = left; tx <= right; tx++) {
      if (caveTileIsSolid(tiles, tx, top)) { c.py = (top + 1) * 8; c.pvy = 0; break; }
    }
  }
}

export function enterCave(state) {
  SFX.caveEnter();
  state.transition = { phase: 'enter', frames: 0, total: 22, target: 'cave' };
}

export function exitCave(state) {
  SFX.caveExit();
  state.transition = { phase: 'exit', frames: 0, total: 22, target: 'cave' };
}

export function _doEnterCave(state) {
  const c = state.caveRoom;
  c.active = true;
  c.px = CAVE_WALL_R - 6 - C.TW; // one tile inside from the right entrance
  c.py = CAVE_FLOOR_Y - 7;
  c.pvx = 0; c.pvy = 0;
  c.pfacing = -1; c.ponGround = false;
  c.jumpHoldFrames = 0; c.dropFrames = 0;
  c.autoWalk = -20; // walk left into the cave
}

export function _doExitCave(state) {
  state.caveRoom.active = false;
  const p = state.player;
  p.x = C.TW * 2; // step past the x<=0 re-entry trigger
  const zoom = state.camera.zoom;
  const vw = Math.round(C.W / zoom);
  const vh = Math.round(C.H / zoom);
  const maxCamX = state.level.tiles[0] ? state.level.tiles[0].length * C.TW - vw : 0;
  const maxCamY = state.level.tiles.length * C.TH - vh;
  state.camera.x = Math.max(0, Math.min(maxCamX, Math.round(p.x + p.w / 2 - vw / 2)));
  state.camera.y = Math.max(0, Math.min(maxCamY, Math.round(p.y + p.h / 2 - vh / 2)));
  state.camera.rx = state.camera.x;
  state.camera.ry = state.camera.y;
  state.autoWalk = 20;
}

export function updateCaveRoom(state) {
  const inp = state.input;
  const c = state.caveRoom;
  const PW = 6, PH = 7;

  if (c.editorActive) {
    const RX = 160, RY = 90;
    const mx = inp.mouse.x, my = inp.mouse.y;
    const palItems = [0, C.TILE.DIRT, C.TILE.MOSSY, C.TILE.VINE, C.TILE.POLE, C.TILE.TORCH, C.TILE.SIGN_INST, -1];
    const PSLOT = 24;
    const palX = Math.floor((C.W - palItems.length * PSLOT) / 2);
    if (inp.mouse.clicked && my >= 2 && my < 2 + PSLOT + 4) {
      for (let i = 0; i < palItems.length; i++) {
        const sx = palX + i * PSLOT;
        if (mx >= sx && mx < sx + PSLOT) { c.editorTile = palItems[i]; return; }
      }
    }
    const roomX = mx - RX;
    const roomY = my - RY;
    const stx = Math.floor(roomX / 8);
    const sty = Math.floor(roomY / 8);
    if (stx >= 0 && stx < 40 && sty >= 0 && sty < 23) {
      if (inp.mouse.held) {
        const rnd = [C.TILE.DIRT, C.TILE.MOSSY, C.TILE.VINE, C.TILE.POLE];
        c.tiles[sty][stx] = c.editorTile < 0 ? rnd[Math.floor(Math.random() * rnd.length)] : c.editorTile;
      } else if (inp.mouse.rightHeld) c.tiles[sty][stx] = C.TILE.EMPTY;
    }
    return;
  }

  let moveX = 0;
  if (inp.held.LEFT)  moveX = -C.WALK_SPEED;
  if (inp.held.RIGHT) moveX =  C.WALK_SPEED;
  if (inp.held.SPRINT && moveX !== 0) moveX *= C.SPRINT_SPEED / C.WALK_SPEED;
  if      (c.autoWalk > 0) { c.autoWalk--; moveX =  C.WALK_SPEED; }
  else if (c.autoWalk < 0) { c.autoWalk++; moveX = -C.WALK_SPEED; }
  if (moveX !== 0) c.pfacing = moveX > 0 ? 1 : -1;
  c.pvx = moveX;

  caveMoveX(c, c.tiles);
  if (c.px < 0) c.px = 0;

  if (inp.pressed.JUMP && c.ponGround) {
    c.pvy = C.JUMP_FORCE;
    c.ponGround = false;
    c.jumpHoldFrames = C.JUMP_HOLD_FRAMES;
  }
  if (c.jumpHoldFrames > 0 && inp.held.JUMP) {
    c.pvy -= C.JUMP_HOLD;
    c.jumpHoldFrames--;
  } else {
    c.jumpHoldFrames = 0;
  }
  if (!c.ponGround) c.pvy = Math.min(c.pvy + C.GRAVITY, C.MAX_FALL);

  c.ponGround = false;
  caveMoveY(c, c.tiles);

  if (c.px + PW >= CAVE_WALL_R) {
    if (c.ponGround) { exitCave(state); return; }
    else c.px = CAVE_WALL_R - PW;
  }
}

export function renderCaveRoom(ctx, state) {
  const c = state.caveRoom;
  const RW = 320, RH = 180;
  const PW = 6, PH = 7;
  const f = state.frameCount;

  ctx.fillStyle = '#000';
  ctx.fillRect(0, 0, C.W, C.H);

  const RX = Math.floor((C.W - RW) / 2);
  const RY = Math.floor((C.H - RH) / 2);
  ctx.save();
  ctx.translate(RX, RY);

  ctx.fillStyle = '#0d0804';
  ctx.fillRect(0, 0, RW, RH);

  // === Cave background ===
  // Ceiling rock profile — sinusoidal silhouette hanging from top
  const _ceilH = (x) => Math.max(8, Math.round(
    34 + Math.sin(x * 0.055) * 14 + Math.sin(x * 0.13 + 1.1) * 9 + Math.sin(x * 0.21 + 2.4) * 5
  ));
  ctx.fillStyle = '#130b04';
  for (let x = 0; x < RW; x++) ctx.fillRect(x, 0, 1, _ceilH(x));
  // Lighter fringe where ceiling meets the void
  ctx.fillStyle = '#231508';
  for (let x = 0; x < RW; x++) ctx.fillRect(x, _ceilH(x) - 3, 1, 5);
  ctx.fillStyle = '#1a0f06';
  for (let x = 0; x < RW; x++) ctx.fillRect(x, _ceilH(x) - 1, 1, 2);

  // Stalactites hanging below the ceiling profile
  ctx.fillStyle = '#0f0904';
  for (const sx of [18, 52, 88, 124, 162, 198, 236, 272, 308]) {
    const base = _ceilH(sx);
    ctx.fillRect(sx - 3, base,      7, 9);
    ctx.fillRect(sx - 2, base + 9,  5, 7);
    ctx.fillRect(sx - 1, base + 16, 3, 5);
    ctx.fillRect(sx,     base + 21, 1, 4);
  }
  // Stalactite highlight (left edge, one shade lighter)
  ctx.fillStyle = '#1e1208';
  for (const sx of [18, 52, 88, 124, 162, 198, 236, 272, 308]) {
    const base = _ceilH(sx);
    ctx.fillRect(sx - 3, base,      1, 9);
    ctx.fillRect(sx - 2, base + 9,  1, 7);
    ctx.fillRect(sx - 1, base + 16, 1, 5);
  }

  // Floor strip and stalagmites
  ctx.fillStyle = '#1c1009';
  ctx.fillRect(0, RH - 26, RW, 26);
  ctx.fillStyle = '#2a190a';
  ctx.fillRect(0, RH - 26, RW, 4);
  ctx.fillStyle = '#0f0904';
  for (const sx of [30, 72, 115, 155, 200, 245, 285]) {
    ctx.fillRect(sx - 4, RH - 32, 9, 7);
    ctx.fillRect(sx - 3, RH - 38, 7, 7);
    ctx.fillRect(sx - 2, RH - 43, 5, 6);
    ctx.fillRect(sx - 1, RH - 47, 3, 5);
    ctx.fillRect(sx,     RH - 50, 1, 4);
  }
  ctx.fillStyle = '#1e1208';
  for (const sx of [30, 72, 115, 155, 200, 245, 285]) {
    ctx.fillRect(sx - 4, RH - 32, 1, 7);
    ctx.fillRect(sx - 3, RH - 38, 1, 7);
  }

  // Draw dirt tiles (skip tiles rendered procedurally below)
  ctx.imageSmoothingEnabled = false;
  for (let ty = 0; ty < 23; ty++) {
    for (let tx = 0; tx < 40; tx++) {
      const id = c.tiles[ty] && c.tiles[ty][tx];
      if (!id || id === C.TILE.TORCH || id === C.TILE.SIGN_INST || id === C.TILE.VINE) continue;
      ctx.drawImage(tileset, id * 8, 0, 8, 8, tx * 8, ty * 8, 8, 8);
    }
  }

  // Draw torch sprites (procedural, animated)
  for (let ty = 0; ty < 23; ty++) {
    for (let tx = 0; tx < 40; tx++) {
      if (!(c.tiles[ty] && c.tiles[ty][tx] === C.TILE.TORCH)) continue;
      const dx = tx * 8, dy = ty * 8;
      const ff = Math.floor(f / 6) % 3;
      ctx.fillStyle = '#2a1a08';
      ctx.fillRect(dx + 3, dy + 4, 2, 4);
      ctx.fillStyle = '#5a3818';
      ctx.fillRect(dx + 3, dy + 4, 1, 3);
      ctx.fillStyle = '#3a2510';
      ctx.fillRect(dx + 1, dy + 6, 6, 1);
      ctx.fillStyle = '#5a3818';
      ctx.fillRect(dx + 1, dy + 6, 1, 1);
      ctx.fillStyle = '#7a5028';
      ctx.fillRect(dx + 2, dy + 3, 4, 2);
      ctx.fillStyle = '#b07840';
      ctx.fillRect(dx + 2, dy + 3, 1, 1);
      const flameY = ff === 1 ? dy - 1 : dy;
      const flameX = ff === 2 ? dx + 1 : dx + 2;
      const flameH = ff === 1 ? 5 : 4;
      ctx.fillStyle = '#c83000'; ctx.fillRect(flameX,     flameY,          4, flameH);
      ctx.fillStyle = '#ff7010'; ctx.fillRect(flameX + 1, flameY,          2, flameH);
      ctx.fillStyle = '#ffcc30'; ctx.fillRect(flameX + 1, flameY + 1,      2, flameH - 2);
      ctx.fillStyle = '#fff8a0'; ctx.fillRect(flameX + 1, flameY + 1,      1, 1);
    }
  }

  // Draw sign sprites (procedural, 16×16)
  for (let ty = 0; ty < 23; ty++) {
    for (let tx = 0; tx < 40; tx++) {
      if (!(c.tiles[ty] && c.tiles[ty][tx] === C.TILE.SIGN_INST)) continue;
      const dx = tx * 8, dy = ty * 8;
      ctx.fillStyle = '#000000';
      ctx.fillRect(dx - 1, dy - 1, 18, 12);
      ctx.fillRect(dx + 5, dy + 9, 6, 8);
      ctx.fillStyle = '#6a3818';
      ctx.fillRect(dx, dy, 16, 10);
      ctx.fillStyle = '#4060c0';
      ctx.fillRect(dx + 1, dy + 1, 14, 8);
      ctx.fillStyle = '#6888e8';
      ctx.fillRect(dx + 1, dy + 1, 14, 2);
      ctx.fillStyle = '#2840a0';
      ctx.fillRect(dx + 1, dy + 7, 14, 1);
      ctx.fillStyle = '#6a3818';
      ctx.fillRect(dx + 6, dy + 10, 4, 6);
    }
  }

  // Draw vine tiles using correct tileset positions (88/96/104 variants)
  for (let ty = 0; ty < 23; ty++) {
    for (let tx = 0; tx < 40; tx++) {
      if (!(c.tiles[ty] && c.tiles[ty][tx] === C.TILE.VINE)) continue;
      const vineSX = [88, 96, 104][(tx * 3 + ty * 7) % 3];
      ctx.drawImage(tileset, vineSX, 0, 8, 8, tx * 8, ty * 8, 8, 8);
    }
  }

  // Decorative floor pebbles
  for (let ty = 0; ty < 22; ty++) {
    for (let tx = 1; tx < 39; tx++) {
      if (caveTileIsSolid(c.tiles, tx, ty)) continue;
      if (!caveTileIsSolid(c.tiles, tx, ty + 1)) continue;
      const h = ((tx * 2347 + ty * 5171) ^ (tx * 61)) % 100;
      if (h >= 28) continue;
      const rx = tx * 8 + 1 + (h % 5);
      const ry = ty * 8 + 5;
      const w = 2 + (h % 2);
      ctx.fillStyle = '#2a2428';
      ctx.fillRect(rx, ry, w, 2);
      ctx.fillStyle = '#48403c';
      ctx.fillRect(rx, ry, w - 1, 1);
      if (h % 5 === 0) {
        ctx.fillStyle = '#2a2428';
        ctx.fillRect(rx + w + 1, ry + 1, 2, 1);
      }
    }
  }

  // === Player ===
  const px = Math.round(c.px), py = Math.round(c.py);
  ctx.save();
  if (c.pfacing < 0) { ctx.translate(2 * px + PW, 0); ctx.scale(-1, 1); }
  const moving = Math.abs(c.pvx) > 0.1;
  const frame = Math.floor(f / 10) % 2;
  const idle = !moving && c.ponGround;
  const squeeze = idle ? Math.round(Math.abs(Math.sin(f * 0.04)) * 0.9) : 0;
  const blinking = idle && (f % 180) >= 175;
  ctx.fillStyle = '#0a0018';
  ctx.fillRect(px, py - 1 + squeeze, 6, 1); ctx.fillRect(px - 1, py + squeeze, 1, 7 - squeeze); ctx.fillRect(px + 6, py + squeeze, 1, 7 - squeeze);
  if (!c.ponGround || (moving && frame === 1)) {
    ctx.fillRect(px, py + 6, 2, 1); ctx.fillRect(px + 4, py + 6, 2, 1); ctx.fillRect(px + 2, py + 7, 2, 1);
  } else {
    ctx.fillRect(px + 2, py + 6, 2, 1); ctx.fillRect(px - 1, py + 7, 3, 1); ctx.fillRect(px + 4, py + 7, 3, 1);
  }
  const _cpc = PLAYER_COLORS[state.upgrades.color ?? 0];
  ctx.fillStyle = _cpc.body; ctx.fillRect(px, py + squeeze, 6, 6 - squeeze);
  ctx.fillStyle = _cpc.hi;   ctx.fillRect(px, py + squeeze, 3, 1); ctx.fillRect(px, py + 1 + squeeze, 1, Math.max(0, 2 - squeeze));
  ctx.fillStyle = blinking ? _cpc.body : '#ffffff'; ctx.fillRect(px + 1, py + 2 + squeeze, 1, 1); ctx.fillRect(px + 5, py + 2 + squeeze, 1, 1);
  ctx.fillStyle = _cpc.feet;
  if (!c.ponGround || (moving && frame === 1)) {
    ctx.fillRect(px + 2, py + 6, 2, 1);
  } else {
    ctx.fillRect(px, py + 6, 2, 1); ctx.fillRect(px + 4, py + 6, 2, 1);
  }
  ctx.restore();
  if (state.upgrades.hat > 0) {
    drawPlayerHat(ctx, px, py - 1 + squeeze, state.upgrades.hat, c.pfacing);
  }

  // === Pixel-perfect cave lighting with tile-accurate wall occlusion ===
  {
    const flicker = Math.sin(f * 0.17) * 3 + Math.sin(f * 0.29) * 2;
    const tiles = c.tiles;

    const torchTiles = [];
    for (let ty = 0; ty < 23; ty++)
      for (let tx = 0; tx < 40; tx++)
        if (tiles[ty] && tiles[ty][tx] === C.TILE.TORCH)
          torchTiles.push([tx, ty]);

    const brightness = new Float32Array(40 * 23);
    const maxDist = 6.5 + flicker * 0.08;

    for (const [ttx, tty] of torchTiles) {
      for (let ty = 0; ty < 23; ty++) {
        for (let tx = 0; tx < 40; tx++) {
          if (caveTileIsSolid(tiles, tx, ty)) continue;
          const dist = Math.sqrt((tx - ttx) ** 2 + (ty - tty) ** 2);
          if (dist >= maxDist) continue;
          if (!caveLoS(tiles, ttx, tty, tx, ty)) continue;
          const b = (1 - dist / maxDist) * 0.78;
          const idx = ty * 40 + tx;
          if (b > brightness[idx]) brightness[idx] = b;
        }
      }
    }

    // Lit wall surfaces: solid tiles touching a lit empty tile receive reflected brightness
    for (let ty = 0; ty < 23; ty++) {
      for (let tx = 0; tx < 40; tx++) {
        if (!caveTileIsSolid(tiles, tx, ty)) continue;
        let m = 0;
        if (tx > 0  && !caveTileIsSolid(tiles, tx-1, ty)) m = Math.max(m, brightness[ty*40+(tx-1)]);
        if (tx < 39 && !caveTileIsSolid(tiles, tx+1, ty)) m = Math.max(m, brightness[ty*40+(tx+1)]);
        if (ty > 0  && !caveTileIsSolid(tiles, tx, ty-1)) m = Math.max(m, brightness[(ty-1)*40+tx]);
        if (ty < 22 && !caveTileIsSolid(tiles, tx, ty+1)) m = Math.max(m, brightness[(ty+1)*40+tx]);
        brightness[ty * 40 + tx] = m * 0.78;
      }
    }

    if (lightCanvas.width !== RW || lightCanvas.height !== RH) {
      lightCanvas.width = RW; lightCanvas.height = RH;
    }
    lightCtx.globalAlpha = 1;
    lightCtx.clearRect(0, 0, RW, RH);
    lightCtx.globalCompositeOperation = 'source-over';
    lightCtx.fillStyle = 'rgba(6,2,0,0.68)';
    lightCtx.fillRect(0, 0, RW, RH);

    lightCtx.globalCompositeOperation = 'destination-out';
    lightCtx.fillStyle = '#000';
    for (let i = 0; i < 40 * 23; i++) {
      const b = brightness[i];
      if (b <= 0) continue;
      lightCtx.globalAlpha = b;
      lightCtx.fillRect((i % 40) * 8, Math.floor(i / 40) * 8, 8, 8);
    }

    lightCtx.globalCompositeOperation = 'source-over';
    lightCtx.fillStyle = '#ff8800';
    for (let i = 0; i < 40 * 23; i++) {
      const b = brightness[i];
      if (b < 0.04) continue;
      lightCtx.globalAlpha = b * 0.26;
      lightCtx.fillRect((i % 40) * 8, Math.floor(i / 40) * 8, 8, 8);
    }
    lightCtx.globalAlpha = 1;

    ctx.drawImage(lightCanvas, 0, 0);
  }

  ctx.restore();

  if (c.editorActive) {
    uiCtx.clearRect(0, 0, C.W, C.H);
    uiCtx.strokeStyle = 'rgba(255,200,80,0.18)';
    uiCtx.lineWidth = 0.5;
    for (let x = 0; x <= RW; x += 8) { uiCtx.beginPath(); uiCtx.moveTo(RX + x, RY); uiCtx.lineTo(RX + x, RY + RH); uiCtx.stroke(); }
    for (let y = 0; y <= RH; y += 8) { uiCtx.beginPath(); uiCtx.moveTo(RX, RY + y); uiCtx.lineTo(RX + RW, RY + y); uiCtx.stroke(); }

    const inp = state.input;
    const roomX = inp.mouse.x - RX;
    const roomY = inp.mouse.y - RY;
    const stx = Math.floor(roomX / 8);
    const sty = Math.floor(roomY / 8);
    if (stx >= 0 && stx < 40 && sty >= 0 && sty < 23) {
      uiCtx.fillStyle = c.editorTile ? 'rgba(120,70,30,0.45)' : 'rgba(10,8,4,0.45)';
      uiCtx.fillRect(RX + stx * 8, RY + sty * 8, 8, 8);
      uiCtx.strokeStyle = '#ffcc40';
      uiCtx.lineWidth = 0.5;
      uiCtx.strokeRect(RX + stx * 8, RY + sty * 8, 8, 8);
    }

    const PSLOT = 24;
    const palItems = [
      { label: 'DEL', tile: 0 },
      { label: 'D-A', tile: C.TILE.DIRT },
      { label: 'D-B', tile: C.TILE.MOSSY },
      { label: 'VIN', tile: C.TILE.VINE },
      { label: 'D-D', tile: C.TILE.POLE },
      { label: 'TCH', tile: C.TILE.TORCH },
      { label: 'SGN', tile: C.TILE.SIGN_INST },
      { label: 'RND', tile: -1 },
    ];
    const totalW = palItems.length * PSLOT;
    const palX = Math.floor((C.W - totalW) / 2);
    const palY = 2;
    uiCtx.fillStyle = 'rgba(0,0,0,0.82)';
    uiCtx.fillRect(palX - 4, palY, totalW + 8, PSLOT + 4);
    for (let i = 0; i < palItems.length; i++) {
      const item = palItems[i];
      const sx = palX + i * PSLOT;
      const selected = c.editorTile === item.tile;
      uiCtx.fillStyle = selected ? '#ffcc40' : '#555555';
      uiCtx.fillRect(sx, palY + 1, PSLOT - 2, PSLOT - 2);
      uiCtx.fillStyle = '#111111';
      uiCtx.fillRect(sx + 1, palY + 2, PSLOT - 4, PSLOT - 4);
      if (item.tile === C.TILE.TORCH) {
        const ix = sx + 4, iy = palY + 4, ih = PSLOT - 10;
        uiCtx.fillStyle = '#ffcc30'; uiCtx.fillRect(ix + 3, iy,          5, 4);
        uiCtx.fillStyle = '#ff6010'; uiCtx.fillRect(ix + 4, iy,          3, 4);
        uiCtx.fillStyle = '#7a5028'; uiCtx.fillRect(ix + 4, iy + 4,      3, 3);
        uiCtx.fillStyle = '#2a1a08'; uiCtx.fillRect(ix + 5, iy + 4,      2, ih - 4);
      } else if (item.tile === C.TILE.SIGN_INST) {
        const ix = sx + 4, iy = palY + 4, ih = PSLOT - 10;
        uiCtx.fillStyle = '#6a3818'; uiCtx.fillRect(ix, iy, ih, ih * 5 / 8);
        uiCtx.fillStyle = '#4060c0'; uiCtx.fillRect(ix + 1, iy + 1, ih - 2, ih * 5 / 8 - 2);
        uiCtx.fillStyle = '#6888e8'; uiCtx.fillRect(ix + 1, iy + 1, ih - 2, 1);
        uiCtx.fillStyle = '#6a3818'; uiCtx.fillRect(ix + Math.floor(ih / 2) - 1, iy + ih * 5 / 8, 2, ih * 3 / 8);
      } else if (item.tile === C.TILE.VINE) {
        uiCtx.imageSmoothingEnabled = false;
        uiCtx.drawImage(tileset, 88, 0, 8, 8, sx + 4, palY + 4, PSLOT - 10, PSLOT - 10);
      } else if (item.tile > 0) {
        uiCtx.imageSmoothingEnabled = false;
        uiCtx.drawImage(tileset, item.tile * 8, 0, 8, 8, sx + 4, palY + 4, PSLOT - 10, PSLOT - 10);
      } else if (item.tile < 0) {
        const hw = Math.floor((PSLOT - 10) / 2);
        uiCtx.imageSmoothingEnabled = false;
        uiCtx.drawImage(tileset, C.TILE.DIRT * 8, 0, 8, 8, sx + 4,      palY + 4,      hw, hw);
        uiCtx.drawImage(tileset, C.TILE.MOSSY * 8, 0, 8, 8, sx + 4 + hw, palY + 4,     hw, hw);
        uiCtx.drawImage(tileset, C.TILE.POLE * 8,  0, 8, 8, sx + 4,      palY + 4 + hw, hw, hw);
        uiCtx.drawImage(tileset, C.TILE.DIRT * 8,  0, 8, 8, sx + 4 + hw, palY + 4 + hw, hw, hw);
      } else {
        uiCtx.fillStyle = '#0d0804';
        uiCtx.fillRect(sx + 4, palY + 4, PSLOT - 10, PSLOT - 10);
      }
      pixelText(uiCtx, item.label, sx + 2, palY + PSLOT - 4, selected ? '#ffcc40' : '#888888');
    }
    pixelText(uiCtx, 'CAVE EDITOR  TAB=EXIT', palX + totalW + 8, palY + 10, '#ffcc40');
  } else {
    uiCtx.clearRect(0, 0, C.W, C.H);
    // Sign proximity — show dialog when player is near SIGN_INST
    {
      const cx = c.px + 3, cy = c.py + 3;
      let near = false;
      outer: for (let ty = 0; ty < 23; ty++) {
        for (let tx = 0; tx < 40; tx++) {
          if (c.tiles[ty] && c.tiles[ty][tx] === C.TILE.SIGN_INST) {
            if (Math.abs(cx - (tx * 8 + 4)) < 24 && Math.abs(cy - (ty * 8 + 4)) < 16) {
              near = true; break outer;
            }
          }
        }
      }
      if (near) {
        drawSignDialog(uiCtx, 'HOW TO PLAY', [
          'ARROWS OR WASD: MOVE',
          'Z OR UP: JUMP',
          'X: SPRINT',
          'COLLECT COINS  REACH THE STAR',
        ], '#88aaff');
      }
    }
  }
}
