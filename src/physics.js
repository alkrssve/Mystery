import { C } from './constants.js';
import { isSolid, isOneWay, isSpike, isGoal } from './map.js';

export function moveX(state, ent, dx) {
  ent.x += dx;
  const tiles = state.level.tiles;
  const left  = Math.floor(ent.x / C.TW);
  const right = Math.floor((ent.x + ent.w) / C.TW);
  const top   = Math.floor(ent.y / C.TH);
  const bot   = Math.floor((ent.y + ent.h - 1) / C.TH);
  for (let ty = top; ty <= bot; ty++) {
    if (dx > 0 && isSolid(tiles, right, ty)) {
      ent.x = right * C.TW - ent.w;
      ent.vx = 0;
      break;
    }
    if (dx < 0 && isSolid(tiles, left, ty)) {
      ent.x = (left + 1) * C.TW;
      ent.vx = 0;
      break;
    }
  }
}

export function moveY(state, ent, dy) {
  ent.y += dy;
  const tiles = state.level.tiles;
  const left  = Math.floor(ent.x / C.TW);
  const right = Math.floor((ent.x + ent.w - 1) / C.TW);
  const top   = Math.floor(ent.y / C.TH);
  const bot   = Math.floor((ent.y + ent.h) / C.TH);
  const wasOnGround = ent.onGround;
  ent.onGround = false;
  for (let tx = left; tx <= right; tx++) {
    if (dy > 0) {
      if (isSolid(tiles, tx, bot)) {
        ent.y = bot * C.TH - ent.h;
        ent.vy = 0;
        ent.onGround = true;
        break;
      }
      const crossedIn = Math.floor((ent.y + ent.h - dy) / C.TH) < bot;
      if (isOneWay(tiles, tx, bot) && (wasOnGround || crossedIn) && !ent.dropFrames) {
        ent.y = bot * C.TH - ent.h;
        ent.vy = 0;
        ent.onGround = true;
        break;
      }
    }
    if (dy < 0 && isSolid(tiles, tx, top)) {
      ent.y = (top + 1) * C.TH;
      ent.vy = 0;
      break;
    }
  }
}

export function applyGravity(ent) {
  ent.vy = Math.min(ent.vy + C.GRAVITY, C.MAX_FALL);
}

export function checkTileInteraction(state, ent) {
  const tiles = state.level.tiles;
  const cx = Math.floor((ent.x + ent.w / 2) / C.TW);
  const cy = Math.floor((ent.y + ent.h / 2) / C.TH);
  const top = Math.floor(ent.y / C.TH);
  const bot = Math.floor((ent.y + ent.h - 1) / C.TH);
  const lft = Math.floor(ent.x / C.TW);
  const rgt = Math.floor((ent.x + ent.w - 1) / C.TW);
  if (isSpike(tiles, cx, cy) || isSpike(tiles, cx, top) || isSpike(tiles, cx, bot) ||
      isSpike(tiles, lft, cy) || isSpike(tiles, rgt, cy)) return 'spike';
  if (isGoal(tiles, cx, cy)) return 'goal';
  return null;
}
