import { C } from './constants.js';
import { tileAt, tileW, tileH, isSolid } from './map.js';
import { pixelText, pixelTextW } from './render.js';
import { saveCaveTiles } from './storage.js';
import { buildGrass } from './state.js';
import {
  makeEnemy, makeJumper, makeCoin, makeBigCoin, makeShop,
  makeMovingPlatform, makeTree, makeStatue, makeSquirrel, makeBird, makeFish, makeEntity,
} from './entities.js';

let _saveFileHandle = null;
let _editorState = null;

// uiCtx is set by main.js after canvas creation
let uiCtx = null;
export function setUiCtx(ctx) { uiCtx = ctx; }

document.addEventListener('keydown', e => {
  if (e.ctrlKey && e.code === 'KeyS' && _editorState?.editor?.active) {
    e.preventDefault();
    exportToClipboard(_editorState);
  }
});

async function exportToClipboard(state) {
  const text = serializeMap(state);
  try {
    await navigator.clipboard.writeText(text);
    state.editor.copyFeedback = 120;
    state.editor._copyMsg = 'COPIED!';
  } catch (_) {
    state.editor.copyFeedback = 120;
    state.editor._copyMsg = 'COPY FAILED';
  }
}

function updateEditor(state) {
  _editorState = state;
  const ed = state.editor;
  const inp = state.input;
  const mx = inp.mouse.x, my = inp.mouse.y;
  let changed = false;

  const SLOT = 25;
  const TOTAL = 36;
  const VISIBLE = Math.floor(C.W / SLOT); // 12 slots visible at a time
  const PAL_X = Math.floor((C.W - VISIBLE * SLOT) / 2);
  const PAL_Y = 3;
  const BTN_X = C.W - 76, BTN_Y = 38, BTN_W = 72, BTN_H = 14;

  // Mouse wheel scrolls palette when hovering palette strip
  if (inp.mouse.scroll !== 0 && my >= 0 && my < PAL_Y + SLOT + 10) {
    ed.palScroll = Math.max(0, Math.min(TOTAL - VISIBLE, ed.palScroll + (inp.mouse.scroll > 0 ? 1 : -1)));
    inp.mouse.scroll = 0; // consume scroll so camera zoom is not also triggered
  }

  if (inp.mouse.clicked) {
    for (let vi = 0; vi < VISIBLE; vi++) {
      const i = ed.palScroll + vi;
      const sx = PAL_X + vi * SLOT;
      if (mx >= sx && mx < sx + SLOT && my >= PAL_Y && my < PAL_Y + SLOT) {
        if (i >= 22 && ed.tile === i) {
          ed.mpSizeIdx = ((ed.mpSizeIdx || 1) + 1) % 4;
        } else {
          ed.tile = i;
          if (i >= 22 && ed.mpSizeIdx === undefined) ed.mpSizeIdx = 1;
        }
        return;
      }
    }
    if (mx >= BTN_X && mx < BTN_X + BTN_W && my >= BTN_Y && my < BTN_Y + BTN_H) {
      saveToFile(state); return;
    }
  }

  if (my < 54) return;

  const zoom = state.camera.zoom;
  const worldX = mx / zoom + state.camera.rx;
  const worldY = my / zoom + state.camera.ry;
  const tx = Math.floor(worldX / C.TW);
  const ty = Math.floor(worldY / C.TH);

  if (ed.tile === 21) {
    // Cave BG slot: writes only to the background layer, never touches fg tiles
    if (inp.mouse.held) {
      if (inp.held.SPRINT) {
        if (!ed.lineStart) {
          ed.lineStart = { tx, ty }; ed.lineAxis = null;
          paintBgTile(state, tx, ty, true);
        } else {
          const ddx = Math.abs(tx - ed.lineStart.tx);
          const ddy = Math.abs(ty - ed.lineStart.ty);
          if (!ed.lineAxis && (ddx > 0 || ddy > 0)) ed.lineAxis = ddx >= ddy ? 'h' : 'v';
          if (ed.lineAxis === 'h') {
            const x0 = Math.min(tx, ed.lineStart.tx), x1 = Math.max(tx, ed.lineStart.tx);
            for (let x = x0; x <= x1; x++) paintBgTile(state, x, ed.lineStart.ty, true);
          } else if (ed.lineAxis === 'v') {
            const y0 = Math.min(ty, ed.lineStart.ty), y1 = Math.max(ty, ed.lineStart.ty);
            for (let y = y0; y <= y1; y++) paintBgTile(state, ed.lineStart.tx, y, true);
          } else {
            paintBgTile(state, tx, ty, true);
          }
        }
      } else {
        ed.lineStart = null; ed.lineAxis = null;
        paintBgTile(state, tx, ty, true);
      }
      changed = true;
    } else {
      ed.lineStart = null; ed.lineAxis = null;
    }
  } else if ((ed.tile < 10 || ed.tile >= 16) && (ed.tile < 22 || (ed.tile >= 25 && ed.tile <= 28) || ed.tile === 33)) {
    const tileId = ed.tile === 16 ? C.TILE.WATER :
                   ed.tile === 17 ? C.TILE.WATERFALL :
                   ed.tile === 18 ? C.TILE.SPIKE_DOWN :
                   ed.tile === 19 ? C.TILE.SPIKE_LEFT :
                   ed.tile === 20 ? C.TILE.SPIKE_RIGHT :
                   ed.tile === 25 ? C.TILE.CRUMBLE :
                   ed.tile === 26 ? C.TILE.STONE_BG :
                   ed.tile === 27 ? C.TILE.PILLAR :
                   ed.tile === 28 ? C.TILE.TORCH :
                   ed.tile === 33 ? C.TILE.SIGN_SHOP :
                   ed.tile;
    if (inp.mouse.held) {
      if (inp.held.SPRINT) {
        if (!ed.lineStart) {
          ed.lineStart = { tx, ty };
          ed.lineAxis = null;
          paintEditorTile(state, tx, ty, tileId);
        } else {
          const ddx = Math.abs(tx - ed.lineStart.tx);
          const ddy = Math.abs(ty - ed.lineStart.ty);
          if (!ed.lineAxis && (ddx > 0 || ddy > 0)) {
            ed.lineAxis = ddx >= ddy ? 'h' : 'v';
          }
          if (ed.lineAxis === 'h') {
            const x0 = Math.min(tx, ed.lineStart.tx), x1 = Math.max(tx, ed.lineStart.tx);
            for (let x = x0; x <= x1; x++) paintEditorTile(state, x, ed.lineStart.ty, tileId);
          } else if (ed.lineAxis === 'v') {
            const y0 = Math.min(ty, ed.lineStart.ty), y1 = Math.max(ty, ed.lineStart.ty);
            for (let y = y0; y <= y1; y++) paintEditorTile(state, ed.lineStart.tx, y, tileId);
          } else {
            paintEditorTile(state, tx, ty, tileId);
          }
        }
      } else {
        ed.lineStart = null; ed.lineAxis = null;
        paintEditorTile(state, tx, ty, tileId);
      }
      changed = true;
    } else {
      ed.lineStart = null; ed.lineAxis = null;
    }
  } else if (inp.mouse.clicked && ed.tile < 22) {
    if (ed.tile === 10) {
      state.level.spawn = { x: tx * C.TW, y: ty * C.TH };
      state.player.x = tx * C.TW; state.player.y = ty * C.TH;
      state.player.vx = 0; state.player.vy = 0;
      changed = true;
    } else if (ed.tile === 11) {
      const def = { x: tx * C.TW, y: ty * C.TH, type: 'enemy' };
      state.level.entityDefs.push(def);
      state.entities.push(makeEnemy(tx * C.TW, ty * C.TH));
      changed = true;
    } else if (ed.tile === 12) {
      const def = { x: tx * C.TW, y: ty * C.TH, type: 'jumper' };
      state.level.entityDefs.push(def);
      state.entities.push(makeJumper(tx * C.TW, ty * C.TH));
      changed = true;
    } else if (ed.tile === 13) {
      const def = { x: tx * C.TW, y: ty * C.TH, type: 'coin' };
      state.level.entityDefs.push(def);
      state.entities.push(makeCoin(tx * C.TW, ty * C.TH));
      changed = true;
    } else if (ed.tile === 14) {
      const def = { x: tx * C.TW, y: ty * C.TH, type: 'bigcoin' };
      state.level.entityDefs.push(def);
      state.entities.push(makeBigCoin(tx * C.TW, ty * C.TH));
      changed = true;
    } else if (ed.tile === 15) {
      const def = { x: tx * C.TW, y: ty * C.TH, type: 'shop' };
      state.level.entityDefs.push(def);
      state.entities.push(makeShop(tx * C.TW, ty * C.TH));
      changed = true;
    }
  }

  // Slots 29-30: trees (oak / pine) — click to place, base at clicked tile
  if (inp.mouse.clicked && (ed.tile === 29 || ed.tile === 30) && my >= 54) {
    const variant = ed.tile - 29; // 0=oak, 1=pine
    const gx = tx * C.TW;
    const gy = ty * C.TH; // def.y = ground level (top of clicked tile)
    const def = { x: gx, y: gy, type: 'tree', variant };
    state.level.entityDefs.push(def);
    state.entities.push(makeTree(gx, gy, variant));
    changed = true;
  }

  if (inp.mouse.clicked && ed.tile === 31 && my >= 54) {
    const gx = tx * C.TW, gy = ty * C.TH;
    const def = { x: gx, y: gy, type: 'statue' };
    state.level.entityDefs.push(def);
    state.entities.push(makeStatue(gx, gy));
    changed = true;
  }

  if (inp.mouse.clicked && ed.tile === 32 && my >= 54) {
    const gx = tx * C.TW, gy = ty * C.TH;
    const def = { x: gx, y: gy, type: 'squirrel' };
    state.level.entityDefs.push(def);
    state.entities.push(makeSquirrel(gx, gy));
    changed = true;
  }

  if (inp.mouse.clicked && ed.tile === 34 && my >= 54) {
    const gx = tx * C.TW, gy = ty * C.TH;
    const def = { x: gx, y: gy, type: 'bird' };
    state.level.entityDefs.push(def);
    state.entities.push(makeBird(gx, gy));
    changed = true;
  }

  if (inp.mouse.clicked && ed.tile === 35 && my >= 54) {
    const gx = tx * C.TW, gy = ty * C.TH;
    const def = { x: gx, y: gy, type: 'fish' };
    state.level.entityDefs.push(def);
    state.entities.push(makeFish(gx, gy));
    changed = true;
  }

  // Slots 22-24: moving platforms (wood/stone/ice) — drag to define path A→B
  const MP_MATERIAL = ['wood', 'stone', 'ice'];
  const MP_SIZES    = [16, 24, 32, 40];
  if (ed.tile >= 22 && ed.tile <= 24 && my >= 54) {
    const material = MP_MATERIAL[ed.tile - 22];
    const sz = MP_SIZES[ed.mpSizeIdx || 1];
    if (inp.mouse.clicked) {
      ed.mpDragging  = true;
      ed.mpDragStart = { x: worldX, y: worldY };
      ed.mpDragEnd   = { x: worldX + 4 * C.TW, y: worldY };
    }
    if (inp.mouse.held && ed.mpDragging) {
      ed.mpDragEnd = { x: worldX, y: worldY };
    }
    if (!inp.mouse.held && ed.mpDragging && ed.mpDragStart) {
      const s = ed.mpDragStart, en = ed.mpDragEnd;
      if (Math.hypot(en.x - s.x, en.y - s.y) > 4) {
        const def = { type: 'mplatform', x: s.x, y: s.y, bx: en.x, by: en.y, material, w: sz };
        state.level.entityDefs.push(def);
        state.entities.push(makeMovingPlatform(def.x, def.y, def.bx, def.by, def.material, def.w));
        changed = true;
      }
      ed.mpDragging = false; ed.mpDragStart = null; ed.mpDragEnd = null;
    }
  } else if (!inp.mouse.held) {
    ed.mpDragging = false; ed.mpDragStart = null; ed.mpDragEnd = null;
  }

  if (inp.mouse.rightHeld) {
    paintEditorTile(state, tx, ty, C.TILE.EMPTY);
    paintBgTile(state, tx, ty, false);
    const beforeLen = state.level.entityDefs.length;
    state.level.entityDefs = state.level.entityDefs.filter(def => {
      const dtx = Math.floor(def.x / C.TW), dty = Math.floor(def.y / C.TH);
      if (def.type === 'shop') return !(tx >= dtx && tx < dtx + 5 && ty >= dty && ty < dty + 5);
      if (def.type === 'tree') {
        const groundRow = Math.round(def.y / C.TH);
        return !(tx >= dtx && tx < dtx + 2 && ty >= groundRow - 6 && ty < groundRow);
      }
      if (def.type === 'statue') {
        const groundRow = Math.round(def.y / C.TH);
        return !(tx >= dtx && tx < dtx + 3 && ty >= groundRow - 4 && ty < groundRow);
      }
      return dtx !== tx || dty !== ty;
    });
    if (state.level.entityDefs.length !== beforeLen) {
      state.entities = state.level.entityDefs.map(def => {
        if (def.type === 'enemy')   return makeEnemy(def.x, def.y);
        if (def.type === 'jumper')  return makeJumper(def.x, def.y);
        if (def.type === 'coin')    return makeCoin(def.x, def.y);
        if (def.type === 'bigcoin') return makeBigCoin(def.x, def.y);
        if (def.type === 'tree')      return makeTree(def.x, def.y, def.variant);
        if (def.type === 'statue')    return makeStatue(def.x, def.y);
        if (def.type === 'squirrel')  return makeSquirrel(def.x, def.y);
        return makeEntity(def.x, def.y, 7, 7, def.type);
      });
    }
    changed = true;
  }

  if (changed) {
    saveToLocalStorage(state);
    state.grass = buildGrass(state.level.tiles);
  }
}

function renderEditor(ctx, state, tileset) {
  const ed = state.editor;
  const inp = state.input;
  const LABELS = ['.', '#', '=', '^', 'G', 'D', 'C', 'M', 'V', 'L', 'P', 'E', 'J', 'o', 'O', 'S', '~', '|', 'v', '<', '>', 'B', 'Tw', 'Ts', 'Ti', 'F', 'Q', 'Pi', 'Tr', 'Oa', 'Pn', 'St', 'Sq', 'Sg', 'Bd', 'Fi'];
  const SLOT = 25;
  const TOTAL = 36; // 0-35
  const VISIBLE = Math.floor(C.W / SLOT); // 12 slots visible at a time
  const PAL_X = Math.floor((C.W - VISIBLE * SLOT) / 2);
  const PAL_Y = 3;
  const BTN_X = C.W - 76, BTN_Y = 38, BTN_W = 72, BTN_H = 14;

  // Two-zone bar: palette row + label/save row
  ctx.fillStyle = 'rgba(0,0,0,0.88)';
  ctx.fillRect(0, 0, C.W, 36);
  ctx.fillStyle = 'rgba(0,0,0,0.72)';
  ctx.fillRect(0, 36, C.W, 18);
  ctx.fillStyle = '#333333';
  ctx.fillRect(0, 35, C.W, 1); // divider line

  pixelText(uiCtx, 'EDITOR MODE', 4, 42, '#ffff00', 1);

  // Scroll arrows
  if (ed.palScroll > 0) {
    ctx.fillStyle = '#888888';
    ctx.fillRect(PAL_X - 10, PAL_Y + 8, 8, 9);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(PAL_X - 8, PAL_Y + 11, 4, 1);
    ctx.fillRect(PAL_X - 7, PAL_Y + 10, 2, 1);
    ctx.fillRect(PAL_X - 7, PAL_Y + 12, 2, 1);
    ctx.fillRect(PAL_X - 6, PAL_Y + 9,  1, 1);
    ctx.fillRect(PAL_X - 6, PAL_Y + 13, 1, 1);
  }
  if (ed.palScroll < TOTAL - VISIBLE) {
    const ax = PAL_X + VISIBLE * SLOT + 2;
    ctx.fillStyle = '#888888';
    ctx.fillRect(ax, PAL_Y + 8, 8, 9);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(ax, PAL_Y + 11, 4, 1);
    ctx.fillRect(ax + 1, PAL_Y + 10, 2, 1);
    ctx.fillRect(ax + 1, PAL_Y + 12, 2, 1);
    ctx.fillRect(ax + 2, PAL_Y + 9,  1, 1);
    ctx.fillRect(ax + 2, PAL_Y + 13, 1, 1);
  }

  for (let vi = 0; vi < VISIBLE; vi++) {
    const i = ed.palScroll + vi;
    const sx = PAL_X + vi * SLOT;
    ctx.fillStyle = ed.tile === i ? '#ffff00' : '#555555';
    ctx.fillRect(sx, PAL_Y, SLOT, SLOT);
    ctx.fillStyle = '#111111';
    ctx.fillRect(sx + 1, PAL_Y + 1, SLOT - 2, SLOT - 2);

    if (i === 0) {
      ctx.fillStyle = '#333333';
      ctx.fillRect(sx + 5, PAL_Y + 3, 20, 20);
    } else if (i >= 1 && i <= 6) {
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(tileset, i * C.TW, 0, C.TW, C.TH, sx + 5, PAL_Y + 3, 20, 20);
    } else if (i === 7) {
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(tileset, 80, 0, C.TW, C.TH, sx + 5, PAL_Y + 3, 20, 20);
    } else if (i === 8) {
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(tileset, 88, 0, C.TW, C.TH, sx + 5, PAL_Y + 3, 20, 20);
    } else if (i === 9) {
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(tileset, 112, 0, C.TW, C.TH, sx + 5, PAL_Y + 3, 20, 20);
    } else if (i === 10) {
      ctx.fillStyle = '#4488ff';
      ctx.fillRect(sx + 5, PAL_Y + 3, 20, 20);
      pixelText(uiCtx, 'P', sx + 10, PAL_Y + 8, '#ffffff', 2);
    } else if (i === 11) {
      // Slug bird palette icon — 1px per game pixel, centered in 25×25 slot
      const bpx = sx + 5, bpy = PAL_Y + 10; // body top; feather is 4px above
      ctx.fillStyle = '#7a1818'; ctx.fillRect(bpx+10, bpy-1, 1, 2);  // feather stalk
      ctx.fillStyle = '#d03020'; ctx.fillRect(bpx+ 9, bpy-3, 3, 1);  // feather body
      ctx.fillStyle = '#ff5838'; ctx.fillRect(bpx+10, bpy-4, 2, 1);  // feather tip
      ctx.fillStyle = '#1e3808'; ctx.fillRect(bpx+ 8, bpy-1, 6, 1);  // head hump outline
      ctx.fillStyle = '#5a7025'; ctx.fillRect(bpx+ 9, bpy-1, 4, 1);  // head hump fill
      ctx.fillStyle = '#1e3808'; ctx.fillRect(bpx+ 2, bpy,   12, 1); // top edge
      ctx.fillStyle = '#1e3808'; ctx.fillRect(bpx,    bpy+1,  1, 6); // left border
      ctx.fillStyle = '#1e3808'; ctx.fillRect(bpx+13, bpy,    1, 6); // right border
      ctx.fillStyle = '#1e3808'; ctx.fillRect(bpx+ 2, bpy+6, 11, 1); // bottom edge
      ctx.fillStyle = '#5a7025'; ctx.fillRect(bpx+ 3, bpy,    9, 1); // top fill
      ctx.fillStyle = '#5a7025'; ctx.fillRect(bpx+ 1, bpy+1, 11, 3); // upper body
      ctx.fillStyle = '#789828'; ctx.fillRect(bpx+ 1, bpy+4, 11, 2); // belly
      ctx.fillStyle = '#86b03a'; ctx.fillRect(bpx+ 3, bpy,    4, 1); // top shine
      ctx.fillStyle = '#100800'; ctx.fillRect(bpx+11, bpy+1,  2, 3); // eye
      ctx.fillStyle = '#ffffff'; ctx.fillRect(bpx+11, bpy+1,  1, 1); // glint
      ctx.fillStyle = '#c89020'; ctx.fillRect(bpx+14, bpy+1,  2, 1); // upper beak
      ctx.fillStyle = '#c89020'; ctx.fillRect(bpx+14, bpy+2,  1, 1); // lower beak
    } else if (i === 12) {
      ctx.fillStyle = '#aa44ff';
      ctx.fillRect(sx + 5, PAL_Y + 3, 20, 20);
      pixelText(uiCtx, 'J', sx + 10, PAL_Y + 8, '#ffffff', 2);
    } else if (i === 13) {
      ctx.fillStyle = '#cc9900';
      ctx.fillRect(sx + 9, PAL_Y + 5, 12, 16);
      ctx.fillRect(sx + 7, PAL_Y + 7, 16, 12);
      ctx.fillStyle = '#ffdd00';
      ctx.fillRect(sx + 10, PAL_Y + 7, 8, 12);
      ctx.fillStyle = '#ffff88';
      ctx.fillRect(sx + 8, PAL_Y + 7, 5, 3);
    } else if (i === 14) {
      ctx.fillStyle = '#cc7700';
      ctx.fillRect(sx + 8, PAL_Y + 4, 14, 18);
      ctx.fillRect(sx + 5, PAL_Y + 7, 20, 12);
      ctx.fillStyle = '#ffaa00';
      ctx.fillRect(sx + 7, PAL_Y + 6, 16, 14);
      ctx.fillStyle = '#ffff99';
      ctx.fillRect(sx + 7, PAL_Y + 6, 8, 5);
    } else if (i === 15) {
      // Shop thumbnail (miniature building)
      ctx.fillStyle = '#2a1000';
      ctx.fillRect(sx + 3, PAL_Y + 2, 24, 24);
      ctx.fillStyle = '#7a2010';
      ctx.fillRect(sx + 4, PAL_Y + 3, 22, 5);
      ctx.fillStyle = '#b03020';
      ctx.fillRect(sx + 4, PAL_Y + 3, 22, 1);
      ctx.fillStyle = '#c07820';
      ctx.fillRect(sx + 4, PAL_Y + 8, 22, 3);
      ctx.fillStyle = '#c4a870';
      ctx.fillRect(sx + 4, PAL_Y + 11, 22, 14);
      ctx.fillStyle = '#5a3010';
      ctx.fillRect(sx + 5,  PAL_Y + 12, 6, 6);
      ctx.fillRect(sx + 19, PAL_Y + 12, 6, 6);
      ctx.fillStyle = '#7ac4e8';
      ctx.fillRect(sx + 6,  PAL_Y + 13, 4, 4);
      ctx.fillRect(sx + 20, PAL_Y + 13, 4, 4);
      ctx.fillStyle = '#5a3010';
      ctx.fillRect(sx + 12, PAL_Y + 17, 6, 8);
      ctx.fillStyle = '#1a0800';
      ctx.fillRect(sx + 13, PAL_Y + 18, 4, 7);
    } else if (i === 16) {
      ctx.globalAlpha = 0.72;
      ctx.fillStyle = '#0a2878';
      ctx.fillRect(sx + 5, PAL_Y + 3, 20, 20);
      ctx.fillStyle = '#60b0ff';
      ctx.fillRect(sx + 5, PAL_Y + 3, 20, 2);
      ctx.fillStyle = '#1848c0';
      ctx.fillRect(sx + 5, PAL_Y + 9,  20, 1);
      ctx.fillRect(sx + 5, PAL_Y + 15, 20, 1);
      ctx.globalAlpha = 1.0;
    } else if (i === 17) {
      ctx.globalAlpha = 0.78;
      ctx.fillStyle = '#0a2878';
      ctx.fillRect(sx + 5, PAL_Y + 3, 20, 20);
      ctx.fillStyle = '#d0f0ff';
      ctx.fillRect(sx + 5, PAL_Y + 3, 20, 1);
      ctx.fillStyle = '#70b8ff';
      ctx.fillRect(sx + 7,  PAL_Y + 3, 2, 20);
      ctx.fillRect(sx + 12, PAL_Y + 3, 2, 20);
      ctx.fillRect(sx + 18, PAL_Y + 3, 2, 20);
      ctx.globalAlpha = 1.0;
    } else if (i === 18) {
      // SPIKE_DOWN thumbnail — tips pointing down
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(tileset, 152, 0, 8, 8, sx + 5, PAL_Y + 3, 20, 20);
    } else if (i === 19) {
      // SPIKE_LEFT thumbnail — tips pointing left
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(tileset, 168, 0, 8, 8, sx + 5, PAL_Y + 3, 20, 20);
    } else if (i === 20) {
      // SPIKE_RIGHT thumbnail — tips pointing right
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(tileset, 160, 0, 8, 8, sx + 5, PAL_Y + 3, 20, 20);
    } else if (i === 21) {
      ctx.fillStyle = '#b48850';
      ctx.fillRect(sx + 5, PAL_Y + 3, 20, 20);
    } else if (i === 25) {
      // CRUMBLE tile thumbnail
      ctx.fillStyle = '#a06030';
      ctx.fillRect(sx + 5, PAL_Y + 3, 20, 20);
      ctx.fillStyle = '#c07840';
      ctx.fillRect(sx + 5, PAL_Y + 3, 20, 3);
      ctx.fillStyle = '#5a2a0a';
      ctx.fillRect(sx + 5, PAL_Y + 18, 20, 5);
      ctx.fillStyle = '#7a3c18';
      ctx.fillRect(sx + 10, PAL_Y + 10, 2, 5);
      ctx.fillRect(sx + 17, PAL_Y + 10, 2, 5);
      ctx.fillStyle = '#3a160a';
      ctx.fillRect(sx + 7, PAL_Y + 8, 6, 1);
    } else if (i === 26) {
      // STONE_BG thumbnail
      ctx.fillStyle = '#1a1a22';
      ctx.fillRect(sx + 5, PAL_Y + 3, 20, 20);
      ctx.fillStyle = '#2e2e3a';
      ctx.fillRect(sx + 5,  PAL_Y + 4,  9, 6);
      ctx.fillRect(sx + 15, PAL_Y + 4,  9, 6);
      ctx.fillRect(sx + 5,  PAL_Y + 12, 12, 6);
      ctx.fillRect(sx + 18, PAL_Y + 12,  7, 6);
      ctx.fillStyle = '#3c3c4c';
      ctx.fillRect(sx + 5,  PAL_Y + 4,  2, 2);
      ctx.fillRect(sx + 15, PAL_Y + 4,  2, 2);
      ctx.fillRect(sx + 5,  PAL_Y + 12, 2, 2);
      ctx.fillRect(sx + 18, PAL_Y + 12, 2, 2);
    } else if (i === 27) {
      // PILLAR thumbnail — single pillar (cap + shaft + base)
      const px = sx + 11; // center of 20px area at sx+5
      ctx.fillStyle = '#a89868';
      ctx.fillRect(sx + 5, PAL_Y + 3,  20, 3); // capital
      ctx.fillRect(sx + 7, PAL_Y + 6,  16, 1); // taper
      ctx.fillRect(px - 3, PAL_Y + 7,  6,  8); // shaft
      ctx.fillRect(sx + 7, PAL_Y + 15, 16, 1); // taper
      ctx.fillRect(sx + 5, PAL_Y + 16, 20, 3); // base
      ctx.fillStyle = '#d4c8a8';
      ctx.fillRect(sx + 5, PAL_Y + 3,  20, 1); // capital highlight
      ctx.fillRect(px - 3, PAL_Y + 7,  1,  8); // shaft highlight
      ctx.fillStyle = '#6a5840';
      ctx.fillRect(sx + 5, PAL_Y + 18, 20, 1); // base shadow
    } else if (i === 28) {
      // TORCH thumbnail — pole + bracket + animated flame
      const tx2 = sx + 12, ty2 = PAL_Y + 4;
      ctx.fillStyle = '#2a1a08';
      ctx.fillRect(tx2 + 1, ty2 + 9,  2, 10); // pole
      ctx.fillStyle = '#3a2510';
      ctx.fillRect(tx2 - 2, ty2 + 13, 8, 2);  // bracket
      ctx.fillStyle = '#7a5028';
      ctx.fillRect(tx2,     ty2 + 7,  4, 3);  // cup
      ctx.fillStyle = '#c83000';
      ctx.fillRect(tx2,     ty2,      4, 8);  // flame base
      ctx.fillStyle = '#ff7010';
      ctx.fillRect(tx2 + 1, ty2,      2, 7);  // flame mid
      ctx.fillStyle = '#ffcc30';
      ctx.fillRect(tx2 + 1, ty2 + 2,  2, 4);  // flame bright
      ctx.fillStyle = '#fff8a0';
      ctx.fillRect(tx2 + 1, ty2 + 2,  1, 2);  // flame tip
    } else if (i === 29) {
      // OAK TREE thumbnail — rounded canopy + trunk, scaled ~40% into 25px slot
      const ox = sx + 5, oy = PAL_Y + 1;
      // Trunk
      ctx.fillStyle = '#3c1c08'; ctx.fillRect(ox+7, oy+14, 4, 8);
      ctx.fillStyle = '#5e3814'; ctx.fillRect(ox+7, oy+14, 1, 7);
      // Canopy
      ctx.fillStyle = '#193808';
      ctx.fillRect(ox+6,  oy+0, 6,  1);
      ctx.fillRect(ox+4,  oy+1, 10, 1);
      ctx.fillRect(ox+2,  oy+2, 14, 1);
      ctx.fillRect(ox+1,  oy+3, 16, 8);
      ctx.fillRect(ox+2,  oy+11,14, 1);
      ctx.fillRect(ox+4,  oy+12,10, 1);
      ctx.fillRect(ox+6,  oy+13, 6, 1);
      ctx.fillStyle = '#2c600e';
      ctx.fillRect(ox+7,  oy+1, 4,  1);
      ctx.fillRect(ox+5,  oy+2, 8,  1);
      ctx.fillRect(ox+3,  oy+3, 12, 7);
      ctx.fillRect(ox+5,  oy+10,8,  2);
      ctx.fillRect(ox+7,  oy+12,4,  1);
      ctx.fillStyle = '#3c7c18';
      ctx.fillRect(ox+5,  oy+2, 7,  2);
      ctx.fillRect(ox+3,  oy+4, 8,  5);
      ctx.fillRect(ox+2,  oy+5, 7,  3);
      ctx.fillStyle = '#50a020';
      ctx.fillRect(ox+6,  oy+2, 4,  1);
      ctx.fillRect(ox+4,  oy+3, 5,  2);
      ctx.fillRect(ox+3,  oy+5, 4,  2);
      ctx.fillStyle = '#64c42c';
      ctx.fillRect(ox+7,  oy+1, 2,  1);
      ctx.fillRect(ox+5,  oy+3, 2,  1);
    } else if (i === 30) {
      // PINE TREE thumbnail — triangular tiers, scaled into 25px slot
      const px = sx + 5, py = PAL_Y + 1;
      // Trunk
      ctx.fillStyle = '#3a1c08'; ctx.fillRect(px+8, py+16, 3, 6);
      ctx.fillStyle = '#5e3010'; ctx.fillRect(px+8, py+16, 1, 5);
      // Bottom tier
      ctx.fillStyle = '#0c2006'; ctx.fillRect(px+2,  py+12, 15, 8); ctx.fillRect(px+0,  py+16, 19, 4);
      ctx.fillStyle = '#164808'; ctx.fillRect(px+3,  py+13, 13, 7); ctx.fillRect(px+1,  py+16, 17, 3);
      ctx.fillStyle = '#205e0c'; ctx.fillRect(px+3,  py+13, 7,  4); ctx.fillRect(px+1,  py+16, 8,  2);
      ctx.fillStyle = '#3aa018'; ctx.fillRect(px+3,  py+13, 3,  1);
      // Mid tier
      ctx.fillStyle = '#0c2006'; ctx.fillRect(px+3,  py+7, 13, 6); ctx.fillRect(px+2,  py+11, 15, 2);
      ctx.fillStyle = '#164808'; ctx.fillRect(px+4,  py+8, 11, 5); ctx.fillRect(px+3,  py+11, 13, 2);
      ctx.fillStyle = '#205e0c'; ctx.fillRect(px+4,  py+8, 6,  3); ctx.fillRect(px+3,  py+11, 7,  1);
      ctx.fillStyle = '#3aa018'; ctx.fillRect(px+5,  py+8, 2,  1);
      // Top tier
      ctx.fillStyle = '#0c2006'; ctx.fillRect(px+5,  py+3, 9,  5); ctx.fillRect(px+4,  py+7, 11, 2);
      ctx.fillStyle = '#164808'; ctx.fillRect(px+6,  py+4, 7,  4); ctx.fillRect(px+5,  py+7, 9,  1);
      ctx.fillStyle = '#205e0c'; ctx.fillRect(px+6,  py+4, 4,  2);
      // Tip
      ctx.fillStyle = '#0c2006'; ctx.fillRect(px+7,  py+0, 5, 4);
      ctx.fillStyle = '#164808'; ctx.fillRect(px+8,  py+1, 3, 3);
      ctx.fillStyle = '#3aa018'; ctx.fillRect(px+8,  py+1, 1, 1);
    } else if (i === 31) {
      // OWL STATUE thumbnail — ear tufts, round head with eyes, body, base
      const ox = sx + 7, oy = PAL_Y + 1;
      // Ear tufts
      ctx.fillStyle = '#888888'; ctx.fillRect(ox+1, oy+0, 1, 2); ctx.fillRect(ox+6, oy+0, 1, 2);
      ctx.fillStyle = '#545454'; ctx.fillRect(ox+0, oy+0, 1, 2); ctx.fillRect(ox+7, oy+0, 1, 2);
      // Head
      ctx.fillStyle = '#888888'; ctx.fillRect(ox+0, oy+2, 8, 7);
      ctx.fillStyle = '#aaaaaa'; ctx.fillRect(ox+0, oy+2, 3, 3);
      ctx.fillStyle = '#707070'; ctx.fillRect(ox+6, oy+2, 2, 7);
      ctx.fillStyle = '#545454'; ctx.fillRect(ox+0, oy+2, 8, 1); ctx.fillRect(ox+0, oy+8, 8, 1);
      // Eyes
      ctx.fillStyle = '#545454'; ctx.fillRect(ox+1, oy+3, 2, 3); ctx.fillRect(ox+5, oy+3, 2, 3);
      ctx.fillStyle = '#9a9a9a'; ctx.fillRect(ox+1, oy+4, 1, 1); ctx.fillRect(ox+5, oy+4, 1, 1);
      ctx.fillStyle = '#b2b2b2'; ctx.fillRect(ox+1, oy+3, 1, 1); ctx.fillRect(ox+5, oy+3, 1, 1);
      // Beak
      ctx.fillStyle = '#9a9a9a'; ctx.fillRect(ox+3, oy+6, 2, 1);
      // Body
      ctx.fillStyle = '#888888'; ctx.fillRect(ox+0, oy+9, 8, 7);
      ctx.fillStyle = '#9a9a9a'; ctx.fillRect(ox+0, oy+9, 2, 7);
      ctx.fillStyle = '#707070'; ctx.fillRect(ox+6, oy+9, 2, 7);
      ctx.fillStyle = '#545454'; ctx.fillRect(ox+0, oy+9, 8, 1); ctx.fillRect(ox+0, oy+15, 8, 1);
      ctx.fillStyle = '#545454'; ctx.fillRect(ox+0, oy+12, 8, 1);
      // Belly
      ctx.fillStyle = '#aaaaaa'; ctx.fillRect(ox+2, oy+10, 4, 4);
      // Base
      ctx.fillStyle = '#b2b2b2'; ctx.fillRect(ox+0, oy+16, 8,  1);
      ctx.fillStyle = '#888888'; ctx.fillRect(ox+0, oy+17, 8,  1);
      ctx.fillStyle = '#545454'; ctx.fillRect(ox+0, oy+18, 8,  1);
    } else if (i === 32) {
      // SQUIRREL thumbnail — sitting squirrel with tail curled up
      const qx = sx + 8, qy = PAL_Y + 3;
      // Tail curled up left
      ctx.fillStyle = '#6a2e10';
      ctx.fillRect(qx+0, qy+1, 2, 5); ctx.fillRect(qx+1, qy+0, 3, 2);
      ctx.fillStyle = '#a84a1c';
      ctx.fillRect(qx+1, qy+1, 1, 3); ctx.fillRect(qx+2, qy+0, 1, 1);
      // Body
      ctx.fillStyle = '#1a0c04'; ctx.fillRect(qx+2, qy+2, 6, 6);
      ctx.fillStyle = '#8a3c14'; ctx.fillRect(qx+3, qy+2, 5, 6);
      ctx.fillStyle = '#c05820'; ctx.fillRect(qx+3, qy+2, 2, 3);
      ctx.fillStyle = '#e0b050'; ctx.fillRect(qx+5, qy+4, 2, 3);
      // Head
      ctx.fillStyle = '#1a0c04'; ctx.fillRect(qx+3, qy+0, 5, 3);
      ctx.fillStyle = '#8a3c14'; ctx.fillRect(qx+4, qy+0, 4, 3);
      ctx.fillStyle = '#c05820'; ctx.fillRect(qx+4, qy+0, 2, 2);
      // Ear, eye, nose
      ctx.fillStyle = '#1a0c04';
      ctx.fillRect(qx+4, qy-1, 2, 2);
      ctx.fillRect(qx+6, qy+1, 1, 1);
      ctx.fillRect(qx+7, qy+2, 1, 1);
    } else if (i === 35) {
      // FISH thumbnail
      const fx = sx + 5, fy = PAL_Y + 8;
      ctx.fillStyle = '#801800'; ctx.fillRect(fx, fy, 3, 2); ctx.fillRect(fx, fy+2, 3, 2);
      ctx.fillStyle = '#c03008'; ctx.fillRect(fx+2, fy, 5, 4);
      ctx.fillStyle = '#f05020'; ctx.fillRect(fx+3, fy, 3, 4);
      ctx.fillStyle = '#f09050'; ctx.fillRect(fx+4, fy+1, 2, 2);
      ctx.fillStyle = '#e06030'; ctx.fillRect(fx+4, fy-1, 2, 1); ctx.fillRect(fx+5, fy-2, 1, 1);
      ctx.fillStyle = '#ffffff'; ctx.fillRect(fx+6, fy+1, 2, 2);
      ctx.fillStyle = '#0a0a18'; ctx.fillRect(fx+7, fy+1, 1, 1);
    } else if (i === 34) {
      // BIRD thumbnail — small blue-grey bird perched
      const bx = sx + 7, by2 = PAL_Y + 4;
      // Body
      ctx.fillStyle = '#1a2030'; ctx.fillRect(bx+1, by2+2, 8, 5);
      ctx.fillStyle = '#4a6080'; ctx.fillRect(bx+2, by2+2, 6, 4);
      ctx.fillStyle = '#6888a8'; ctx.fillRect(bx+2, by2+2, 4, 2);
      // Belly
      ctx.fillStyle = '#c8d8e8'; ctx.fillRect(bx+5, by2+3, 2, 3);
      // Head
      ctx.fillStyle = '#1a2030'; ctx.fillRect(bx+0, by2+0, 5, 3);
      ctx.fillStyle = '#4a6080'; ctx.fillRect(bx+1, by2+0, 4, 3);
      // Beak
      ctx.fillStyle = '#c8a020'; ctx.fillRect(bx+0, by2+1, 1, 1);
      // Eye
      ctx.fillStyle = '#ffffff'; ctx.fillRect(bx+3, by2+1, 1, 1);
      // Feet
      ctx.fillStyle = '#c8a020'; ctx.fillRect(bx+3, by2+7, 2, 1); ctx.fillRect(bx+6, by2+7, 2, 1);
    } else if (i === 33) {
      // SIGN_SHOP thumbnail — gold-tinted sign board + post
      const ih = SLOT - 10;
      const ix = sx + 5, iy = PAL_Y + 3;
      ctx.fillStyle = '#6a3818'; ctx.fillRect(ix, iy, ih, Math.round(ih * 0.62));
      ctx.fillStyle = '#c0a020'; ctx.fillRect(ix + 1, iy + 1, ih - 2, Math.round(ih * 0.62) - 2);
      ctx.fillStyle = '#e8c840'; ctx.fillRect(ix + 1, iy + 1, ih - 2, 1);
      ctx.fillStyle = '#887018'; ctx.fillRect(ix + 1, iy + Math.round(ih * 0.62) - 2, ih - 2, 1);
      ctx.fillStyle = '#6a3818'; ctx.fillRect(ix + Math.floor(ih / 2) - 1, iy + Math.round(ih * 0.62), 2, Math.round(ih * 0.38));
    } else if (i >= 22 && i <= 24) {
      // Moving platform thumbnails (wood/stone/ice)
      const [bodyCol, topCol, botCol] = i === 22 ? ['#7a4a18','#a06030','#3a200a']
                                      : i === 23 ? ['#888888','#bbbbbb','#444444']
                                                 : ['#6ab8ee','#c8eeff','#3a88bb'];
      ctx.fillStyle = '#44aaff';
      ctx.fillRect(sx + 2, PAL_Y + 13, 21, 1);
      ctx.fillStyle = bodyCol;
      ctx.fillRect(sx + 2, PAL_Y + 10, 21, 5);
      ctx.fillStyle = topCol;
      ctx.fillRect(sx + 2, PAL_Y + 10, 21, 1);
      ctx.fillStyle = botCol;
      ctx.fillRect(sx + 2, PAL_Y + 14, 21, 1);
      // size indicator dots when selected
      if (ed.tile === i) {
        const sizes = [16, 24, 32, 40], si = ed.mpSizeIdx || 1;
        for (let d = 0; d < 4; d++) {
          ctx.fillStyle = d === si ? '#ffff00' : '#555555';
          ctx.fillRect(sx + 3 + d * 5, PAL_Y + 17, 4, 2);
        }
      }
    }

    pixelText(uiCtx, LABELS[i], sx + 3, PAL_Y + 23, ed.tile === i ? '#ffff00' : '#888888');
  }

  // Scroll position dots
  if (TOTAL > VISIBLE) {
    const dotW = 3, dotGap = 2;
    const totalDots = TOTAL - VISIBLE + 1;
    const dotsW = totalDots * (dotW + dotGap) - dotGap;
    let dotX = Math.floor((C.W - dotsW) / 2);
    for (let d = 0; d < totalDots; d++) {
      ctx.fillStyle = d === ed.palScroll ? '#ffff00' : '#444444';
      ctx.fillRect(dotX, PAL_Y + SLOT + 2, dotW, 2);
      dotX += dotW + dotGap;
    }
  }

  ctx.fillStyle = '#224422';
  ctx.fillRect(BTN_X, BTN_Y, BTN_W, BTN_H);
  pixelText(uiCtx, 'SAVE FILE', BTN_X + 9, BTN_Y + 4, '#44ff44');

  if (ed.copyFeedback > 0) {
    ed.copyFeedback--;
    const msg = ed._copyMsg || 'SAVED!';
    const col = msg === 'COPY FAILED' ? '#ff4444' : '#44ff44';
    const msgW = pixelTextW(msg, 2);
    ctx.fillStyle = 'rgba(0,0,0,0.7)';
    ctx.fillRect(Math.round(C.W / 2 - msgW / 2) - 6, C.H / 2 - 12, msgW + 12, 18);
    pixelText(uiCtx, msg, Math.round(C.W / 2 - msgW / 2), C.H / 2 - 3, col, 2);
  }

  const zoom = state.camera.zoom;
  const worldX = inp.mouse.x / zoom + state.camera.rx;
  const worldY = inp.mouse.y / zoom + state.camera.ry;
  const hTX = Math.floor(worldX / C.TW);
  const hTY = Math.floor(worldY / C.TH);
  const csx = (hTX * C.TW - state.camera.rx) * zoom;
  const csy = (hTY * C.TH - state.camera.ry) * zoom;
  if (csy >= 36) {
    ctx.strokeStyle = '#ffff00'; ctx.lineWidth = 0.5;
    ctx.strokeRect(csx, csy, C.TW * zoom, C.TH * zoom);
  }

  // Shift line preview
  if (inp.held.SPRINT && (ed.tile < 10 || ed.tile >= 16) && ed.lineStart) {
    ctx.fillStyle = 'rgba(255,255,0,0.25)';
    if (ed.lineAxis === 'h' || !ed.lineAxis) {
      const x0 = Math.min(hTX, ed.lineStart.tx), x1 = Math.max(hTX, ed.lineStart.tx);
      const py = (ed.lineStart.ty * C.TH - state.camera.ry) * zoom;
      for (let x = x0; x <= x1; x++) {
        ctx.fillRect((x * C.TW - state.camera.rx) * zoom, py, C.TW * zoom, C.TH * zoom);
      }
    } else {
      const y0 = Math.min(hTY, ed.lineStart.ty), y1 = Math.max(hTY, ed.lineStart.ty);
      const px = (ed.lineStart.tx * C.TW - state.camera.rx) * zoom;
      for (let y = y0; y <= y1; y++) {
        ctx.fillRect(px, (y * C.TH - state.camera.ry) * zoom, C.TW * zoom, C.TH * zoom);
      }
    }
  }

  const sp = state.level.spawn;
  ctx.strokeStyle = '#4488ff'; ctx.lineWidth = 1;
  ctx.strokeRect((sp.x - state.camera.rx - 1) * zoom, (sp.y - state.camera.ry - 1) * zoom, (C.TW + 2) * zoom, (C.TH + 2) * zoom);

  // Entity spawn markers — show def positions on the tile grid
  for (const def of state.level.entityDefs) {
    const sx = (def.x - state.camera.rx) * zoom;
    const sy = (def.y - state.camera.ry) * zoom;
    if (sy < 36 || sx < -(C.TW * zoom) || sx >= C.W || sy >= C.H) continue;
    let col, label;
    if      (def.type === 'enemy')    { col = 'rgba(255,68,34,0.60)';   label = 'E'; }
    else if (def.type === 'jumper')   { col = 'rgba(170,68,255,0.60)';  label = 'J'; }
    else if (def.type === 'coin')     { col = 'rgba(255,220,0,0.40)';   label = 'o'; }
    else if (def.type === 'bigcoin')  { col = 'rgba(255,160,0,0.40)';   label = 'O'; }
    else if (def.type === 'squirrel') { col = 'rgba(160,90,30,0.55)';   label = 'Sq'; }
    else if (def.type === 'bird')     { col = 'rgba(74,96,128,0.55)';    label = 'Bd'; }
    else if (def.type === 'fish')     { col = 'rgba(30,120,60,0.55)';    label = 'Fi'; }
    else if (def.type === 'shop') {
      const fw = 5 * C.TW * zoom, fh = 5 * C.TH * zoom;
      ctx.fillStyle = 'rgba(180,130,40,0.25)';
      ctx.fillRect(sx, sy, fw, fh);
      ctx.strokeStyle = 'rgba(255,200,80,0.85)'; ctx.lineWidth = 1;
      ctx.strokeRect(sx + 0.5, sy + 0.5, fw - 1, fh - 1);
      pixelText(uiCtx, 'SHOP', sx + 2, sy + 2, '#ffcc40');
      continue;
    }
    else if (def.type === 'tree') {
      const fw = 2 * C.TW * zoom, fh = 6 * C.TH * zoom;
      const tsy = sy - fh; // tree extends 6 tiles upward from def.y
      ctx.fillStyle = def.variant === 0 ? 'rgba(60,160,30,0.18)' : 'rgba(30,120,20,0.18)';
      ctx.fillRect(sx, tsy, fw, fh);
      ctx.strokeStyle = def.variant === 0 ? 'rgba(100,220,50,0.7)' : 'rgba(50,180,30,0.7)';
      ctx.lineWidth = 1;
      ctx.strokeRect(sx + 0.5, tsy + 0.5, fw - 1, fh - 1);
      pixelText(uiCtx, def.variant === 0 ? 'Oak' : 'Pine', sx + 1, tsy + 1, '#88ff44');
      continue;
    }
    else if (def.type === 'statue') {
      const fw = 3 * C.TW * zoom, fh = 4 * C.TH * zoom;
      const tsy = sy - fh;
      ctx.fillStyle = 'rgba(160,140,100,0.18)';
      ctx.fillRect(sx, tsy, fw, fh);
      ctx.strokeStyle = 'rgba(200,180,130,0.7)';
      ctx.lineWidth = 1;
      ctx.strokeRect(sx + 0.5, tsy + 0.5, fw - 1, fh - 1);
      pixelText(uiCtx, 'Stat', sx + 1, tsy + 1, '#d4c080');
      continue;
    }
    else continue;
    const tw = C.TW * zoom, th = C.TH * zoom;
    ctx.fillStyle = col;
    ctx.fillRect(sx, sy, tw, th);
    ctx.strokeStyle = 'rgba(255,255,255,0.7)'; ctx.lineWidth = 0.5;
    ctx.strokeRect(sx + 0.5, sy + 0.5, tw - 1, th - 1);
    pixelText(uiCtx, label, sx + 1, sy + 1, '#ffffff');
  }

  // Moving platform drag preview (slots 22-24)
  if (ed.tile >= 22 && ed.tile <= 24 && ed.mpDragging && ed.mpDragStart && ed.mpDragEnd) {
    const ax = (ed.mpDragStart.x - state.camera.rx) * zoom;
    const ay = (ed.mpDragStart.y - state.camera.ry) * zoom;
    const bx = (ed.mpDragEnd.x   - state.camera.rx) * zoom;
    const by = (ed.mpDragEnd.y   - state.camera.ry) * zoom;
    const sizes = [16, 24, 32, 40];
    const previewW = sizes[ed.mpSizeIdx || 1] * zoom;
    const matCol = ed.tile === 23 ? 'rgba(136,136,136,0.65)'
                 : ed.tile === 24 ? 'rgba(106,184,238,0.65)'
                                  : 'rgba(122,74,24,0.65)';
    ctx.strokeStyle = 'rgba(68,170,255,0.8)'; ctx.lineWidth = 1.5;
    ctx.setLineDash([4, 4]);
    ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(bx, by); ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = matCol;
    ctx.fillRect(ax, ay, previewW, 4 * zoom);
    ctx.fillStyle = 'rgba(68,170,255,0.9)';
    ctx.fillRect(ax - 3, ay - 3, 6, 6);
    ctx.fillStyle = 'rgba(255,160,50,0.9)';
    ctx.fillRect(bx - 3, by - 3, 6, 6);
  }

  const lineHint = (ed.tile >= 22 && ed.tile <= 24) ? '  DRAG=PATH CLICK=SIZE' : inp.held.SPRINT ? '  [SHIFT=LINE]' : '';
  const hintStr = `TILE(${hTX},${hTY}) LEFT=PAINT RIGHT=ERASE R=RESTART${lineHint}`;
  ctx.fillStyle = 'rgba(0,0,0,0.75)';
  ctx.fillRect(2, C.H - 14, pixelTextW(hintStr) + 6, 12);
  pixelText(uiCtx, hintStr, 5, C.H - 12, '#ffffff');
}

function paintEditorTile(state, tx, ty, tile) {
  const tiles = state.level.tiles;
  if (ty < 0 || ty >= tiles.length || !tiles[ty] || tx < 0 || tx >= tiles[ty].length) return;
  if (tile === C.TILE.STONE_BG && isSolid(tiles, tx, ty)) return;
  tiles[ty][tx] = tile;
}

function paintBgTile(state, tx, ty, val) {
  const bg = state.level.bgTiles;
  if (!bg || ty < 0 || ty >= bg.length || !bg[ty] || tx < 0 || tx >= bg[ty].length) return;
  bg[ty][tx] = val;
}

function serializeMap(state) {
  const TILE_CHAR = ['.', '#', '=', '^', 'G', 'D', 'C', 'M', 'V', 'L', 'W', '~', '|', 'v', '<', '>', '.', 'F', 'Q', 'I', 'T', 'N', 'X'];
  const bgT = state.level.bgTiles;
  const bgOverlap = [];
  const grid = state.level.tiles.map((row, ry) => row.map((t, rx) => {
    if (bgT && bgT[ry] && bgT[ry][rx]) {
      if (t === C.TILE.EMPTY) return 'B';
      bgOverlap.push({ rx, ry }); // non-empty tile with cave bg — save coords to META
    }
    return TILE_CHAR[t] ?? '.';
  }));
  const spTx = Math.floor(state.level.spawn.x / C.TW);
  const spTy = Math.floor(state.level.spawn.y / C.TH);
  if (grid[spTy] && spTx < grid[spTy].length) grid[spTy][spTx] = 'P';
  const mplatforms = [], trees = [], statues = [], fish = [];
  for (const def of state.level.entityDefs) {
    const etx = Math.floor(def.x / C.TW), ety = Math.floor(def.y / C.TH);
    if (def.type === 'mplatform') { mplatforms.push({ ax: def.x, ay: def.y, bx: def.bx, by: def.by, material: def.material || 'wood', w: def.w || 24 }); continue; }
    if (def.type === 'tree')   { trees.push({ x: def.x, y: def.y, variant: def.variant || 0 }); continue; }
    if (def.type === 'statue') { statues.push({ x: def.x, y: def.y }); continue; }
    if (def.type === 'fish')   { fish.push({ x: def.x, y: def.y }); continue; }
    if (!grid[ety] || etx >= grid[ety].length) continue;
    if (def.type === 'enemy')    grid[ety][etx] = 'E';
    if (def.type === 'jumper')   grid[ety][etx] = 'J';
    if (def.type === 'coin')     grid[ety][etx] = 'o';
    if (def.type === 'bigcoin')  grid[ety][etx] = 'O';
    if (def.type === 'shop')     grid[ety][etx] = 'S';
    if (def.type === 'squirrel') grid[ety][etx] = 'q';
    if (def.type === 'bird')     grid[ety][etx] = 'b';
  }
  let out = grid.map(r => r.join('')).join('\n');
  const meta = {};
  if (mplatforms.length > 0) meta.mplatforms = mplatforms;
  if (trees.length > 0)      meta.trees       = trees;
  if (statues.length > 0)    meta.statues     = statues;
  if (fish.length > 0)       meta.fish        = fish;
  if (bgOverlap.length > 0)  meta.bgOverlap   = bgOverlap;
  if (Object.keys(meta).length > 0) out += '\n#META:' + JSON.stringify(meta);
  return out;
}

function saveToLocalStorage(state) {
  localStorage.setItem('mysteryLevel', serializeMap(state));
}

async function saveToFile(state) {
  saveToLocalStorage(state);
  if (!window.showSaveFilePicker) { state.editor.copyFeedback = 90; return; }
  try {
    if (!_saveFileHandle) {
      _saveFileHandle = await window.showSaveFilePicker({
        suggestedName: 'engine.html',
        types: [{ description: 'HTML File', accept: { 'text/html': ['.html'] } }],
      });
    }
    const marker = 'const DEMO_LEVEL_ASCII = `';
    let source = document.documentElement.outerHTML;
    const start = source.indexOf(marker);
    const closeIdx = source.indexOf('`' + ';', start + marker.length);
    if (start !== -1 && closeIdx !== -1) {
      source = source.slice(0, start) +
        'const DEMO_LEVEL_ASCII = `\n' + serializeMap(state) + '\n`' + ';' +
        source.slice(closeIdx + 2);
    }
    const writable = await _saveFileHandle.createWritable();
    await writable.write('<!DOCTYPE html>\n' + source);
    await writable.close();
    state.editor.copyFeedback = 90;
  } catch (e) {
    if (e.name !== 'AbortError') { _saveFileHandle = null; state.editor.copyFeedback = 90; }
  }
}

export { updateEditor, renderEditor, serializeMap, saveToLocalStorage, paintEditorTile, paintBgTile };
