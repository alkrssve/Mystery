import { C } from './constants.js';
import { tileAt } from './map.js';
import { SFX } from './sfx.js';

export function updateParticles(state) {
  const p = state.player;

  // Landing puff
  if (p.onGround && !p.wasOnGround && p.prevVy > 1.5) {
    const fallTiles = p.peakFallDist / C.TH;
    const hard = fallTiles >= 12;
    if (hard) {
      SFX.hardLand();
      // scale shake with fall distance beyond 12 tiles, capped at ~24 tiles
      const t = Math.min((fallTiles - 12) / 12, 1);
      state.camera.shake = Math.max(state.camera.shake, 2 + t * 3);
    } else {
      SFX.land();
    }
    const count = hard ? 22 : 10;
    const spread = hard ? 2.2 : 1.4;
    const rise   = hard ? 1.8 : 0.8;
    for (let i = 0; i < count; i++) {
      const side = i < count / 2 ? -1 : 1;
      state.particles.push({
        x:       p.x + p.w / 2 + (Math.random() - 0.5) * p.w * (hard ? 1.5 : 1),
        y:       p.y + p.h - 1,
        vx:      side * (0.5 + Math.random() * spread),
        vy:      -(0.4 + Math.random() * rise),
        life:    (hard ? 14 : 10) + Math.floor(Math.random() * 8),
        maxLife: hard ? 22 : 18,
      });
    }
  }
  p.wasOnGround = p.onGround;
  p.prevVy = p.vy;

  // Running dust
  if (p.onGround && Math.abs(p.vx) > 0.1 && state.frameCount % 4 === 0) {
    const side = -Math.sign(p.vx);
    const sx = p.vx > 0 ? p.x + 1 : p.x + p.w - 2;
    for (let i = 0; i < 2; i++) {
      state.particles.push({
        x:       sx + (Math.random() - 0.5) * 2,
        y:       p.y + p.h - 1,
        vx:      side * (0.2 + Math.random() * 0.5),
        vy:      -(0.1 + Math.random() * 0.4),
        life:    12 + Math.floor(Math.random() * 6),
        maxLife: 18,
      });
    }
  }
  for (const par of state.particles) {
    par.x += par.vx;
    par.y += par.vy;
    par.vy += 0.05;
    par.vx *= 0.85;
    par.life--;
  }
  state.particles = state.particles.filter(par => par.life > 0);
}

export function renderParticles(ctx, state) {
  const cam = state.camera;
  for (const par of state.particles) {
    ctx.globalAlpha = par.life / par.maxLife;
    ctx.fillStyle = par.color ?? (par.life > 9 ? '#b8956e' : '#9a7a5a');
    ctx.fillRect(Math.round(par.x) - cam.rx, Math.round(par.y) - cam.ry, 1, 1);
  }
  ctx.globalAlpha = 1;
}

// === GRASS ===

export function renderGrass(ctx, state) {
  const cam = state.camera;
  const FLOWER_COLS = ['#ff6070', '#ffcc00', '#ff9020', '#cc44ff', '#ff90c0'];
  for (const g of state.grass) {
    if (g.x + C.TW < cam.rx || g.x > cam.rx + C.W) continue;
    if (g.y       < cam.ry  || g.y > cam.ry + C.H) continue;
    const bx   = g.x - cam.rx;
    const by   = g.y - cam.ry;
    const dx   = Math.round(g.shake);
    const seed = g.tx * 13 + g.ty * 7;

    // Grass blades
    const count = 2 + (seed % 2);
    for (let i = 0; i < count; i++) {
      const ox = Math.abs(seed * (i * 4 + 3)) % (C.TW - 1);
      const h  = 2 + ((seed + i * 3) % 2);
      ctx.fillStyle = '#3a9020';
      ctx.fillRect(bx + ox,      by - 1,     1, 1);
      ctx.fillStyle = '#50c030';
      ctx.fillRect(bx + ox + dx, by - h,     1, h - 1);
      ctx.fillStyle = '#70e050';
      ctx.fillRect(bx + ox + dx, by - h - 1, 1, 1);
    }

    // Foliage — deterministic per tile, 60% chance of something extra
    const foType = (seed * 17 + 3) % 10;
    const fo = 2 + (seed * 19 + 7) % 4; // x offset 2–5 within tile
    if (foType <= 2) {
      // Flower (30%)
      const col = FLOWER_COLS[(seed * 7 + 11) % 5];
      ctx.fillStyle = '#2a7010';
      ctx.fillRect(bx + fo + dx,     by - 1, 1, 1);
      ctx.fillStyle = '#3a9018';
      ctx.fillRect(bx + fo + dx,     by - 3, 1, 2);
      ctx.fillStyle = col;
      ctx.fillRect(bx + fo + dx - 1, by - 4, 3, 1); // horizontal petals
      ctx.fillRect(bx + fo + dx,     by - 5, 1, 1); // top petal
      ctx.fillStyle = '#ffff88';
      ctx.fillRect(bx + fo + dx,     by - 4, 1, 1); // center
    } else if (foType <= 4) {
      // Mushroom (20%)
      ctx.fillStyle = '#ddd8c0';
      ctx.fillRect(bx + fo + dx,     by - 1, 2, 2); // stem
      ctx.fillStyle = '#b8b09a';
      ctx.fillRect(bx + fo + dx + 1, by - 1, 1, 2); // stem shadow
      ctx.fillStyle = '#cc2800';
      ctx.fillRect(bx + fo + dx - 1, by - 3, 4, 2); // cap body
      ctx.fillStyle = '#ff4828';
      ctx.fillRect(bx + fo + dx - 1, by - 4, 4, 1); // cap top highlight
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(bx + fo + dx,     by - 4, 1, 1); // spot 1
      ctx.fillRect(bx + fo + dx + 2, by - 3, 1, 1); // spot 2
    } else if (foType === 5) {
      // Clover / small bush (10%)
      ctx.fillStyle = '#3a9018';
      ctx.fillRect(bx + fo + dx,     by - 1, 1, 2); // stem
      ctx.fillStyle = '#50c828';
      ctx.fillRect(bx + fo + dx - 1, by - 3, 1, 1); // left leaf
      ctx.fillRect(bx + fo + dx + 1, by - 3, 1, 1); // right leaf
      ctx.fillRect(bx + fo + dx,     by - 4, 1, 1); // top leaf
      ctx.fillStyle = '#78e840';
      ctx.fillRect(bx + fo + dx,     by - 3, 1, 1); // center bright
    }
    // foType 6–9 → no extra foliage (40%)
  }
}

// === WATERFALL / WATER SURFACE ===

export function renderWaterfallFX(ctx, state) {
  const cam   = state.camera;
  const tiles = state.level.tiles;
  const f     = state.frameCount;

  const startTX = Math.floor(cam.rx / C.TW);
  const endTX   = Math.ceil((cam.rx + C.W) / C.TW);
  const startTY = Math.floor(cam.ry / C.TH);
  const endTY   = Math.ceil((cam.ry + C.H) / C.TH);

  for (let ty = startTY; ty <= endTY; ty++) {
    for (let tx = startTX; tx <= endTX; tx++) {
      if (tileAt(tiles, tx, ty) !== C.TILE.WATERFALL) continue;
      if (tileAt(tiles, tx, ty + 1) === C.TILE.WATERFALL) continue; // only base tile

      const dx = tx * C.TW - cam.rx;
      const dy = ty * C.TH - cam.ry;

      // Animated spray mist below the waterfall base
      for (let px = 0; px < C.TW; px++) {
        for (let py = 1; py <= 5; py++) {
          const v = Math.sin(px * 1.1 + f * 0.14 + py * 0.7) * 0.5 + 0.5;
          if (v > 0.58) {
            ctx.globalAlpha = (v - 0.58) * 1.4 * (1 - py / 6) * 0.75;
            ctx.fillStyle = '#b0d8ff';
            ctx.fillRect(dx + px, dy + C.TH + py - 1, 1, 1);
          }
        }
      }
    }
  }
  ctx.globalAlpha = 1.0;
}


export function renderWaterSurface(ctx, state) {
  const cam   = state.camera;
  const tiles = state.level.tiles;
  const f     = state.frameCount;

  const startTX = Math.floor(cam.rx / C.TW) - 1;
  const endTX   = Math.ceil((cam.rx + C.W) / C.TW) + 1;
  const startTY = Math.floor(cam.ry / C.TH);
  const endTY   = Math.ceil((cam.ry + C.H) / C.TH);

  for (let ty = startTY; ty <= endTY; ty++) {
    for (let tx = startTX; tx <= endTX; tx++) {
      if (tileAt(tiles, tx, ty) !== C.TILE.WATER) continue;
      if (tileAt(tiles, tx, ty - 1) === C.TILE.WATER) continue;

      const bx  = tx * C.TW - cam.rx;
      const by  = ty * C.TH - cam.ry;
      const wx0 = tx * C.TW;

      for (let px = 0; px < C.TW; px++) {
        const wx = wx0 + px;
        // Two waves travelling in opposite directions, combined into interference pattern
        const v = Math.sin(wx * 0.18 - f * 0.05) * 0.55
                + Math.sin(wx * 0.31 + f * 0.07) * 0.45;
        if (v > 0.55) {
          ctx.globalAlpha = (v - 0.55) * 1.8 * 0.75;
          ctx.fillStyle = '#c8ecff';
          ctx.fillRect(bx + px, by + 1, 1, 1);
        }
      }
    }
  }
  ctx.globalAlpha = 1.0;
}
