import { C } from './constants.js';
import { makeInput, attachInput } from './input.js';
import { loadUpgrades, loadCaveTiles } from './storage.js';
import { makePlayer } from './player.js';
import {
  makeEnemy, makeJumper, makeCoin, makeBigCoin, makeShop,
  makeMovingPlatform, makeTree, makeStatue, makeSquirrel, makeBird, makeFish, makeEntity,
} from './entities.js';
import { makeCaveTiles } from './cave.js';

export function buildGrass(tiles) {
  const patches = [];
  for (let ty = 0; ty < tiles.length; ty++) {
    if (!tiles[ty]) continue;
    for (let tx = 0; tx < tiles[ty].length; tx++) {
      const id = tiles[ty][tx];
      if ((id === C.TILE.SOLID || id === C.TILE.DIRT) &&
          (ty === 0 || tiles[ty - 1][tx] === C.TILE.EMPTY)) {
        patches.push({ tx, ty, x: tx * C.TW, y: ty * C.TH, shake: 0 });
      }
    }
  }
  return patches;
}

export function updateGrass(state) {
  const p = state.player;
  for (const g of state.grass) {
    const playerOverlap = p.x + p.w > g.x && p.x < g.x + C.TW &&
                          p.y + p.h >= g.y - 3 && p.y + p.h <= g.y + 2;
    if (playerOverlap && Math.abs(p.vx) > 0.1) g.shake = 3.5 * Math.sign(p.vx);
    for (const e of state.entities) {
      if (e.dead || e.noPhysics) continue;
      const entOverlap = e.x + e.w > g.x && e.x < g.x + C.TW &&
                         e.y + e.h >= g.y - 3 && e.y + e.h <= g.y + 2;
      if (entOverlap && Math.abs(e.vx) > 0.1) g.shake = 2.5 * Math.sign(e.vx);
    }
    if (g.shake !== 0) {
      g.shake *= -0.88;
      if (Math.abs(g.shake) < 0.02) g.shake = 0;
    }
  }
}

export function makeState(level) {
  if (!level.bgTiles) {
    level.bgTiles = level.tiles.map(row => new Array(row.length).fill(false));
  }
  const input = makeInput();
  attachInput(input);
  const entities = level.entityDefs.map(def => {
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
  return {
    level,
    player: makePlayer(level.spawn.x, level.spawn.y),
    entities,
    particles: [],
    grass: buildGrass(level.tiles),
    camera: { x: 0, y: 0, rx: 0, ry: 0, zoom: 1, shake: 0, spawnRy: Math.max(0, level.spawn.y - Math.round(C.H / 2)) },
    input,
    debug: false,
    godMode: false,
    editor: { active: false, tile: 1, copyFeedback: 0, lineStart: null, lineAxis: null, palScroll: 0 },
    frameCount: 0,
    score: 0,
    gems: 0,
    upgrades: (() => { const u = loadUpgrades(); return { jump: u.jump|0, speed: u.speed|0, net: u.net|0, hat: u.hat|0, color: u.color ?? 0 }; })(),
    shopRoom: { active: false, px: 60, py: 165, pvx: 0, pvy: 0, pfacing: 1, ponGround: false, jumpHoldFrames: 0, dropFrames: 0, shopEditorActive: false, shopEditorTile: 10, tiles: Array.from({length: 22}, () => new Array(40).fill(0)), nearStand: -1, purchaseFeedback: 0, witchTalking: false, witchDialogLine: 0, nearMirror: false, mirrorOpen: false, mirrorSel: 0 },
    caveRoom: { active: true, px: 24, py: 153, pvx: 0, pvy: 0, pfacing: 1, ponGround: false, jumpHoldFrames: 0, dropFrames: 0, autoWalk: 0, tiles: loadCaveTiles() || makeCaveTiles(), editorActive: false, editorTile: C.TILE.DIRT },
    transition: { phase: null, frames: 0, total: 22 },
    autoWalk: 0,
    crumbleTiles: new Map(),
    zoneAnnounce: { name: '', frames: 0, lastZone: '' },
  };
}
