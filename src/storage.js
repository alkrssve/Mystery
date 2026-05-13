import { C } from './constants.js';

export function loadUpgrades() {
  try { return JSON.parse(localStorage.getItem('mysteryUpgrades') || '{}'); } catch(_) { return {}; }
}

export function saveUpgrades(u) { localStorage.setItem('mysteryUpgrades', JSON.stringify(u)); }

export function loadCaveTiles() {
  try {
    const d = JSON.parse(localStorage.getItem('mysteryCaveTiles'));
    if (d && d[0] && d[0].length === 40) {
      if (!localStorage.getItem('mysteryCaveVineMigrated')) {
        for (let r = 0; r < d.length; r++)
          for (let c = 0; c < d[r].length; c++)
            if (d[r][c] === C.TILE.VINE) d[r][c] = C.TILE.MOSSY;
        localStorage.setItem('mysteryCaveVineMigrated', '1');
      }
      if (d.length === 23) return d;
      if (d.length === 22) { d.push(new Array(40).fill(0)); return d; }
    }
  } catch(_) {}
  return null;
}

export function saveCaveTiles(tiles) {
  try { localStorage.setItem('mysteryCaveTiles', JSON.stringify(tiles)); } catch(_) {}
}
