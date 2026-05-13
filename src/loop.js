import { C } from './constants.js';
import { pollInput } from './input.js';
import { updatePlayer, updateCamera, updateCrumbleTiles, restoreCrumbleTiles, makePlayer } from './player.js';
import {
  updateEntities, carryPlayerOnPlatforms,
  makeEnemy, makeJumper, makeCoin, makeBigCoin, makeShop,
  makeMovingPlatform, makeTree, makeStatue, makeSquirrel, makeBird, makeFish, makeEntity,
} from './entities.js';
import { updateParticles, renderGrass, renderWaterfallFX, renderWaterSurface } from './effects.js';
import { updateGrass } from './state.js';
import { saveUpgrades, saveCaveTiles } from './storage.js';
import { updateShopRoom, renderShopRoom, enterShop, exitShop, _doEnterShop, _doExitShop } from './shop.js';
import { updateCaveRoom, renderCaveRoom, enterCave, exitCave, _doEnterCave, _doExitCave } from './cave.js';
import { updateEditor } from './editor.js';
import { render } from './render.js';

function tick(state) {
  pollInput(state.input);

  // Fade transition between world and shop
  if (state.transition.phase) {
    state.transition.frames++;
    const mid = Math.floor(state.transition.total / 2);
    if (state.transition.frames === mid) {
      const isCave = state.transition.target === 'cave';
      if (state.transition.phase === 'enter') { if (isCave) _doEnterCave(state); else _doEnterShop(state); }
      else                                     { if (isCave) _doExitCave(state);  else _doExitShop(state);  }
    }
    if (state.transition.frames >= state.transition.total) state.transition.phase = null;
    state.frameCount++;
    return;
  }

  if (state.input.pressed.EDITOR) {
    if (state.caveRoom.active) {
      if (state.caveRoom.editorActive) saveCaveTiles(state.caveRoom.tiles);
      state.caveRoom.editorActive = !state.caveRoom.editorActive;
    } else if (state.shopRoom.active) {
      state.shopRoom.shopEditorActive = !state.shopRoom.shopEditorActive;
    } else {
      state.editor.active = !state.editor.active;
    }
  }
  if (state.input.pressed.DEBUG)   state.debug   = !state.debug;
  if (state.input.pressed.GODMODE) state.godMode = !state.godMode;

  if (state.caveRoom.active) {
    updateCaveRoom(state);
    state.frameCount++;
    return;
  }

  if (state.shopRoom.active) {
    updateShopRoom(state);
    state.frameCount++;
    return;
  }

  if (state.editor.active) {
    updateEditor(state);
  } else {
    if (state.input.pressed.NET && !state.player.won) {
      for (const e of state.entities) {
        if (e.type === 'shop' && !e.dead) {
          const p = state.player;
          if (p.x + p.w > e.x + 14 && p.x < e.x + 26 &&
              p.y + p.h > e.y + 27 && p.y < e.y + 45) {
            enterShop(state, e);
            state.input.pressed.NET = false;
            break;
          }
        }
      }
    }
    // Auto-enter cave: walk into left wall at bottom of map
    if (!state.transition.phase && !state.player.won) {
      const p = state.player;
      if (p.x <= 0 && p.y + p.h > 3940 && p.onGround) {
        enterCave(state);
      }
    }
    if (state.input.pressed.RESTART) {
      restoreCrumbleTiles(state);
      state.player = makePlayer(state.level.spawn.x, state.level.spawn.y);
      state.score = 0; state.gems = 0;
      state.upgrades = { jump: 0, speed: 0, net: 0, hat: 0 };
      saveUpgrades(state.upgrades);
      state.entities = state.level.entityDefs.map(def => {
        if (def.type === 'enemy')     return makeEnemy(def.x, def.y);
        if (def.type === 'jumper')    return makeJumper(def.x, def.y);
        if (def.type === 'coin')      return makeCoin(def.x, def.y);
        if (def.type === 'bigcoin')   return makeBigCoin(def.x, def.y);
        if (def.type === 'shop')      return makeShop(def.x, def.y);
        if (def.type === 'mplatform') return makeMovingPlatform(def.x, def.y, def.bx, def.by, def.material, def.w);
        if (def.type === 'tree')      return makeTree(def.x, def.y, def.variant);
        if (def.type === 'statue')    return makeStatue(def.x, def.y);
        if (def.type === 'squirrel')  return makeSquirrel(def.x, def.y);
        if (def.type === 'bird')      return makeBird(def.x, def.y);
        if (def.type === 'fish')      return makeFish(def.x, def.y);
        return makeEntity(def.x, def.y, 7, 7, def.type);
      });
      Object.assign(state.caveRoom, { active: true, px: 24, py: 153, pvx: 0, pvy: 0, pfacing: 1, ponGround: false, jumpHoldFrames: 0, dropFrames: 0, autoWalk: 0 });
    }

    if (state.player.won && state.input.pressed.JUMP) {
      restoreCrumbleTiles(state);
      state.player = makePlayer(state.level.spawn.x, state.level.spawn.y);
      state.player.won = false;
      state.score = 0; state.gems = 0;
      state.entities = state.level.entityDefs.map(def => {
        if (def.type === 'enemy')     return makeEnemy(def.x, def.y);
        if (def.type === 'jumper')    return makeJumper(def.x, def.y);
        if (def.type === 'coin')      return makeCoin(def.x, def.y);
        if (def.type === 'bigcoin')   return makeBigCoin(def.x, def.y);
        if (def.type === 'shop')      return makeShop(def.x, def.y);
        if (def.type === 'mplatform') return makeMovingPlatform(def.x, def.y, def.bx, def.by, def.material, def.w);
        if (def.type === 'tree')      return makeTree(def.x, def.y, def.variant);
        if (def.type === 'statue')    return makeStatue(def.x, def.y);
        if (def.type === 'squirrel')  return makeSquirrel(def.x, def.y);
        if (def.type === 'bird')      return makeBird(def.x, def.y);
        if (def.type === 'fish')      return makeFish(def.x, def.y);
        return makeEntity(def.x, def.y, 7, 7, def.type);
      });
      Object.assign(state.caveRoom, { active: true, px: 24, py: 153, pvx: 0, pvy: 0, pfacing: 1, ponGround: false, jumpHoldFrames: 0, dropFrames: 0, autoWalk: 0 });
    }

    updatePlayer(state);
    updateEntities(state);
    carryPlayerOnPlatforms(state);
    updateParticles(state);
    updateGrass(state);
    updateCrumbleTiles(state);
  }

  updateCamera(state);

  // Zone transition announcements
  if (!state.caveRoom.active && !state.shopRoom.active && !state.editor.active) {
    const ry = state.camera.ry;
    const cg = Math.max(0, Math.min(1, (ry - 800) / 400));
    const ci = Math.max(0, Math.min(1, (400 - ry) / 400));
    const ct = Math.max(0, 1 - Math.max(cg, ci));
    const dominant = cg >= ct && cg >= ci ? 'grass' : ci >= ct ? 'ice' : 'temple';
    const za = state.zoneAnnounce;
    if (dominant !== za.lastZone) {
      const ZONE_NAMES = { grass: 'Verdant Hollow', temple: 'The Sunken Ruins', ice: 'Frostveil Heights' };
      za.lastZone = dominant;
      za.name = ZONE_NAMES[dominant];
      za.frames = 200;
    }
    if (za.frames > 0) za.frames--;
  }

  state.frameCount++;
}

function startLoop(state, ctx, tileset) {
  let lastTime = 0;
  let fps = 60;
  let fpsTimer = 0;
  let fpsCount = 0;

  function frame(ts) {
    const dt = ts - lastTime;
    lastTime = ts;
    fpsTimer += dt;
    fpsCount++;
    if (fpsTimer >= 500) {
      fps = Math.round(fpsCount / (fpsTimer / 1000));
      fpsTimer = 0; fpsCount = 0;
    }
    tick(state);
    render(ctx, state, tileset, fps);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}

export { tick, startLoop };
