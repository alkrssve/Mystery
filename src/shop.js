import { C, PLAYER_COLORS, MIRROR_X, SHOP_ITEMS, WITCH_LINES } from './constants.js';
import { SFX } from './sfx.js';
import { saveUpgrades } from './storage.js';
import { pixelText, pixelTextW, drawPlayerHat, uiCtx, tileset } from './render.js';

export function enterShop(state) {
  SFX.shopEnter();
  state.transition = { phase: 'enter', frames: 0, total: 22, target: 'shop' };
}

export function exitShop(state) {
  SFX.shopExit();
  state.transition = { phase: 'exit', frames: 0, total: 22, target: 'shop' };
}

export function _doEnterShop(state) {
  const r = state.shopRoom;
  r.active = true;
  r.px = 148; r.py = 145;
  r.pvx = 0;  r.pvy = 0;
  r.pfacing = 1;
  r.ponGround = false;
  r.jumpHoldFrames = 0;
}

export function _doExitShop(state) {
  state.shopRoom.active = false;
}

function shopTileIsSolid(shopTiles, tx, ty) {
  if (tx < 0 || ty < 0 || tx >= 40 || ty >= 22) return false;
  return shopTiles[ty] && shopTiles[ty][tx] === C.TILE.HARDWOOD;
}

function shopMoveX(r, shopTiles) {
  const PW = 6, PH = 7;
  r.px += r.pvx;
  const left  = Math.floor(r.px / 8);
  const right = Math.floor((r.px + PW - 1) / 8);
  const top   = Math.floor(r.py / 8);
  const bot   = Math.floor((r.py + PH - 1) / 8);
  for (let ty = top; ty <= bot; ty++) {
    if (r.pvx > 0 && shopTileIsSolid(shopTiles, right, ty)) { r.px = right * 8 - PW; r.pvx = 0; break; }
    if (r.pvx < 0 && shopTileIsSolid(shopTiles, left,  ty)) { r.px = (left + 1) * 8; r.pvx = 0; break; }
  }
}

function shopMoveY(r, shopTiles) {
  const PW = 6, PH = 7;
  r.py += r.pvy;
  const left  = Math.floor(r.px / 8);
  const right = Math.floor((r.px + PW - 1) / 8);
  if (r.pvy >= 0) {
    const bot = Math.floor((r.py + PH) / 8);
    for (let tx = left; tx <= right; tx++) {
      if (shopTileIsSolid(shopTiles, tx, bot)) { r.py = bot * 8 - PH; r.pvy = 0; r.ponGround = true; break; }
    }
  }
  if (r.pvy < 0) {
    const top = Math.floor(r.py / 8);
    for (let tx = left; tx <= right; tx++) {
      if (shopTileIsSolid(shopTiles, tx, top)) { r.py = (top + 1) * 8; r.pvy = 0; break; }
    }
  }
}

export function updateShopRoom(state) {
  const inp = state.input;
  const r = state.shopRoom;
  const FLOOR_Y = 172, CEIL_Y = 10, WALL_L = 10, WALL_R = 310;
  const BALCONY_Y = 92, BALC_START = 69, BALC_END = 251;
  const PW = 6, PH = 7;
  const DOOR_X1 = 155, DOOR_X2 = 165;

  if (r.shopEditorActive) {
    const RX = 160, RY = 90;
    const mx = inp.mouse.x, my = inp.mouse.y;

    // Palette click (top of screen)
    const palItems = [0, C.TILE.HARDWOOD];
    const PSLOT = 28;
    const palX = Math.floor((C.W - palItems.length * PSLOT) / 2);
    if (inp.mouse.clicked && my >= 2 && my < 2 + PSLOT + 4) {
      for (let i = 0; i < palItems.length; i++) {
        const sx = palX + i * PSLOT;
        if (mx >= sx && mx < sx + PSLOT) { r.shopEditorTile = palItems[i]; return; }
      }
    }

    // Room tile paint
    const roomX = mx - RX;
    const roomY = my - RY;
    const stx = Math.floor(roomX / 8);
    const sty = Math.floor(roomY / 8);
    if (stx >= 0 && stx < 40 && sty >= 0 && sty < 22) {
      if (inp.mouse.held)           r.tiles[sty][stx] = r.shopEditorTile;
      else if (inp.mouse.rightHeld) r.tiles[sty][stx] = C.TILE.EMPTY;
    }
    return;
  }

  const nearWitch = r.py > BALCONY_Y && r.px + 3 > 10 && r.px + 3 < 85;
  if (!nearWitch) r.witchTalking = false;
  if (nearWitch && inp.pressed.NET && !r.shopEditorActive) {
    if (!r.witchTalking) {
      r.witchTalking = true;
      r.witchDialogLine = 0;
    } else {
      r.witchDialogLine++;
      if (r.witchDialogLine >= WITCH_LINES.length) r.witchTalking = false;
    }
    inp.pressed.NET = false;
  }

  const nearDoor = r.py > BALCONY_Y && r.px + PW / 2 > DOOR_X1 - 4 && r.px + PW / 2 < DOOR_X2 + 4 && r.ponGround;
  if (nearDoor && inp.pressed.NET) { exitShop(state); return; }

  // Mirror — on upper floor at MIRROR_X
  r.nearMirror = r.ponGround && (r.py + PH <= BALCONY_Y + 2) && Math.abs(r.px + PW / 2 - MIRROR_X) < 26;
  if (r.mirrorOpen) {
    if (inp.pressed.LEFT)  r.mirrorSel = (r.mirrorSel + PLAYER_COLORS.length - 1) % PLAYER_COLORS.length;
    if (inp.pressed.RIGHT) r.mirrorSel = (r.mirrorSel + 1) % PLAYER_COLORS.length;
    if (inp.pressed.NET) {
      state.upgrades.color = r.mirrorSel;
      saveUpgrades(state.upgrades);
      r.mirrorOpen = false;
    }
  } else if (r.nearMirror && inp.pressed.NET) {
    r.mirrorSel = state.upgrades.color;
    r.mirrorOpen = true;
  }

  // Stand proximity + purchase
  r.nearStand = -1;
  if (r.ponGround && !r.shopEditorActive) {
    const onUpperFloor = r.py + PH <= BALCONY_Y + 2;
    for (let i = 0; i < SHOP_ITEMS.length; i++) {
      const item = SHOP_ITEMS[i];
      if ((item.floor === 'upper') === onUpperFloor && Math.abs(r.px + PW / 2 - item.standX) < 22) {
        r.nearStand = i; break;
      }
    }
  }
  if (r.purchaseFeedback > 0) r.purchaseFeedback--;
  if (r.nearStand >= 0 && !nearDoor && inp.pressed.NET) {
    const item = SHOP_ITEMS[r.nearStand];
    const lvl = state.upgrades[item.id];
    if (lvl < item.maxLevel) {
      const cost = item.costs[lvl];
      if (state.score >= cost) {
        state.score -= cost;
        state.upgrades[item.id]++;
        saveUpgrades(state.upgrades);
        r.purchaseFeedback = 90;
        SFX.bigCoin();
      }
    }
  }

  if (!r.mirrorOpen) {
    let moveX = 0;
    if (inp.held.LEFT)  moveX = -C.WALK_SPEED;
    if (inp.held.RIGHT) moveX =  C.WALK_SPEED;
    if (inp.held.SPRINT && moveX !== 0) moveX *= C.SPRINT_SPEED / C.WALK_SPEED;
    if (moveX !== 0) r.pfacing = moveX > 0 ? 1 : -1;
    r.pvx = moveX;
    if (inp.pressed.JUMP && r.ponGround) {
      r.pvy = C.JUMP_FORCE;
      r.ponGround = false;
      r.jumpHoldFrames = C.JUMP_HOLD_FRAMES;
    }
    if (r.jumpHoldFrames > 0 && inp.held.JUMP) {
      r.pvy -= C.JUMP_HOLD;
      r.jumpHoldFrames--;
    } else {
      r.jumpHoldFrames = 0;
    }
  } else {
    r.pvx = 0;
    r.jumpHoldFrames = 0;
  }
  shopMoveX(r, r.tiles);
  if (r.px < WALL_L)       r.px = WALL_L;
  if (r.px + PW > WALL_R)  r.px = WALL_R - PW;

  if (!r.ponGround) r.pvy = Math.min(r.pvy + C.GRAVITY, C.MAX_FALL);

  if (r.dropFrames > 0) r.dropFrames--;
  if (inp.held.DOWN && r.ponGround) r.dropFrames = 12;

  const prevPyBot = r.py + PH;
  r.ponGround = false;
  shopMoveY(r, r.tiles);
  if (r.py + PH >= FLOOR_Y) { r.py = FLOOR_Y - PH; r.pvy = 0; r.ponGround = true; }
  const pcx = r.px + PW / 2;
  if (!r.dropFrames) {
    const PLATS = [
      {x1: WALL_L, x2: WALL_R, y: BALCONY_Y},
      {x1: 12, x2:  65, y: 130},
    ];
    for (const pl of PLATS) {
      if (pcx >= pl.x1 && pcx <= pl.x2 && r.pvy >= 0 && prevPyBot <= pl.y && r.py + PH >= pl.y) {
        r.py = pl.y - PH; r.pvy = 0; r.ponGround = true; break;
      }
    }
  }
  if (r.py < CEIL_Y) { r.py = CEIL_Y; if (r.pvy < 0) r.pvy = 0; }
}

export function renderShopRoom(ctx, state) {
  const r = state.shopRoom;
  const RW = 320, RH = 180;
  const FLOOR_Y = 172, CEIL_Y = 10, WALL_L = 10, WALL_R = 310;
  const DOOR_X1 = 155, DOOR_X2 = 165, DOOR_TOP = 158;
  const BALCONY_Y = 92, BALC_START = 69, BALC_END = 251;
  const PW = 6, PH = 7;
  const f = state.frameCount;

  const cfl = 0.7 + 0.3 * Math.sin(f * 0.09 + 1.2);

  ctx.fillStyle = '#000000';
  ctx.fillRect(0, 0, C.W, C.H);
  const RX = Math.floor((C.W - RW) / 2);
  const RY = Math.floor((C.H - RH) / 2);
  ctx.save();
  ctx.translate(RX, RY);

  // Wall columns
  ctx.fillStyle = '#7a4a1e'; ctx.fillRect(0, 0, WALL_L, RH);
  ctx.fillStyle = '#9a6a38'; ctx.fillRect(0, CEIL_Y, 1, RH - CEIL_Y);
  ctx.fillStyle = '#5a3212'; ctx.fillRect(WALL_L - 1, CEIL_Y, 1, RH - CEIL_Y);
  ctx.fillStyle = '#7a4a1e'; ctx.fillRect(WALL_R, 0, RW - WALL_R, RH);
  ctx.fillStyle = '#9a6a38'; ctx.fillRect(WALL_R, CEIL_Y, 1, RH - CEIL_Y);
  ctx.fillStyle = '#5a3212'; ctx.fillRect(RW - 1, 0, 1, RH);

  // Ceiling
  ctx.fillStyle = '#2a1c10'; ctx.fillRect(0, 0, RW, CEIL_Y);
  ctx.fillStyle = '#1a0e08'; ctx.fillRect(0, CEIL_Y - 1, RW, 1);

  // Upper floor back wall — warm wood paneling
  for (let y = CEIL_Y; y < BALCONY_Y; y += 12) {
    ctx.fillStyle = '#c89040'; ctx.fillRect(WALL_L, y, WALL_R - WALL_L, 11);
    ctx.fillStyle = '#e8b860'; ctx.fillRect(WALL_L, y, WALL_R - WALL_L, 1);
    ctx.fillStyle = '#a87030'; ctx.fillRect(WALL_L, y + 9, WALL_R - WALL_L, 1);
    ctx.fillStyle = '#784820'; ctx.fillRect(WALL_L, y + 10, WALL_R - WALL_L, 1);
    ctx.fillStyle = '#b07830';
    const gox = (Math.floor((y - CEIL_Y) / 12) % 2) * 16;
    for (let gx = WALL_L + gox + 8; gx < WALL_R; gx += 32) ctx.fillRect(gx, y + 1, 1, 8);
  }

  // Stone chimney — upper floor portion (behind windows/items)
  {
    const chx = 267, chw = 26; // centered at x=280
    for (let cy = CEIL_Y; cy < BALCONY_Y; cy += 8) {
      const row = Math.floor((cy - CEIL_Y) / 8);
      ctx.fillStyle = row % 2 === 0 ? '#4e4040' : '#413535';
      ctx.fillRect(chx, cy, chw, 8);
      ctx.fillStyle = '#262020'; ctx.fillRect(chx, cy + 7, chw, 1);
      const joff = (row % 2) * 9;
      for (let jx = chx + joff + 3; jx < chx + chw - 1; jx += 14) {
        ctx.fillStyle = '#262020'; ctx.fillRect(jx, cy, 1, 7);
      }
    }
    ctx.fillStyle = '#686060'; ctx.fillRect(chx, CEIL_Y, 1, BALCONY_Y - CEIL_Y);
    ctx.fillStyle = '#201a1a'; ctx.fillRect(chx + chw - 1, CEIL_Y, 1, BALCONY_Y - CEIL_Y);
  }

  // Windows — square, daytime, one between the undecided stands, one between jump/speed
  for (const x0 of [87, 202]) {
    const y0 = 26, ww = 30, wh = 30;
    // Wood frame
    ctx.fillStyle = '#5a3212'; ctx.fillRect(x0, y0, ww, wh);
    ctx.fillStyle = '#7a4a30'; ctx.fillRect(x0, y0, ww, 2); ctx.fillRect(x0, y0, 2, wh);
    ctx.fillStyle = '#3a1e08'; ctx.fillRect(x0+ww-2, y0, 2, wh); ctx.fillRect(x0, y0+wh-2, ww, 2);
    // Sky — upper half lighter, lower half slightly deeper
    ctx.fillStyle = '#7aaddd'; ctx.fillRect(x0+3, y0+3, ww-6, (wh-6)/2);
    ctx.fillStyle = '#5a8ec8'; ctx.fillRect(x0+3, y0+3+(wh-6)/2, ww-6, (wh-6)/2);
    // Clouds
    ctx.fillStyle = '#ddeeff';
    ctx.fillRect(x0+4,  y0+5, 6, 2); ctx.fillRect(x0+5,  y0+4, 4, 1);
    ctx.fillRect(x0+15, y0+8, 5, 2); ctx.fillRect(x0+16, y0+7, 3, 1);
    ctx.fillRect(x0+5,  y0+18, 4, 2); ctx.fillRect(x0+6, y0+17, 2, 1);
    // Crossbars
    ctx.fillStyle = '#5a3212';
    ctx.fillRect(x0+ww/2-1, y0, 2, wh);
    ctx.fillRect(x0, y0+wh/2-1, ww, 2);
    ctx.fillStyle = '#7a4a30';
    ctx.fillRect(x0+ww/2-1, y0, 1, wh);
    ctx.fillRect(x0, y0+wh/2-1, ww, 1);
  }

  // Hanging herbs from ceiling
  [70, 105, 145, 175, 215, 252].forEach((hx, i) => {
    const hlen = 8 + (i % 3) * 4;
    ctx.fillStyle = '#2a4010'; ctx.fillRect(hx, CEIL_Y, 1, hlen);
    ctx.fillStyle = '#4a7018'; ctx.fillRect(hx - 1, CEIL_Y + hlen - 2, 3, 2);
    ctx.fillStyle = '#3a5a12'; ctx.fillRect(hx - 2, CEIL_Y + hlen, 5, 3);
    ctx.fillStyle = '#22380a'; ctx.fillRect(hx - 2, CEIL_Y + hlen + 2, 5, 1);
  });


  // Left bookshelf (upper floor) — 3 tiers, shorter
  {
    const bx = WALL_L, bw = 50, bTop = 44, bBot = BALCONY_Y;
    const ix = bx + 2, iw = bw - 4;

    // Back panel
    ctx.fillStyle = '#100804';
    ctx.fillRect(ix, bTop + 2, iw, bBot - bTop - 4);

    // Frame sides
    ctx.fillStyle = '#5a3212';
    ctx.fillRect(bx, bTop, 2, bBot - bTop);
    ctx.fillRect(bx + bw - 2, bTop, 2, bBot - bTop);

    // Top board
    ctx.fillStyle = '#7a4a20'; ctx.fillRect(bx, bTop, bw, 3);
    ctx.fillStyle = '#9a6a38'; ctx.fillRect(bx, bTop, bw, 1);
    ctx.fillStyle = '#4a2810'; ctx.fillRect(bx, bTop + 2, bw, 1);

    // Bottom board
    ctx.fillStyle = '#7a4a20'; ctx.fillRect(bx, bBot - 3, bw, 3);
    ctx.fillStyle = '#9a6a38'; ctx.fillRect(bx, bBot - 3, bw, 1);

    // Shelf planks — 3 rows of h=12, planks at y=59 and y=74
    for (const sy of [59, 74]) {
      ctx.fillStyle = '#8a5228'; ctx.fillRect(ix, sy, iw, 3);
      ctx.fillStyle = '#aa7040'; ctx.fillRect(ix, sy, iw, 1);
      ctx.fillStyle = '#5a3212'; ctx.fillRect(ix, sy + 2, iw, 1);
    }

    const bk = (x, y, w, h, col, hi) => {
      ctx.fillStyle = '#060302'; ctx.fillRect(x, y, w, h);
      ctx.fillStyle = col; ctx.fillRect(x + 1, y, w - 1, h);
      ctx.fillStyle = '#ddd4c0'; ctx.fillRect(x + 1, y, w - 2, 1);
      ctx.fillStyle = hi; ctx.fillRect(x + 1, y + 1, w - 2, 1);
      ctx.fillStyle = 'rgba(255,255,255,0.15)';
      ctx.fillRect(x + 1, y + Math.floor(h * 0.4), w - 2, 1);
      ctx.fillRect(x + 1, y + Math.floor(h * 0.7), w - 2, 1);
    };

    // Row 1 (y=47, h=12)
    bk(ix+ 0, 47, 5, 12, '#aa2222', '#cc4444');
    bk(ix+ 5, 47, 4, 12, '#2244aa', '#4466cc');
    bk(ix+ 9, 47, 6, 12, '#228844', '#44aa66');
    bk(ix+15, 47, 4, 12, '#996600', '#ccaa22');
    bk(ix+19, 47, 5, 12, '#6622aa', '#9944cc');
    bk(ix+24, 47, 4, 12, '#aa4422', '#cc6644');
    bk(ix+28, 47, 6, 12, '#224466', '#446688');
    bk(ix+34, 47, 4, 12, '#446622', '#668844');
    bk(ix+38, 47, 5, 12, '#aa2244', '#cc4466');
    bk(ix+43, 47, 3, 12, '#884400', '#cc8800');

    // Row 2 (y=62, h=12)
    bk(ix+ 0, 62, 4, 12, '#663322', '#884444');
    bk(ix+ 4, 62, 6, 12, '#224466', '#4466aa');
    bk(ix+10, 62, 4, 12, '#446622', '#668844');
    bk(ix+14, 62, 5, 12, '#882200', '#bb3300');
    bk(ix+19, 62, 4, 12, '#004466', '#006699');
    bk(ix+23, 62, 5, 12, '#aa2288', '#cc44aa');
    bk(ix+28, 62, 4, 12, '#224400', '#446600');
    bk(ix+32, 62, 6, 12, '#662200', '#994422');
    bk(ix+38, 62, 4, 12, '#002266', '#224488');
    bk(ix+42, 62, 4, 12, '#226622', '#448844');

    // Row 3 (y=77, h=12)
    bk(ix+ 0, 77, 5, 12, '#aa6600', '#cc8822');
    bk(ix+ 5, 77, 4, 12, '#0a2266', '#2244aa');
    bk(ix+ 9, 77, 6, 12, '#660a22', '#aa2244');
    bk(ix+15, 77, 4, 12, '#226644', '#44aa77');
    bk(ix+19, 77, 5, 12, '#882244', '#aa4466');
    bk(ix+24, 77, 3, 12, '#664422', '#998833');
    bk(ix+27, 77, 6, 12, '#0a4466', '#2266aa');
    bk(ix+33, 77, 5, 12, '#662266', '#aa44aa');
    bk(ix+38, 77, 4, 12, '#446600', '#668822');
    bk(ix+42, 77, 4, 12, '#aa2200', '#cc4422');
  }

  // Owl statue on top of bookcase
  {
    const sx = 10 + 25, sy = 44;
    // Base plinth
    ctx.fillStyle = '#7a5228'; ctx.fillRect(sx - 4, sy - 2, 9, 2);
    ctx.fillStyle = '#9a7248'; ctx.fillRect(sx - 4, sy - 2, 9, 1);
    // Body
    ctx.fillStyle = '#8a6838'; ctx.fillRect(sx - 2, sy - 8, 5, 6);
    ctx.fillStyle = '#6a4820'; ctx.fillRect(sx - 2, sy - 8, 1, 6);
    ctx.fillStyle = '#aa8850'; ctx.fillRect(sx - 1, sy - 7, 4, 1);
    ctx.fillStyle = '#c0a870'; ctx.fillRect(sx,     sy - 5, 2, 1);
    // Head
    ctx.fillStyle = '#9a7848'; ctx.fillRect(sx - 2, sy - 12, 5, 4);
    // Ear tufts
    ctx.fillStyle = '#6a4820'; ctx.fillRect(sx - 2, sy - 13, 1, 2);
    ctx.fillStyle = '#6a4820'; ctx.fillRect(sx + 2, sy - 13, 1, 2);
    // Eyes
    ctx.fillStyle = '#ffe820'; ctx.fillRect(sx - 1, sy - 11, 2, 2);
    ctx.fillStyle = '#ffe820'; ctx.fillRect(sx + 1, sy - 11, 2, 2);
    ctx.fillStyle = '#000';    ctx.fillRect(sx,     sy - 11, 1, 1);
    ctx.fillStyle = '#000';    ctx.fillRect(sx + 2, sy - 11, 1, 1);
    // Beak
    ctx.fillStyle = '#cc9020'; ctx.fillRect(sx,     sy - 9,  1, 1);
  }

  // Lower floor back wall — dark stone brick
  for (let by = BALCONY_Y + 8; by < FLOOR_Y; by += 8) {
    ctx.fillStyle = (Math.floor(by / 8) % 2 === 0) ? '#221c16' : '#1c1610';
    ctx.fillRect(WALL_L, by, WALL_R - WALL_L, 8);
    ctx.fillStyle = '#141010';
    ctx.fillRect(WALL_L, by + 7, WALL_R - WALL_L, 1);
    const boff = (Math.floor(by / 8) % 2) * 14;
    for (let bx = WALL_L + boff; bx < WALL_R; bx += 28) ctx.fillRect(bx, by, 1, 7);
  }

  // Stone chimney — lower floor column + hearth base (centered at x=280, section S5 midpoint)
  {
    const ccxH = 280, chw = 26, chx = ccxH - 13; // chx=267
    // Column bricks above the hearth
    for (let cy = BALCONY_Y + 8; cy < FLOOR_Y - 26; cy += 8) {
      const row = Math.floor((cy - BALCONY_Y) / 8);
      ctx.fillStyle = row % 2 === 0 ? '#4e4040' : '#413535';
      ctx.fillRect(chx, cy, chw, 8);
      ctx.fillStyle = '#262020'; ctx.fillRect(chx, cy + 7, chw, 1);
      const joff = (row % 2) * 9;
      for (let jx = chx + joff + 3; jx < chx + chw - 1; jx += 14) {
        ctx.fillStyle = '#262020'; ctx.fillRect(jx, cy, 1, 7);
      }
    }
    ctx.fillStyle = '#686060'; ctx.fillRect(chx, BALCONY_Y + 8, 1, FLOOR_Y - BALCONY_Y - 34);
    ctx.fillStyle = '#201a1a'; ctx.fillRect(chx + chw - 1, BALCONY_Y + 8, 1, FLOOR_Y - BALCONY_Y - 34);
    // Hearth surround — symmetric wide base (256-304 = 48px, centered at 280)
    const hx = ccxH - 24, hw = 48;
    ctx.fillStyle = '#3c3232'; ctx.fillRect(hx, FLOOR_Y - 26, hw, 26);
    ctx.fillStyle = '#524646'; ctx.fillRect(hx, FLOOR_Y - 26, hw, 1); // top highlight
    ctx.fillStyle = '#524646'; ctx.fillRect(hx, FLOOR_Y - 26, 3, 26); // left edge
    ctx.fillStyle = '#1c1818'; ctx.fillRect(hx + hw - 3, FLOOR_Y - 26, 3, 26); // right shadow
    // Firebox cavity — symmetric (ccxH±17 = 263-297 = 34px wide, 22px tall)
    ctx.fillStyle = '#060408';
    ctx.fillRect(ccxH - 17, FLOOR_Y - 22, 34, 22);
    // Lintel
    ctx.fillStyle = '#585050'; ctx.fillRect(ccxH - 17, FLOOR_Y - 23, 34, 1);
    // Jambs — equal 3px each side inside cavity
    ctx.fillStyle = '#484040';
    ctx.fillRect(ccxH - 17, FLOOR_Y - 22, 3, 22); // left jamb
    ctx.fillRect(ccxH + 14, FLOOR_Y - 22, 3, 22); // right jamb
  }

  // Wall torches above lower-floor item stands (hat=102, net=217)
  [102, 217].forEach((tx, i) => {
    const ty = 128;
    const fl1 = Math.round(Math.sin(f * 0.14 + i * 2.3) * 1);
    const fl2 = Math.round(Math.sin(f * 0.19 + i * 2.3 + 1.4) * 1);
    ctx.fillStyle = '#4a2808'; ctx.fillRect(tx - 1, ty - 6, 3, 6);
    ctx.fillStyle = '#6a4018'; ctx.fillRect(tx - 1, ty - 6, 1, 6);
    ctx.fillStyle = '#3a2010'; ctx.fillRect(tx - 3, ty, 7, 2);
    ctx.fillStyle = '#5a3020'; ctx.fillRect(tx - 3, ty, 7, 1);
    ctx.fillStyle = '#6a1400'; ctx.fillRect(tx - 2, ty - 10, 5, 4);
    ctx.fillStyle = '#cc3300'; ctx.fillRect(tx - 1, ty - 13 + fl1, 3, 4);
    ctx.fillStyle = '#ff6600'; ctx.fillRect(tx - 1, ty - 15 + fl2, 3, 3);
    ctx.fillStyle = '#ffaa00'; ctx.fillRect(tx - 1, ty - 17 + fl1, 2, 2);
    ctx.fillStyle = '#ffee44'; ctx.fillRect(tx,     ty - 18 + fl2, 1, 1);
  });

  // Balcony beam — full width, wall to wall, one jump-through platform
  ctx.fillStyle = '#6a3a18'; ctx.fillRect(WALL_L, BALCONY_Y, WALL_R - WALL_L, 8);
  ctx.fillStyle = '#9a6a38'; ctx.fillRect(WALL_L, BALCONY_Y, WALL_R - WALL_L, 2);
  ctx.fillStyle = '#4a2810'; ctx.fillRect(WALL_L, BALCONY_Y + 7, WALL_R - WALL_L, 1);
  ctx.fillStyle = '#5a3010';
  for (let bx = WALL_L + 10; bx < WALL_R; bx += 22) ctx.fillRect(bx, BALCONY_Y + 2, 1, 4);

  // Balcony pillars
  const pillarXs = [72, 132, 186, 248];
  for (const plx of pillarXs) {
    ctx.fillStyle = '#5a3212'; ctx.fillRect(plx - 3, BALCONY_Y + 8, 6, FLOOR_Y - BALCONY_Y - 8);
    ctx.fillStyle = '#9a6a38'; ctx.fillRect(plx - 3, BALCONY_Y + 8, 1, FLOOR_Y - BALCONY_Y - 8);
    ctx.fillStyle = '#3a2010'; ctx.fillRect(plx + 2, BALCONY_Y + 8, 1, FLOOR_Y - BALCONY_Y - 8);
    ctx.fillStyle = '#c89040'; ctx.fillRect(plx - 5, BALCONY_Y + 8, 10, 3);
    ctx.fillStyle = '#e8b860'; ctx.fillRect(plx - 5, BALCONY_Y + 8, 10, 1);
  }

  // Rope railings — wall to wall across all pillar spans
  ctx.strokeStyle = '#6a3a10'; ctx.lineWidth = 1;
  const ropePts = [WALL_L, ...pillarXs, WALL_R];
  for (let pi = 0; pi < ropePts.length - 1; pi++) {
    const rx1 = ropePts[pi], rx2 = ropePts[pi + 1];
    ctx.beginPath();
    ctx.moveTo(rx1 + (pi === 0 ? 0 : 3), BALCONY_Y + 4);
    ctx.quadraticCurveTo((rx1 + rx2) / 2, BALCONY_Y + 9, rx2 - (pi === ropePts.length - 2 ? 0 : 3), BALCONY_Y + 4);
    ctx.stroke();
  }

  // Mid-height jump-through platforms (left and right gap areas)
  [[12, 65]].forEach(([px1, px2]) => {
    const py = 130;
    ctx.fillStyle = '#7a4a1e'; ctx.fillRect(px1, py, px2 - px1, 5);
    ctx.fillStyle = '#9a6a38'; ctx.fillRect(px1, py, px2 - px1, 1);
    ctx.fillStyle = '#5a3212'; ctx.fillRect(px1, py + 4, px2 - px1, 1);
    ctx.fillStyle = '#6a3a18';
    for (let bx = px1 + 10; bx < px2; bx += 12) ctx.fillRect(bx, py + 1, 1, 3);
    // Hanging chain support from balcony beam above
    ctx.fillStyle = '#4a2810';
    ctx.fillRect(px1 + 4, BALCONY_Y + 8, 1, py - BALCONY_Y - 8);
    ctx.fillRect(px2 - 5, BALCONY_Y + 8, 1, py - BALCONY_Y - 8);
  });

  // Floor (one 8px tile strip, matches wall columns)
  ctx.fillStyle = '#7a4a1e'; ctx.fillRect(WALL_L, FLOOR_Y, WALL_R - WALL_L, RH - FLOOR_Y);
  ctx.fillStyle = '#9a6a38'; ctx.fillRect(WALL_L, FLOOR_Y, WALL_R - WALL_L, 1);
  ctx.fillStyle = '#5a3212'; ctx.fillRect(WALL_L, RH - 1, WALL_R - WALL_L, 1);

  // Painting above exit door — witch and her dog
  {
    const px = 148, py = 113, pw = 22, ph = 18;
    // Frame (gold)
    ctx.fillStyle = '#b88010'; ctx.fillRect(px,      py,      pw,     ph    );
    ctx.fillStyle = '#e8c040'; ctx.fillRect(px,      py,      pw,     1     );
    ctx.fillStyle = '#e8c040'; ctx.fillRect(px,      py,      1,      ph    );
    ctx.fillStyle = '#6a4808'; ctx.fillRect(px+pw-1, py,      1,      ph    );
    ctx.fillStyle = '#6a4808'; ctx.fillRect(px,      py+ph-1, pw,     1     );
    ctx.fillStyle = '#d0a020'; ctx.fillRect(px+1,    py+ph-2, pw-2,   1     );
    // Canvas — night sky
    ctx.fillStyle = '#0c1420'; ctx.fillRect(px+2,    py+2,    pw-4,   ph-4  );
    // Moon
    ctx.fillStyle = '#d8d4a8'; ctx.fillRect(px+15,   py+3,    3,      3     );
    ctx.fillStyle = '#f0eccc'; ctx.fillRect(px+15,   py+3,    3,      1     );
    ctx.fillStyle = '#0c1420'; ctx.fillRect(px+17,   py+4,    1,      1     );
    // Ground
    ctx.fillStyle = '#182210'; ctx.fillRect(px+2,    py+ph-5, pw-4,   3     );
    ctx.fillStyle = '#203018'; ctx.fillRect(px+2,    py+ph-5, pw-4,   1     );
    // Witch silhouette — body
    ctx.fillStyle = '#28103a'; ctx.fillRect(px+5,    py+8,    4,      5     );
    // Witch hat
    ctx.fillStyle = '#3a1858'; ctx.fillRect(px+6,    py+4,    2,      4     );
    ctx.fillStyle = '#3a1858'; ctx.fillRect(px+5,    py+7,    4,      1     );
    ctx.fillStyle = '#5a2880'; ctx.fillRect(px+6,    py+4,    2,      1     );
    // Witch hair
    ctx.fillStyle = '#181008'; ctx.fillRect(px+4,    py+8,    1,      3     );
    ctx.fillStyle = '#181008'; ctx.fillRect(px+9,    py+8,    1,      3     );
    // Dog silhouette
    ctx.fillStyle = '#302010'; ctx.fillRect(px+11,   py+10,   4,      2     );
    ctx.fillStyle = '#302010'; ctx.fillRect(px+11,   py+9,    2,      1     );
    ctx.fillStyle = '#302010'; ctx.fillRect(px+10,   py+11,   1,      1     );
    ctx.fillStyle = '#302010'; ctx.fillRect(px+14,   py+11,   1,      1     );
    // Tail
    ctx.fillStyle = '#302010'; ctx.fillRect(px+15,   py+9,    1,      2     );
  }

  // Mirror — ornate, slightly angled back, with rear support brace
  {
    const mx = MIRROR_X;
    const mbot = BALCONY_Y;
    const mh = 50;  // mirror height
    const fw = 8;   // half-width (total 16px)

    // Back support brace (world space, drawn first so mirror overlaps it)
    ctx.fillStyle = '#7a4818';
    for (let i = 0; i < 13; i++) ctx.fillRect(mx + 6 + i, mbot - 13 + i, 2, 1);
    ctx.fillStyle = '#b87030';
    for (let i = 0; i < 13; i++) ctx.fillRect(mx + 6 + i, mbot - 13 + i, 1, 1);
    ctx.fillStyle = '#6a3c10'; ctx.fillRect(mx + 17, mbot - 2, 7, 2);
    ctx.fillStyle = '#9a5c28'; ctx.fillRect(mx + 17, mbot - 2, 7, 1);

    // Rotated mirror (pivot at bottom center)
    ctx.save();
    ctx.translate(mx, mbot);
    ctx.rotate(0.1); // slight clockwise lean, top tilts toward wall

    // Frame (dark gold)
    ctx.fillStyle = '#8a5800';
    ctx.fillRect(-fw, -mh, fw * 2, mh);
    ctx.fillStyle = '#d4940a';
    ctx.fillRect(-fw, -mh, fw * 2, 1);
    ctx.fillRect(-fw, -mh, 1, mh);
    ctx.fillStyle = '#f0b820';
    ctx.fillRect(-fw + 1, -mh + 1, 1, mh - 2);
    ctx.fillStyle = '#5a3800';
    ctx.fillRect(fw - 1, -mh, 1, mh);
    ctx.fillRect(-fw, -1, fw * 2, 1);

    // Corner ornaments
    ctx.fillStyle = '#f0b820';
    ctx.fillRect(-fw, -mh, 4, 4);
    ctx.fillRect(fw - 4, -mh, 4, 4);
    ctx.fillRect(-fw, -4, 4, 4);
    ctx.fillRect(fw - 4, -4, 4, 4);

    // Glass
    ctx.fillStyle = '#c0ccd8';
    ctx.fillRect(-fw + 2, -mh + 2, fw * 2 - 4, mh - 4);
    ctx.fillStyle = '#dce8f0';
    ctx.fillRect(-fw + 2, -mh + 2, fw * 2 - 4, 3);  // top sheen
    ctx.fillRect(-fw + 2, -mh + 5, 2, mh - 9);      // left sheen
    ctx.fillStyle = '#8898a8';
    ctx.fillRect(fw - 4, -mh + 2, 2, mh - 4);       // right shadow
    ctx.fillRect(-fw + 2, -3, fw * 2 - 4, 2);        // bottom shadow

    // Player silhouette
    const rCol = PLAYER_COLORS[state.upgrades.color ?? 0];
    const smy = -Math.floor(mh / 2);
    ctx.fillStyle = rCol.body;
    ctx.fillRect(-2, smy - 3, 4, 5);
    ctx.fillRect(-1, smy - 6, 2, 3);
    ctx.fillStyle = rCol.feet;
    ctx.fillRect(-2, smy + 2, 1, 2);
    ctx.fillRect( 1, smy + 2, 1, 2);

    ctx.restore();
  }

  // Exit door
  ctx.fillStyle = '#5a3212';
  ctx.fillRect(DOOR_X1 - 2, DOOR_TOP - 2, DOOR_X2 - DOOR_X1 + 4, FLOOR_Y - DOOR_TOP + 2);
  ctx.fillStyle = '#9a6a38';
  ctx.fillRect(DOOR_X1 - 2, DOOR_TOP - 2, 1, FLOOR_Y - DOOR_TOP + 2);
  ctx.fillRect(DOOR_X1 - 2, DOOR_TOP - 2, DOOR_X2 - DOOR_X1 + 4, 1);
  ctx.fillStyle = '#3a1c00';
  ctx.fillRect(DOOR_X1, DOOR_TOP, DOOR_X2 - DOOR_X1, FLOOR_Y - DOOR_TOP);
  ctx.fillStyle = '#e0b840'; ctx.fillRect(DOOR_X2 - 2, DOOR_TOP + 7, 1, 1);
  ctx.fillStyle = '#5a3212'; ctx.fillRect(DOOR_X1, FLOOR_Y - 2, DOOR_X2 - DOOR_X1, 2);

  // Baba Yaga — bright colours with black outline
  {
    const wx = 30, wy = FLOOR_Y - 34;
    const blink = (f % 200) < 6;
    // Ripple hunch: head leads, body follows with phase delay and smaller amplitude
    const t = f * 0.025;
    const headH = Math.max(0, Math.round(Math.sin(t) * 2));
    const bodyH = Math.max(0, Math.round(Math.sin(t - 0.8) * 1));

    const drawWitch = (ox, oy, outline, hh, bh) => {
      const c = col => outline ? '#000000' : col;
      const uh = oy + hh; // head/hat y base — leads the ripple
      const ub = oy + bh; // body/robe y base — follows with delay, stays near floor

      // Staff — upright magic staff held in front (right) hand
      ctx.fillStyle = c('#7a4a18');
      ctx.fillRect(ox+22, oy+16, 2, 17);   // lower shaft
      ctx.fillStyle = c('#a06828');
      ctx.fillRect(ox+22, oy+10, 2,  6);   // upper shaft
      ctx.fillStyle = c('#c09040');
      ctx.fillRect(ox+22, oy+10, 1,  6);   // shaft highlight
      // Crossguard
      ctx.fillStyle = c('#a06828');
      ctx.fillRect(ox+20, oy+16, 6,  1);
      ctx.fillStyle = c('#c09040');
      ctx.fillRect(ox+20, oy+16, 6,  1);
      // Orb
      ctx.fillStyle = c('#5a1080');
      ctx.fillRect(ox+21, oy+ 6, 4,  4);
      ctx.fillStyle = c('#9030c0');
      ctx.fillRect(ox+21, oy+ 6, 4,  2);
      ctx.fillStyle = c('#cc60ff');
      ctx.fillRect(ox+22, oy+ 6, 2,  1);   // orb highlight

      // Robe body (follows body ripple)
      ctx.fillStyle = c('#4c1898');
      ctx.fillRect(ox+3,  ub+25, 16, 2);
      ctx.fillRect(ox+2,  ub+27, 17, 4);
      ctx.fillRect(ox+1,  ub+31, 19, 3);
      ctx.fillStyle = c('#6422c0');
      ctx.fillRect(ox+6,  ub+26, 10, 7);
      ctx.fillStyle = c('#7a2ee0');
      ctx.fillRect(ox+8,  ub+27,  6, 6);

      // Belt (follows body ripple)
      ctx.fillStyle = c('#cc55aa');
      ctx.fillRect(ox+4, ub+29, 13, 2);
      ctx.fillStyle = c('#ee77cc');
      ctx.fillRect(ox+4, ub+29, 13, 1);

      // Left sleeve (follows body ripple)
      ctx.fillStyle = c('#4c1898');
      ctx.fillRect(ox+1, ub+26, 3, 7);

      // Left hand (follows body ripple)
      ctx.fillStyle = c('#80dd30');
      ctx.fillRect(ox+3, ub+26, 4, 4);
      ctx.fillStyle = c('#66bb20');
      ctx.fillRect(ox+3, ub+29, 1, 1);
      ctx.fillRect(ox+6, ub+29, 1, 1);

      // Right arm + hand (follows body ripple)
      ctx.fillStyle = c('#4c1898');
      ctx.fillRect(ox+18, ub+26, 3, 4);
      ctx.fillStyle = c('#80dd30');
      ctx.fillRect(ox+18, ub+28, 5, 4);
      ctx.fillStyle = c('#66bb20');
      ctx.fillRect(ox+19, ub+31, 1, 1);
      ctx.fillRect(ox+21, ub+30, 1, 1);

      // Boots (fixed — stay planted on floor)
      ctx.fillStyle = c('#2a1470');
      ctx.fillRect(ox+3,  oy+33, 7, 1);
      ctx.fillRect(ox+12, oy+33, 6, 1);
      ctx.fillStyle = c('#381e90');
      ctx.fillRect(ox+4,  oy+33, 4, 1);
      ctx.fillRect(ox+13, oy+33, 3, 1);

      // Silver/grey hair (leads ripple with head)
      ctx.fillStyle = c('#f0f0f0');
      ctx.fillRect(ox+1, uh+13, 4, 11);
      ctx.fillRect(ox+2, uh+24, 3,  3);
      ctx.fillStyle = c('#c8c8c8');
      ctx.fillRect(ox+3, uh+14, 2,  9);
      ctx.fillRect(ox+3, uh+24, 1,  2);

      // Face (leads ripple with head)
      ctx.fillStyle = c('#80dd30');
      ctx.fillRect(ox+4,  uh+13, 14, 11);
      ctx.fillStyle = c('#99ff50');
      ctx.fillRect(ox+5,  uh+13,  8,  3);
      ctx.fillStyle = c('#66bb20');
      ctx.fillRect(ox+5,  uh+22,  9,  2);

      // Nose (leads ripple with head)
      ctx.fillStyle = c('#66bb20');
      ctx.fillRect(ox+16, uh+17, 4, 5);
      ctx.fillRect(ox+14, uh+21, 5, 2);
      ctx.fillRect(ox+13, uh+22, 3, 1);
      ctx.fillStyle = c('#4a9910');
      ctx.fillRect(ox+17, uh+23, 2, 1);
      ctx.fillStyle = c('#78dd30');
      ctx.fillRect(ox+16, uh+17, 1, 4);

      // Eyebrow (leads ripple with head)
      ctx.fillStyle = c('#4a9910');
      ctx.fillRect(ox+7, uh+15, 5, 1);

      // Eye (leads ripple with head)
      if (!blink) {
        ctx.fillStyle = c('#ddbb20');
        ctx.fillRect(ox+8, uh+17, 3, 2);
        ctx.fillStyle = c('#ffdd55');
        ctx.fillRect(ox+8, uh+17, 2, 1);
        ctx.fillStyle = outline ? '#000000' : '#101010';
        ctx.fillRect(ox+10, uh+18, 1, 1);
      } else {
        ctx.fillStyle = c('#4a9910');
        ctx.fillRect(ox+8, uh+18, 3, 1);
      }

      // Mouth (leads ripple with head)
      ctx.fillStyle = c('#4a9910');
      ctx.fillRect(ox+9, uh+21, 4, 1);
      ctx.fillRect(ox+12, uh+20, 1, 2);

      // Neck (leads ripple with head — compresses toward collar as head dips)
      ctx.fillStyle = c('#80dd30');
      ctx.fillRect(ox+7, uh+24, 5, 2);

      // Hat band (leads ripple with head)
      ctx.fillStyle = c('#bb8040');
      ctx.fillRect(ox+1, uh+9, 15, 2);
      ctx.fillStyle = c('#ddaa50');
      ctx.fillRect(ox+1, uh+9, 15, 1);

      // Hat cone (leads ripple with head)
      ctx.fillStyle = c('#7840d8');
      ctx.fillRect(ox+14, uh,    4, 1);
      ctx.fillRect(ox+12, uh+1,  5, 2);
      ctx.fillRect(ox+9,  uh+3,  8, 2);
      ctx.fillRect(ox+5,  uh+5, 12, 2);
      ctx.fillRect(ox+2,  uh+7, 14, 2);
      ctx.fillStyle = c('#8a52ee');
      ctx.fillRect(ox+13, uh+1,  2, 2);
      ctx.fillRect(ox+10, uh+3,  3, 4);
      ctx.fillStyle = c('#a070ff');
      ctx.fillRect(ox+14, uh+1,  1, 1);

      // Hat brim (leads ripple with head)
      ctx.fillStyle = c('#7840d8');
      ctx.fillRect(ox-2, uh+9, 22, 3);
      ctx.fillStyle = c('#8a52ee');
      ctx.fillRect(ox-1, uh+9, 20, 1);
      ctx.fillStyle = c('#4a22a8');
      ctx.fillRect(ox-1, uh+11, 20, 1);
    };

    // Black border passes
    for (const [dx, dy] of [[-1,0],[1,0],[0,-1],[0,1]]) drawWitch(wx+dx, wy+dy, true, headH, bodyH);
    // Normal render
    drawWitch(wx, wy, false, headH, bodyH);

    // Cauldron glow tint
    ctx.globalAlpha = 0.07;
    ctx.fillStyle = '#aa55ff';
    ctx.fillRect(wx-2, wy, 24, 34);
    ctx.globalAlpha = 1;
  }


  // Cauldron + fire (smoke first so pot renders on top)
  {
    const ccx = 280, ct = FLOOR_Y - 34;
    // Rising smoke up the chimney
    for (let s = 0; s < 7; s++) {
      const sy2 = ct - 6 - s * 10 - Math.round((f * 0.35 + s * 5) % 20);
      const sx2 = ccx + Math.round(Math.sin(f * 0.05 + s * 0.9) * 2);
      const sz = Math.max(2, 5 - s);
      ctx.globalAlpha = Math.max(0, 0.32 - s * 0.04);
      ctx.fillStyle = '#7722aa';
      ctx.fillRect(sx2 - 1, sy2, sz, sz);
    }
    ctx.globalAlpha = 1;

    // Animated fire inside hearth
    const fl1 = Math.round(Math.sin(f * 0.14) * 1);
    const fl2 = Math.round(Math.sin(f * 0.21 + 1.2) * 1);
    ctx.fillStyle = '#7a1400'; ctx.fillRect(ccx - 8, FLOOR_Y - 5, 16, 5);
    ctx.fillStyle = '#aa2200'; ctx.fillRect(ccx - 7, FLOOR_Y - 9 + fl1, 14, 5);
    ctx.fillStyle = '#dd4400'; ctx.fillRect(ccx - 6, FLOOR_Y - 13 + fl2, 12, 5);
    ctx.fillStyle = '#ff6600'; ctx.fillRect(ccx - 4, FLOOR_Y - 16 + fl1, 8, 4);
    ctx.fillStyle = '#ffaa00'; ctx.fillRect(ccx - 3, FLOOR_Y - 18 + fl2, 6, 3);
    ctx.fillStyle = '#ffdd44'; ctx.fillRect(ccx - 2, FLOOR_Y - 19 + fl1, 4, 2);
    ctx.fillStyle = '#ffffaa'; ctx.fillRect(ccx - 1, FLOOR_Y - 20 + fl2, 2, 1);
    if ((f % 13) < 3) { ctx.fillStyle = '#ff6600'; ctx.fillRect(ccx - 6, FLOOR_Y - 16, 1, 1); }
    if ((f % 11) < 3) { ctx.fillStyle = '#ffaa00'; ctx.fillRect(ccx + 4, FLOOR_Y - 15, 1, 1); }
    if ((f % 17) < 3) { ctx.fillStyle = '#ff4400'; ctx.fillRect(ccx + 1, FLOOR_Y - 19, 1, 1); }

    // === Cauldron pot — circular body (24 rows × 26px wide ≈ 0.92 aspect ratio) ===
    const bodyRows = [
    //  dy,  ±hw
      [ 4,  8],  // shoulder
      [ 5, 10],
      [ 6, 11],
      [ 7, 12],
      [ 8, 13],  // equator — widest (26px)
      [ 9, 13],
      [10, 13],
      [11, 13],
      [12, 13],
      [13, 13],
      [14, 12],
      [15, 12],
      [16, 11],
      [17, 10],
      [18,  9],
      [19,  8],
      [20,  7],
      [21,  6],
      [22,  5],
      [23,  4],
      [24,  3],
      [25,  2],
      [26,  2],
      [27,  1],  // base stub
    ];
    // Short stumpy legs — 7px, drawn first so body covers their tops
    ctx.fillStyle = '#1c1c1c'; ctx.fillRect(ccx - 1,  ct + 25, 2, FLOOR_Y - ct - 25);
    ctx.fillStyle = '#141414';
    ctx.fillRect(ccx - 11, ct + 25, 3, FLOOR_Y - ct - 25);
    ctx.fillRect(ccx +  8, ct + 25, 3, FLOOR_Y - ct - 25);
    // Dark iron silhouette
    ctx.fillStyle = '#181818';
    for (const [dy, hw] of bodyRows) ctx.fillRect(ccx - hw, ct + dy, hw * 2, 1);
    // Mid-tone inner fill
    ctx.fillStyle = '#222222';
    for (const [dy, hw] of bodyRows.slice(0, 14)) ctx.fillRect(ccx - hw + 2, ct + dy, hw * 2 - 4, 1);
    // Left catch-light (upper-left hemisphere)
    ctx.fillStyle = '#343434';
    for (const [dy, hw] of bodyRows.slice(0, 10)) ctx.fillRect(ccx - hw, ct + dy, 2, 1);
    ctx.fillStyle = '#2c2c2c';
    for (const [dy, hw] of bodyRows.slice(0, 10)) ctx.fillRect(ccx - hw + 2, ct + dy, 2, 1);
    // Right shadow
    ctx.fillStyle = '#0e0e0e';
    for (const [dy, hw] of bodyRows.slice(0, 10)) ctx.fillRect(ccx + hw - 2, ct + dy, 2, 1);

    // Rim (drawn over body top)
    ctx.fillStyle = '#4c4c4c'; ctx.fillRect(ccx - 10, ct, 20, 4);
    ctx.fillStyle = '#707070'; ctx.fillRect(ccx - 10, ct,     20, 1);
    ctx.fillStyle = '#2e2e2e'; ctx.fillRect(ccx - 10, ct + 3, 20, 1);
    ctx.fillStyle = '#909090';
    ctx.fillRect(ccx - 7, ct + 1, 1, 1); ctx.fillRect(ccx + 6, ct + 1, 1, 1);
    ctx.fillRect(ccx - 2, ct + 1, 1, 1); ctx.fillRect(ccx + 1, ct + 1, 1, 1);

    // Handles at equator (dy=8, belly edge ±13)
    ctx.fillStyle = '#3c3c3c';
    ctx.fillRect(ccx - 18, ct + 7, 5, 5); ctx.fillRect(ccx + 13, ct + 7, 5, 5);
    ctx.fillStyle = '#585858';
    ctx.fillRect(ccx - 18, ct + 7, 5, 1); ctx.fillRect(ccx + 13, ct + 7, 5, 1);
    ctx.fillStyle = '#121212';
    ctx.fillRect(ccx - 18, ct + 10, 5, 2); ctx.fillRect(ccx + 13, ct + 10, 5, 2);
    ctx.fillStyle = '#505050';
    ctx.fillRect(ccx - 19, ct + 8, 1, 3); ctx.fillRect(ccx + 18, ct + 8, 1, 3);

    // Liquid — R=8 circle centered at dy=11 (upper-mid cauldron body)
    // lhw = round(8 * sqrt(1 - ((dy-11)/8)^2))
    const liqRows = [
      [ 4,  4],
      [ 5,  5],
      [ 6,  6],
      [ 7,  7],
      [ 8,  7],
      [ 9,  8],
      [10,  8],
      [11,  8],  // center
      [12,  8],
      [13,  8],
      [14,  7],
      [15,  7],
      [16,  6],
      [17,  5],
      [18,  4],
    ];
    ctx.fillStyle = '#3a1050';
    for (const [dy, lhw] of liqRows) ctx.fillRect(ccx - lhw, ct + dy, lhw * 2, 1);
    // Upper hemisphere brighter
    ctx.fillStyle = '#5a2080';
    for (const [dy, lhw] of liqRows.slice(0, 7)) ctx.fillRect(ccx - lhw, ct + dy, lhw * 2, 1);
    ctx.fillStyle = '#7040a0';
    for (const [dy, lhw] of liqRows.slice(0, 4)) ctx.fillRect(ccx - Math.ceil(lhw / 2), ct + dy, lhw, 1);
    // Swirl
    const swirl = Math.round(Math.sin(f * 0.04) * 3);
    ctx.fillStyle = '#6830a0';
    ctx.fillRect(ccx - 4 + swirl, ct + 9, 5, 1);
    ctx.fillRect(ccx + 2 - swirl, ct + 13, 4, 1);
    // Bubbles
    [[ccx - 4, ct + 8],[ccx + 3, ct + 7],[ccx - 1, ct + 10]].forEach(([bx, by], i) => {
      const boff = Math.round(Math.sin(f * 0.08 + i * 1.8) * 2);
      ctx.fillStyle = '#9a4ac0'; ctx.fillRect(bx + boff, by - 1, 2, 2);
    });
  }

  // Shop tiles (editor-placed hardwood blocks)
  ctx.imageSmoothingEnabled = false;
  for (let sty = 0; sty < 22; sty++) {
    for (let stx = 0; stx < 40; stx++) {
      if (r.tiles[sty] && r.tiles[sty][stx] === C.TILE.HARDWOOD) {
        ctx.drawImage(tileset, 144, 0, 8, 8, stx * 8, sty * 8, 8, 8);
      }
    }
  }




  // === DYNAMIC LIGHTING — warm amber, offscreen mask + destination-out ===
  ctx.globalAlpha = 0.06;
  ctx.fillStyle = '#ff9820';
  ctx.fillRect(WALL_L, CEIL_Y, WALL_R - WALL_L, FLOOR_Y - CEIL_Y);
  ctx.globalAlpha = 1;

  const _lc = document.createElement('canvas');
  _lc.width = RW; _lc.height = RH;
  const _lx = _lc.getContext('2d');
  _lx.fillStyle = '#100800';
  _lx.fillRect(0, 0, RW, RH);
  _lx.globalCompositeOperation = 'destination-out';

  // Upper floor — 6 herb lamps punch large bright holes
  _lx.save();
  _lx.beginPath(); _lx.rect(WALL_L, CEIL_Y, WALL_R - WALL_L, BALCONY_Y - CEIL_Y); _lx.clip();
  [70, 105, 145, 175, 215, 252].forEach((hx, i) => {
    const hlen = 8 + (i % 3) * 4;
    const lampY = CEIL_Y + hlen + 1;
    const flicker = 0.84 + Math.sin(f * 0.07 + i * 1.1) * 0.16;
    const R = 105;
    const g = _lx.createRadialGradient(hx, lampY, 0, hx, lampY, R);
    g.addColorStop(0,    `rgba(0,0,0,${flicker.toFixed(2)})`);
    g.addColorStop(0.45, `rgba(0,0,0,${(flicker * 0.7).toFixed(2)})`);
    g.addColorStop(1,    'rgba(0,0,0,0)');
    _lx.fillStyle = g; _lx.fillRect(hx - R, lampY - R, R * 2, R * 2);
  });
  _lx.restore();

  // Lower floor — flat ambient + torch spots + fireplace
  _lx.save();
  _lx.beginPath(); _lx.rect(WALL_L, BALCONY_Y - 2, WALL_R - WALL_L, FLOOR_Y - BALCONY_Y + 2); _lx.clip();
  _lx.globalAlpha = 0.65;
  _lx.fillStyle = '#000';
  _lx.fillRect(WALL_L, BALCONY_Y - 2, WALL_R - WALL_L, FLOOR_Y - BALCONY_Y + 2);
  _lx.globalAlpha = 1;
  [102, 217].forEach((tx, i) => {
    const flicker = 0.82 + Math.sin(f * 0.13 + i * 2.3) * 0.18;
    const R = 72;
    const g = _lx.createRadialGradient(tx, 120, 0, tx, 120, R);
    g.addColorStop(0, `rgba(0,0,0,${flicker.toFixed(2)})`); g.addColorStop(1, 'rgba(0,0,0,0)');
    _lx.fillStyle = g; _lx.fillRect(tx - R, 112 - R, R * 2, R * 2);
  });
  const fpf = 0.86 + Math.sin(f * 0.14) * 0.14;
  const _fpg = _lx.createRadialGradient(280, FLOOR_Y - 18, 0, 280, FLOOR_Y - 18, 60);
  _fpg.addColorStop(0, `rgba(0,0,0,${fpf.toFixed(2)})`); _fpg.addColorStop(1, 'rgba(0,0,0,0)');
  _lx.fillStyle = _fpg; _lx.fillRect(220, FLOOR_Y - 78, 120, 78);
  _lx.restore();

  ctx.drawImage(_lc, 0, 0);

  // Green herb lamp glow — additive pass on upper floor
  ctx.save();
  ctx.beginPath(); ctx.rect(WALL_L, CEIL_Y, WALL_R - WALL_L, BALCONY_Y - CEIL_Y); ctx.clip();
  ctx.globalCompositeOperation = 'lighter';
  [70, 105, 145, 175, 215, 252].forEach((hx, i) => {
    const hlen = 8 + (i % 3) * 4;
    const lampY = CEIL_Y + hlen + 1;
    const gf = 0.16 + Math.sin(f * 0.09 + i * 2.1) * 0.06;
    const R = 26;
    const g = ctx.createRadialGradient(hx, lampY, 0, hx, lampY, R);
    g.addColorStop(0, `rgba(30,160,70,${gf.toFixed(2)})`);
    g.addColorStop(1, 'rgba(0,40,0,0)');
    ctx.fillStyle = g; ctx.fillRect(hx - R, lampY - R, R * 2, R * 2);
  });
  ctx.globalCompositeOperation = 'source-over';
  ctx.restore();

  // Upgrade stands — render position uses rx and floor-based baseY
  const STAND_COLS = { jump: '#4488ff', speed: '#ffdd00', net: '#ff8844', hat: '#cc44ff' };

  // Stand draw helper — pedestal shape: cap → column → bracket → base → foot
  const drawStand = (cx, baseY, isNear) => {
    const sdw = '#2a1608';
    const bse = isNear ? '#8a5228' : '#6a3a18';
    const hi  = isNear ? '#b07840' : '#8a5228';
    const cap = isNear ? '#c09050' : '#9a6838';
    // Cap (14px wide, 3px tall)
    ctx.fillStyle = '#d0b070'; ctx.fillRect(cx - 7, baseY - 21, 14, 1);
    ctx.fillStyle = cap;       ctx.fillRect(cx - 7, baseY - 20, 14, 2);
    ctx.fillStyle = sdw;       ctx.fillRect(cx - 7, baseY - 19, 14, 1);
    ctx.fillStyle = sdw; ctx.fillRect(cx - 8, baseY - 21, 1, 3); ctx.fillRect(cx + 7, baseY - 21, 1, 3);
    // Column (6px wide, 6px tall)
    ctx.fillStyle = bse; ctx.fillRect(cx - 3, baseY - 18, 6, 6);
    ctx.fillStyle = hi;  ctx.fillRect(cx - 3, baseY - 18, 1, 6);
    ctx.fillStyle = sdw; ctx.fillRect(cx + 2, baseY - 18, 1, 6);
    ctx.fillStyle = sdw; ctx.fillRect(cx,     baseY - 16, 1, 4);
    // Bracket (10px wide, 3px tall)
    ctx.fillStyle = hi;  ctx.fillRect(cx - 5, baseY - 12, 10, 1);
    ctx.fillStyle = bse; ctx.fillRect(cx - 5, baseY - 11, 10, 2);
    ctx.fillStyle = sdw; ctx.fillRect(cx - 5, baseY - 10, 10, 1);
    // Base block (14px wide, 5px tall)
    ctx.fillStyle = bse; ctx.fillRect(cx - 7, baseY - 9, 14, 5);
    ctx.fillStyle = hi;  ctx.fillRect(cx - 7, baseY - 9, 14, 1);
    ctx.fillStyle = sdw; ctx.fillRect(cx - 7, baseY - 5, 14, 1);
    // Diamond inlay
    ctx.fillStyle = isNear ? '#ffee66' : '#cc9940';
    ctx.fillRect(cx,     baseY - 8, 1, 1);
    ctx.fillRect(cx - 1, baseY - 7, 3, 1);
    ctx.fillRect(cx,     baseY - 6, 1, 1);
    // Foot (16px wide, 3px tall)
    ctx.fillStyle = hi;  ctx.fillRect(cx - 8, baseY - 4, 16, 1);
    ctx.fillStyle = bse; ctx.fillRect(cx - 8, baseY - 3, 16, 2);
    ctx.fillStyle = sdw; ctx.fillRect(cx - 8, baseY - 2, 16, 1);
    // Hover outline
    if (isNear) {
      ctx.fillStyle = 'rgba(255,221,0,0.5)';
      ctx.fillRect(cx - 9, baseY - 22, 18, 1);
      ctx.fillRect(cx - 9, baseY - 22, 1, 22);
      ctx.fillRect(cx + 8, baseY - 22, 1, 22);
    }
  };

  // Placeholder stands (upper floor, no item)
  for (const plsx of [72, 132]) {
    const baseY = BALCONY_Y - 2;
    drawStand(plsx, baseY, false);
    ctx.fillStyle = '#555555';
    ctx.fillRect(plsx - 1, baseY - 31, 3, 1); ctx.fillRect(plsx,     baseY - 30, 1, 1);
    ctx.fillRect(plsx - 1, baseY - 29, 3, 1); ctx.fillRect(plsx - 1, baseY - 27, 1, 1);
    ctx.fillRect(plsx - 1, baseY - 25, 3, 1);
  }

  for (let i = 0; i < SHOP_ITEMS.length; i++) {
    const item = SHOP_ITEMS[i];
    const scx = item.rx;
    const baseY = item.floor === 'upper' ? BALCONY_Y - 2 : FLOOR_Y;
    const lvl = state.upgrades[item.id];
    const isNear = r.nearStand === i;
    drawStand(scx, baseY, isNear);
    const ic = STAND_COLS[item.id];
    const iy = baseY - 31;
    const drawIcon = (ox, oy, black) => {
      const p = c => black ? '#000000' : c;
      if (item.id === 'jump' || item.id === 'speed') {
        const liqCol = item.id === 'jump' ? '#4488ff' : '#ffdd00';
        const liqHi  = item.id === 'jump' ? '#88ccff' : '#ffff88';
        ctx.fillStyle = p('#6a3a10'); ctx.fillRect(ox-1, oy,   3, 1); // cork
        ctx.fillStyle = p('#12102a'); ctx.fillRect(ox-1, oy+1, 3, 2); // neck
        ctx.fillStyle = p('#2a2860'); ctx.fillRect(ox-1, oy+1, 1, 2); // neck glass highlight
        ctx.fillStyle = p('#12102a'); ctx.fillRect(ox-2, oy+3, 5, 1); // shoulder
        ctx.fillStyle = p('#12102a'); ctx.fillRect(ox-2, oy+4, 5, 5); // body
        ctx.fillStyle = p(liqCol);   ctx.fillRect(ox-1, oy+4, 3, 4); // liquid fill
        ctx.fillStyle = p(liqHi);    ctx.fillRect(ox-1, oy+4, 1, 2); // liquid highlight
      } else if (item.id === 'net') {
        ctx.fillStyle = p(ic);
        ctx.fillRect(ox-3, oy,   6, 1); ctx.fillRect(ox-3, oy+8, 6, 1);
        ctx.fillRect(ox-3, oy+1, 1, 7); ctx.fillRect(ox+2, oy+1, 1, 7);
        ctx.fillRect(ox-1, oy+3, 2, 2);
      } else if (item.id === 'hat') {
        ctx.fillStyle = p(ic);
        ctx.fillRect(ox-4, oy+6, 8, 2); ctx.fillRect(ox-2, oy, 4, 6);
        ctx.fillStyle = p('#ff88ff'); ctx.fillRect(ox-2, oy, 4, 1);
      }
    };
    for (const [dx, dy] of [[-1,0],[1,0],[0,-1],[0,1]]) drawIcon(scx+dx, iy+dy, true);
    drawIcon(scx, iy, false);
    for (let d = 0; d < item.maxLevel; d++) {
      ctx.fillStyle = d < lvl ? '#ffdd00' : '#3a2a10';
      ctx.fillRect(scx - Math.floor((item.maxLevel * 4 + 1) / 2) + d * 4, iy - 4, 3, 2);
    }
  }

  // Player
  const px = Math.round(r.px), py = Math.round(r.py);
  ctx.fillStyle = 'rgba(0,0,0,0.12)';
  ctx.fillRect(px, FLOOR_Y, PW, 2);
  ctx.save();
  if (r.pfacing < 0) { ctx.translate(2 * px + PW, 0); ctx.scale(-1, 1); }
  const moving = Math.abs(r.pvx) > 0.1;
  const frame = Math.floor(f / 10) % 2;
  const idle = !moving && r.ponGround;
  const squeeze = idle ? Math.round(Math.abs(Math.sin(f * 0.04)) * 0.9) : 0;
  const blinking = idle && (f % 180) >= 175;
  ctx.fillStyle = '#0a0018';
  ctx.fillRect(px,   py - 1 + squeeze, 6, 1); ctx.fillRect(px-1, py + squeeze, 1, 7 - squeeze); ctx.fillRect(px+6, py + squeeze, 1, 7 - squeeze);
  if (!r.ponGround || (moving && frame === 1)) {
    ctx.fillRect(px, py+6, 2, 1); ctx.fillRect(px+4, py+6, 2, 1); ctx.fillRect(px+2, py+7, 2, 1);
  } else {
    ctx.fillRect(px+2, py+6, 2, 1); ctx.fillRect(px-1, py+7, 3, 1); ctx.fillRect(px+4, py+7, 3, 1);
  }
  const _spc = PLAYER_COLORS[state.upgrades.color ?? 0];
  ctx.fillStyle = _spc.body; ctx.fillRect(px, py + squeeze, 6, 6 - squeeze);
  ctx.fillStyle = _spc.hi;   ctx.fillRect(px, py + squeeze, 3, 1); ctx.fillRect(px, py + 1 + squeeze, 1, Math.max(0, 2 - squeeze));
  ctx.fillStyle = blinking ? _spc.body : '#ffffff'; ctx.fillRect(px+1, py + 2 + squeeze, 1, 1); ctx.fillRect(px+5, py + 2 + squeeze, 1, 1);
  ctx.fillStyle = _spc.feet;
  if (!r.ponGround || (moving && frame === 1)) {
    ctx.fillRect(px+2, py+6, 2, 1);
  } else {
    ctx.fillRect(px, py+6, 2, 1); ctx.fillRect(px+4, py+6, 2, 1);
  }
  ctx.restore();
  if (state.upgrades.hat > 0) {
    drawPlayerHat(ctx, Math.round(r.px), Math.round(r.py) - 1 + squeeze, state.upgrades.hat, r.pfacing);
  }

  ctx.restore();

  uiCtx.clearRect(0, 0, C.W, C.H);
  pixelText(uiCtx, 'SHOP', RX + 4, RY + 4, '#ffcc40');
  pixelText(uiCtx, 'COINS: ' + state.score, RX + RW - pixelTextW('COINS: ' + state.score) - 4, RY + 4, '#ffdd00');



  // Baba Yaga dialog — only on lower floor
  const nearWitch = r.py > BALCONY_Y && r.px + 3 > 10 && r.px + 3 < 85;
  if (nearWitch && !r.shopEditorActive) {
    if (r.witchTalking) {
      const line = WITCH_LINES[r.witchDialogLine] || '';
      const isLast = r.witchDialogLine >= WITCH_LINES.length - 1;
      const lw = pixelTextW(line);
      const lx = RX + Math.round((RW - lw) / 2);
      const ly = RY + 24;
      uiCtx.fillStyle = 'rgba(10,2,20,0.88)';
      uiCtx.fillRect(lx - 5, ly - 2, lw + 10, 11);
      uiCtx.strokeStyle = 'rgba(100,220,60,0.5)';
      uiCtx.lineWidth = 0.5;
      uiCtx.strokeRect(lx - 4.5, ly - 1.5, lw + 9, 10);
      pixelText(uiCtx, line, lx, ly, '#88ee44');
      const cont = isLast ? 'E - CLOSE' : 'E - NEXT';
      const cw = pixelTextW(cont);
      pixelText(uiCtx, cont, lx + lw + 10 - cw, ly + 2, '#446622');
    } else {
      const hint = 'E - TALK';
      const hw = pixelTextW(hint);
      const hx = RX + Math.round((RW - hw) / 2);
      const hy = RY + RH + 4;
      uiCtx.fillStyle = 'rgba(0,0,0,0.7)';
      uiCtx.fillRect(hx - 3, hy - 2, hw + 6, 10);
      pixelText(uiCtx, hint, hx, hy, '#88ee44');
    }
  }

  const nearDoor = r.px + 3 > DOOR_X1 - 4 && r.px + 3 < DOOR_X2 + 4 && r.ponGround;
  if (nearDoor && !r.shopEditorActive) {
    const hint = 'E - EXIT SHOP';
    const hw = pixelTextW(hint);
    const hx = Math.round(C.W / 2 - hw / 2);
    const hy = RY + RH + 4;
    uiCtx.fillStyle = 'rgba(0,0,0,0.7)';
    uiCtx.fillRect(hx - 3, hy - 2, hw + 6, 10);
    pixelText(uiCtx, hint, hx, hy, '#ffff88');
  }

  // Mirror UI
  if (r.mirrorOpen) {
    const bw = 140, bh = 56, bx = Math.round((C.W - bw) / 2), by = Math.round(C.H / 2) - 40;
    uiCtx.fillStyle = 'rgba(6,3,14,0.92)';
    uiCtx.fillRect(bx, by, bw, bh);
    uiCtx.strokeStyle = '#d4940a'; uiCtx.lineWidth = 1;
    uiCtx.strokeRect(bx + 0.5, by + 0.5, bw - 1, bh - 1);
    pixelText(uiCtx, 'CHOOSE YOUR COLOR', bx + 9, by + 6, '#f0b820');
    const swatchW = 18, swatchH = 13, swatchY = by + 18, swatchStartX = bx + (bw - PLAYER_COLORS.length * swatchW) / 2;
    for (let i = 0; i < PLAYER_COLORS.length; i++) {
      const sx = swatchStartX + i * swatchW;
      const sel = i === r.mirrorSel;
      uiCtx.fillStyle = sel ? '#f0b820' : '#333333';
      uiCtx.fillRect(sx - 1, swatchY - 1, swatchW - 2, swatchH + 2);
      uiCtx.fillStyle = PLAYER_COLORS[i].body;
      uiCtx.fillRect(sx, swatchY, swatchW - 4, swatchH);
      uiCtx.fillStyle = PLAYER_COLORS[i].hi;
      uiCtx.fillRect(sx, swatchY, swatchW - 4, 3);
    }
    pixelText(uiCtx, PLAYER_COLORS[r.mirrorSel].name, bx + Math.round((bw - pixelTextW(PLAYER_COLORS[r.mirrorSel].name)) / 2), by + 36, '#ffffff');
    pixelText(uiCtx, 'LEFT/RIGHT  E=APPLY', bx + Math.round((bw - pixelTextW('LEFT/RIGHT  E=APPLY')) / 2), by + 47, '#888888');
  } else if (r.nearMirror && !r.shopEditorActive) {
    const hint = 'E - CHANGE COLOR';
    const hw = pixelTextW(hint);
    const hx = Math.round(C.W / 2 - hw / 2);
    const hy = RY + RH + 4;
    uiCtx.fillStyle = 'rgba(0,0,0,0.7)';
    uiCtx.fillRect(hx - 3, hy - 2, hw + 6, 10);
    pixelText(uiCtx, hint, hx, hy, '#d4940a');
  }

  // Stand purchase prompt
  if (r.nearStand >= 0 && !r.shopEditorActive) {
    const item = SHOP_ITEMS[r.nearStand];
    const lvl = state.upgrades[item.id];
    let hint, hintCol;
    if (lvl >= item.maxLevel) {
      hint = item.label + ' - MAX LEVEL';
      hintCol = '#aaaaaa';
    } else {
      const cost = item.costs[lvl];
      const canAfford = state.score >= cost;
      hint = 'E - BUY ' + item.label + ' LV' + (lvl + 1) + '  COST: ' + cost;
      hintCol = canAfford ? '#ffdd00' : '#ff5555';
    }
    if (r.purchaseFeedback > 0) { hint = '  PURCHASED!  '; hintCol = '#44ff88'; }
    const hw = pixelTextW(hint);
    const hx = Math.round(C.W / 2 - hw / 2);
    const hy = RY + RH + 4;
    uiCtx.fillStyle = 'rgba(0,0,0,0.82)';
    uiCtx.fillRect(hx - 4, hy - 2, hw + 8, 10);
    uiCtx.strokeStyle = hintCol + '88';
    uiCtx.lineWidth = 0.5;
    uiCtx.strokeRect(hx - 3.5, hy - 1.5, hw + 7, 9);
    pixelText(uiCtx, hint, hx, hy, hintCol);

    // Stand label above stand in world
    const standScreenX = RX + item.rx;
    const baseY3 = item.floor === 'upper' ? BALCONY_Y - 2 : FLOOR_Y;
    const standScreenY = RY + baseY3 - 14;
    const lbl = item.label + (lvl >= item.maxLevel ? '' : '  ' + item.costs[lvl] + 'c');
    const lw2 = pixelTextW(lbl);
    uiCtx.fillStyle = 'rgba(0,0,0,0.7)';
    uiCtx.fillRect(standScreenX - Math.floor(lw2/2) - 3, standScreenY - 10, lw2 + 6, 9);
    pixelText(uiCtx, lbl, standScreenX - Math.floor(lw2/2), standScreenY - 9, lvl >= item.maxLevel ? '#aaaaaa' : '#ffdd00');
  }

  if (r.shopEditorActive) {
    // Grid overlay on UI canvas (room coords → screen coords via RX/RY offset)
    uiCtx.strokeStyle = 'rgba(255,200,80,0.18)';
    uiCtx.lineWidth = 0.5;
    for (let x = 0; x <= RW; x += 8) { uiCtx.beginPath(); uiCtx.moveTo(RX + x, RY); uiCtx.lineTo(RX + x, RY + RH); uiCtx.stroke(); }
    for (let y = 0; y <= RH; y += 8) { uiCtx.beginPath(); uiCtx.moveTo(RX, RY + y); uiCtx.lineTo(RX + RW, RY + y); uiCtx.stroke(); }

    // Cursor tile highlight
    const inp = state.input;
    const roomX = inp.mouse.x - RX;
    const roomY = inp.mouse.y - RY;
    const stx = Math.floor(roomX / 8);
    const sty = Math.floor(roomY / 8);
    if (stx >= 0 && stx < 40 && sty >= 0 && sty < 22) {
      uiCtx.fillStyle = r.shopEditorTile === C.TILE.HARDWOOD ? 'rgba(180,120,40,0.45)' : 'rgba(80,40,10,0.45)';
      uiCtx.fillRect(RX + stx * 8, RY + sty * 8, 8, 8);
      uiCtx.strokeStyle = '#ffcc40';
      uiCtx.lineWidth = 0.5;
      uiCtx.strokeRect(RX + stx * 8, RY + sty * 8, 8, 8);
    }

    // Mini palette bar at top of screen
    const PSLOT = 28;
    const palItems = [{ label: 'DEL', tile: 0 }, { label: 'HW', tile: C.TILE.HARDWOOD }];
    const totalW = palItems.length * PSLOT;
    const palX = Math.floor((C.W - totalW) / 2);
    const palY = 2;
    uiCtx.fillStyle = 'rgba(0,0,0,0.82)';
    uiCtx.fillRect(palX - 4, palY, totalW + 8, PSLOT + 4);
    for (let i = 0; i < palItems.length; i++) {
      const item = palItems[i];
      const sx = palX + i * PSLOT;
      const selected = r.shopEditorTile === item.tile;
      uiCtx.fillStyle = selected ? '#ffcc40' : '#555555';
      uiCtx.fillRect(sx, palY + 1, PSLOT - 2, PSLOT - 2);
      uiCtx.fillStyle = '#111111';
      uiCtx.fillRect(sx + 1, palY + 2, PSLOT - 4, PSLOT - 4);
      if (item.tile === C.TILE.HARDWOOD) {
        uiCtx.imageSmoothingEnabled = false;
        uiCtx.drawImage(tileset, 144, 0, 8, 8, sx + 4, palY + 4, PSLOT - 10, PSLOT - 10);
      } else {
        uiCtx.fillStyle = '#333333';
        uiCtx.fillRect(sx + 4, palY + 4, PSLOT - 10, PSLOT - 10);
      }
      pixelText(uiCtx, item.label, sx + 2, palY + PSLOT - 4, selected ? '#ffcc40' : '#888888');
    }
    pixelText(uiCtx, 'SHOP EDITOR  TAB=EXIT', palX + totalW + 8, palY + 10, '#ffcc40');
  }
}
