import { C } from './constants.js';
import { SFX } from './sfx.js';
import { tileAt, isSolid, tileW, tileH } from './map.js';
import { moveX, moveY, applyGravity, checkTileInteraction } from './physics.js';
import { makeBullet } from './entities.js';

export function makePlayer(x, y) {
  return {
    x, y, w: 6, h: 7,
    vx: 0, vy: 0,
    onGround: false,
    coyote: 0,
    jumpBuffer: 0,
    jumpHold: 0,
    dead: false,
    won: false,
    dropFrames: 0,
    facing: 1,
    wasOnGround: false,
    prevVy: 0,
    sprinting: false,
    onWall: false,
    wallDir: 0,
    wallJumpTimer: 0,
    netSwinging: false,
    netSwingTimer: 0,
    netAttached: false,
    poleX: 0, poleY: 0,
    ropeLen: 0, ropeAngle: 0,
    swingAngularVel: 0,
    fallDist: 0,
    peakFallDist: 0,
    landRecovery: 0,
    onPlatform: false,
    platformVx: 0,
    platformVy: 0,
    platformMaterial: null,
    health: 3,
    maxHealth: 3,
    hurtTimer: 0,
  };
}

export function restoreCrumbleTiles(state) {
  for (const [key, data] of state.crumbleTiles) {
    if (data.gone) {
      const [tx, ty] = key.split(',').map(Number);
      if (state.level.tiles[ty]) state.level.tiles[ty][tx] = C.TILE.CRUMBLE;
    }
  }
  state.crumbleTiles.clear();
}

export function respawnPlayer(state) {
  const p = state.player;
  const sp = state.level.spawn;
  p.x = sp.x; p.y = sp.y;
  p.vx = 0; p.vy = 0;
  p.dead = false;
  p.netAttached = false;
  p.netSwinging = false; p.netSwingTimer = 0;
  p.fallDist = 0;
  p.onPlatform = false; p.platformMaterial = null; p.platformVx = 0; p.platformVy = 0;
  p.health = p.maxHealth; p.hurtTimer = 0;
  restoreCrumbleTiles(state);
}

export function damagePlayer(state) {
  const p = state.player;
  if (p.hurtTimer > 0 || p.dead) return;
  p.health -= 1;
  if (p.health <= 0) {
    SFX.death();
    respawnPlayer(state);
  } else {
    SFX.hurt();
    p.hurtTimer = 60;
  }
}

export function updateCrumbleTiles(state) {
  const tiles = state.level.tiles;
  for (const [key, data] of state.crumbleTiles) {
    const [tx, ty] = key.split(',').map(Number);
    if (!data.gone) {
      data.timer--;
      if (data.timer <= 0) {
        if (tiles[ty]) tiles[ty][tx] = C.TILE.EMPTY;
        data.gone = true;
        SFX.crumble();
      }
    }
  }
}

export function updatePlayer(state) {
  const p = state.player;
  const inp = state.input;

  if (p.won) return;
  if (p.hurtTimer > 0) p.hurtTimer--;

  if (state.godMode) {
    const spd = inp.held.SPRINT ? 8.0 : 4.0;
    p.vx = 0; p.vy = 0;
    if (inp.held.LEFT)  p.vx = -spd;
    if (inp.held.RIGHT) p.vx =  spd;
    if (inp.held.JUMP)  p.vy = -spd;
    if (inp.held.DOWN)  p.vy =  spd;
    if (p.vx !== 0) p.facing = p.vx > 0 ? 1 : -1;
    p.x += p.vx;
    p.y += p.vy;
    p.onGround = false;
    p.onWall = false;
    p.netAttached = false;
    p.netSwinging = false;
    p.netSwingTimer = 0;
    return;
  }

  let left  = inp.held.LEFT;
  let right = inp.held.RIGHT;
  if (state.autoWalk > 0) { state.autoWalk--; right = true; left = false; }
  const jump  = inp.pressed.JUMP;
  const jumpH = inp.held.JUMP;

  if (p.dropFrames > 0) p.dropFrames--;
  if (inp.held.DOWN && p.onGround) p.dropFrames = 10;

  const tiles = state.level.tiles;
  const wty1 = Math.floor((p.y + 1) / C.TH);
  const wty2 = Math.floor((p.y + p.h - 2) / C.TH);
  const touchLeft  = isSolid(tiles, Math.floor((p.x - 1) / C.TW), wty1) ||
                     isSolid(tiles, Math.floor((p.x - 1) / C.TW), wty2);
  const touchRight = isSolid(tiles, Math.floor((p.x + p.w) / C.TW), wty1) ||
                     isSolid(tiles, Math.floor((p.x + p.w) / C.TW), wty2);
  p.onWall  = !p.onGround && ((touchLeft && left) || (touchRight && right));
  p.wallDir = (touchLeft && left) ? -1 : (touchRight && right) ? 1 : 0;

  if (p.wallJumpTimer > 0) {
    p.wallJumpTimer--;
  } else {
    const airMult = p.fallDist >= 12 * C.TH ? 0.55
                  : p.landRecovery > 0 ? 0.55 + 0.45 * (1 - p.landRecovery / 50)
                  : 1;
    const speedMult = 1 + 0.2 * state.upgrades.speed;
    const speed = (inp.held.SPRINT ? C.SPRINT_SPEED : C.WALK_SPEED) * airMult * speedMult;
    if (left)       p.vx = p.platformMaterial === 'ice' ? Math.min(p.vx - 0.12, -speed) : -speed;
    else if (right) p.vx = p.platformMaterial === 'ice' ? Math.max(p.vx + 0.12,  speed) :  speed;
    else if (p.platformMaterial === 'ice') p.vx *= 0.94;
    else            p.vx = 0;
  }
  p.sprinting = inp.held.SPRINT && (left || right) && p.wallJumpTimer === 0;

  const _pt = tileAt(tiles, Math.floor((p.x + p.w / 2) / C.TW), Math.floor((p.y + p.h / 2) / C.TH));
  const inWater = _pt === C.TILE.WATER || _pt === C.TILE.WATERFALL;
  p.inWater = inWater;

  if (p.onGround) p.coyote = C.COYOTE_FRAMES;
  else if (p.coyote > 0) p.coyote--;

  if (jump) p.jumpBuffer = C.JUMP_BUFFER_FRAMES;
  else if (p.jumpBuffer > 0) p.jumpBuffer--;

  if (p.jumpBuffer > 0 && (p.coyote > 0 || p.onWall || inWater)) {
    if (p.onWall && p.coyote === 0) {
      p.vy = C.WALL_JUMP_FORCE;
      p.vx = -p.wallDir * C.WALL_JUMP_VX;
      p.wallJumpTimer = C.WALL_JUMP_LOCK;
      SFX.wallJump();
    } else {
      p.vy = C.JUMP_FORCE * (1 + 0.3 * state.upgrades.jump);
      SFX.jump();
    }
    p.coyote    = 0;
    p.jumpBuffer = 0;
    p.jumpHold  = C.JUMP_HOLD_FRAMES;
  }

  if (jumpH && p.jumpHold > 0) {
    p.vy -= C.JUMP_HOLD;
    p.jumpHold--;
  } else {
    p.jumpHold = 0;
  }

  if (inp.mouse.clicked) {
    const cx = p.x + p.w / 2;
    const cy = p.y + p.h / 2;
    const zoom = state.camera.zoom;
    const mx = inp.mouse.x / zoom + state.camera.rx;
    const my = inp.mouse.y / zoom + state.camera.ry;
    const dx = mx - cx, dy = my - cy;
    const len = Math.hypot(dx, dy);
    if (len > 0) state.entities.push(makeBullet(cx - 1, cy - 1, dx / len * 4, dy / len * 4));
  }

  if (p.netAttached) {
    p.vx = 0; p.vy = 0;
    p.onGround = false;
    if (inp.pressed.NET) {
      p.netAttached = false;
      p.vy = -4.2;
      SFX.poleBoost();
    }
    return;
  }

  if (inp.pressed.NET && !p.netSwinging) {
    p.netSwinging = true;
    p.netSwingTimer = 0;
    SFX.netThrow();
  }
  if (p.netSwinging) {
    p.netSwingTimer++;
    const NET_LEN = 16 + state.upgrades.net * 8;
    const swingFrac = Math.sin((p.netSwingTimer / C.NET_SWING_FRAMES) * Math.PI);
    const netAngle = Math.PI + Math.PI * swingFrac;
    const tipWorldX = p.x + 3 + p.facing * Math.cos(netAngle) * NET_LEN;
    const tipWorldY = p.y + 2 + Math.sin(netAngle) * NET_LEN;
    const tipTX = Math.floor(tipWorldX / C.TW);
    const tipTY = Math.floor(tipWorldY / C.TH);
    for (const se of state.entities) {
      if (se.type !== 'squirrel' || se.dead) continue;
      if (tipWorldX >= se.x && tipWorldX < se.x + se.w &&
          tipWorldY >= se.y && tipWorldY < se.y + se.h) {
        se.dead = true;
        state.level.entityDefs = state.level.entityDefs.filter(
          dd => !(dd.type === 'squirrel' && dd.x === se.data.spawnX && dd.y === se.data.spawnY)
        );
        state.caughtSquirrels = (state.caughtSquirrels || 0) + 1;
        p.netSwinging = false; p.netSwingTimer = 0;
        SFX.netAttach();
        break;
      }
    }
    if (tileAt(tiles, tipTX, tipTY) === C.TILE.POLE) {
      p.netSwinging = false; p.netSwingTimer = 0;
      p.netAttached = true;
      SFX.netAttach();
      p.poleX = tipTX * C.TW + C.TW / 2;
      p.poleY = tipTY * C.TH + C.TH / 2;
      p.facing = p.poleX > p.x + p.w / 2 ? 1 : -1;
      p.x = p.poleX - 3 - p.facing * NET_LEN;
      p.y = p.poleY - 2;
      p.vx = 0; p.vy = 0;
    } else if (p.netSwingTimer >= C.NET_SWING_FRAMES) {
      p.netSwinging = false;
      p.netSwingTimer = 0;
    }
  }

  if (inWater) {
    p.vy = Math.min(p.vy + C.GRAVITY * 0.18, 1.0);
    p.vx *= 0.85;
    p.vy *= 0.90;
  } else {
    applyGravity(p);
  }

  if (p.onWall && p.vy > C.WALL_SLIDE_SPEED) p.vy = C.WALL_SLIDE_SPEED;

  const prevBottom = p.y + p.h;
  moveX(state, p, p.vx);
  moveY(state, p, p.vy);

  for (const e of state.entities) {
    if (e.type !== 'shop' || e.dead) continue;
    const bob      = Math.round(Math.sin(state.frameCount * 0.04) * 2);
    const prevBob  = Math.round(Math.sin((state.frameCount - 1) * 0.04) * 2);
    const ledgeTop     = e.y + 44 - bob;
    const prevLedgeTop = e.y + 44 - prevBob;
    if (p.x + p.w > e.x + 2 && p.x < e.x + 38 &&
        p.y + p.h > ledgeTop &&
        prevBottom <= prevLedgeTop &&
        !p.dropFrames) {
      p.y = ledgeTop - p.h;
      p.vy = 0;
      p.onGround = true;
    }
  }

  const hit = checkTileInteraction(state, p);
  if (hit === 'spike') { damagePlayer(state); }
  if (hit === 'goal')  { SFX.goal(); p.won = true; }

  if (p.onGround || p.vy < 0) {
    if (p.onGround && p.fallDist > 0) {
      p.peakFallDist = p.fallDist;
      if (p.fallDist >= 12 * C.TH) p.landRecovery = 50;
    }
    p.fallDist = 0;
  } else {
    p.fallDist += p.vy;
  }
  if (p.landRecovery > 0) p.landRecovery--;
}

export function updateCamera(state) {
  const cam = state.camera;
  const p = state.player;
  const tiles = state.level.tiles;

  if (state.input.mouse.scroll !== 0) {
    cam.zoom = Math.max(1, Math.min(4, cam.zoom - state.input.mouse.scroll * 0.001));
  }
  const zoom = cam.zoom;
  const vw = C.W / zoom;
  const vh = C.H / zoom;

  const targetX = Math.round(p.x + p.w / 2 - vw / 2);
  const targetY = Math.round(p.y + p.h / 2 - vh / 2);

  cam.x += (targetX - cam.x) * 0.15;
  cam.y += (targetY - cam.y) * 0.15;

  if (Math.abs(cam.x - targetX) < 0.5) cam.x = targetX;
  if (Math.abs(cam.y - targetY) < 0.5) cam.y = targetY;

  const maxX = tileW(tiles) * C.TW - vw;
  const maxY = tileH(tiles) * C.TH - vh;
  cam.x = Math.max(0, Math.min(cam.x, maxX));
  cam.y = Math.min(cam.y, maxY);

  cam.rx = Math.round(cam.x);
  cam.ry = Math.round(cam.y);
  if (cam.shake > 0) cam.shake = Math.max(0, cam.shake - 0.35);
}
