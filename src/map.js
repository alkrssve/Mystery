import { C } from './constants.js';

export function parseLevelASCII(str) {
  const MAP = { '#': C.TILE.SOLID, '.': C.TILE.EMPTY, '=': C.TILE.ONE_WAY, '^': C.TILE.SPIKE, 'G': C.TILE.GOAL, 'D': C.TILE.DIRT, 'C': C.TILE.CONCRETE, 'M': C.TILE.MOSSY, 'V': C.TILE.VINE, 'L': C.TILE.POLE, 'P': C.TILE.EMPTY, 'E': C.TILE.EMPTY, 'J': C.TILE.EMPTY, 'o': C.TILE.EMPTY, 'O': C.TILE.EMPTY, 'S': C.TILE.EMPTY, 'W': C.TILE.HARDWOOD, '~': C.TILE.WATER, '|': C.TILE.WATERFALL, 'v': C.TILE.SPIKE_DOWN, '<': C.TILE.SPIKE_LEFT, '>': C.TILE.SPIKE_RIGHT, 'F': C.TILE.CRUMBLE, 'Q': C.TILE.STONE_BG, 'I': C.TILE.PILLAR, 'T': C.TILE.TORCH, 'N': C.TILE.SIGN_INST, 'X': C.TILE.SIGN_SHOP, 'b': C.TILE.EMPTY, 'f': C.TILE.EMPTY };
  const allRows = str.trim().split('\n');
  const metaRow = allRows.find(r => r.startsWith('#META:'));
  const meta = metaRow ? JSON.parse(metaRow.slice(6)) : {};
  const rows = allRows.filter(r => !r.startsWith('#'));
  const tiles = [];
  const bgTiles = [];
  let spawn = { x: 16, y: 16 };
  const entityDefs = [];
  for (let r = 0; r < rows.length; r++) {
    const row = [];
    const bgRow = [];
    for (let c = 0; c < Math.min(rows[r].length, C.MAP_W); c++) {
      const ch = rows[r][c];
      const isBg = ch === 'B';
      row.push(isBg ? C.TILE.EMPTY : (MAP[ch] ?? C.TILE.EMPTY));
      bgRow.push(isBg);
      if (ch === 'P') spawn = { x: c * C.TW, y: r * C.TH };
      if (ch === 'E') entityDefs.push({ x: c * C.TW, y: r * C.TH, type: 'enemy' });
      if (ch === 'J') entityDefs.push({ x: c * C.TW, y: r * C.TH, type: 'jumper' });
      if (ch === 'o') entityDefs.push({ x: c * C.TW, y: r * C.TH, type: 'coin' });
      if (ch === 'O') entityDefs.push({ x: c * C.TW, y: r * C.TH, type: 'bigcoin' });
      if (ch === 'S') entityDefs.push({ x: c * C.TW, y: r * C.TH, type: 'shop' });
      if (ch === 'q') entityDefs.push({ x: c * C.TW, y: r * C.TH, type: 'squirrel' });
      if (ch === 'b') entityDefs.push({ x: c * C.TW, y: r * C.TH, type: 'bird' });
    }
    tiles.push(row);
    bgTiles.push(bgRow);
  }
  if (meta.mplatforms) {
    for (const mp of meta.mplatforms) {
      entityDefs.push({ type: 'mplatform', x: mp.ax, y: mp.ay, bx: mp.bx, by: mp.by, material: mp.material || 'wood', w: mp.w || 24 });
    }
  }
  if (meta.trees) {
    for (const tr of meta.trees) {
      entityDefs.push({ type: 'tree', x: tr.x, y: tr.y, variant: tr.variant || 0 });
    }
  }
  if (meta.statues) {
    for (const s of meta.statues) {
      entityDefs.push({ type: 'statue', x: s.x, y: s.y });
    }
  }
  if (meta.fish) {
    for (const fi of meta.fish) {
      entityDefs.push({ type: 'fish', x: fi.x, y: fi.y });
    }
  }
  if (meta.bgOverlap) {
    for (const { rx, ry } of meta.bgOverlap) {
      if (bgTiles[ry]) bgTiles[ry][rx] = true;
    }
  }
  return { tiles, bgTiles, spawn, entityDefs };
}

export function tileAt(tiles, tx, ty) {
  if (ty < 0) return C.TILE.EMPTY;
  if (ty >= tiles.length) return C.TILE.SOLID;
  const row = tiles[ty];
  if (!row || tx < 0) return C.TILE.SOLID;
  if (tx >= row.length) return C.TILE.EMPTY;
  return row[tx];
}

export function isSolid(tiles, tx, ty) {
  const t = tileAt(tiles, tx, ty);
  return t === C.TILE.SOLID || t === C.TILE.DIRT || t === C.TILE.CONCRETE || t === C.TILE.MOSSY || t === C.TILE.HARDWOOD || t === C.TILE.CRUMBLE;
}

export function isOneWay(tiles, tx, ty) {
  return tileAt(tiles, tx, ty) === C.TILE.ONE_WAY;
}

export function isSpike(tiles, tx, ty) {
  const t = tileAt(tiles, tx, ty);
  return t === C.TILE.SPIKE || t === C.TILE.SPIKE_DOWN || t === C.TILE.SPIKE_LEFT || t === C.TILE.SPIKE_RIGHT;
}

export function isGoal(tiles, tx, ty) {
  return tileAt(tiles, tx, ty) === C.TILE.GOAL;
}

export function tileW(tiles) { return tiles[0] ? tiles[0].length : 0; }
export function tileH(tiles) { return tiles.length; }

export function ensureLevelTopPad(levelData, minPad) {
  let topPad = 0;
  outer: for (let r = 0; r < levelData.tiles.length; r++) {
    for (let c = 0; c < levelData.tiles[r].length; c++) {
      if (levelData.tiles[r][c] !== C.TILE.EMPTY) break outer;
    }
    topPad++;
  }
  if (topPad < minPad) {
    const needed = minPad - topPad;
    const emptyRow = () => new Array(levelData.tiles[0].length).fill(C.TILE.EMPTY);
    const emptyBg  = () => new Array(levelData.tiles[0].length).fill(false);
    for (let i = 0; i < needed; i++) {
      levelData.tiles.unshift(emptyRow());
      levelData.bgTiles.unshift(emptyBg());
    }
    levelData.spawn.y += needed * C.TH;
    levelData.entityDefs.forEach(d => { d.y += needed * C.TH; });
  }
}
