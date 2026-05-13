import { C, PLAYER_COLORS } from './constants.js';
import { tileAt, isSolid, tileH } from './map.js';
import { renderParticles, renderGrass, renderWaterfallFX, renderWaterSurface } from './effects.js';
import { renderShopRoom } from './shop.js';
import { renderCaveRoom } from './cave.js';
import { renderEditor } from './editor.js';
import { drawTree, drawStatue, drawSquirrel, drawBird, drawFish } from './entities.js';

export let uiCtx = null;
export let tileset = null;
export let lightCanvas = null;
export let lightCtx = null;
let worldCanvas = null, worldCtx = null;
let cloudCanvas = null, cloudCtx = null;

export function initRender(uiCtxArg) {
  uiCtx = uiCtxArg;
  lightCanvas = document.createElement('canvas');
  lightCanvas.width = C.W; lightCanvas.height = C.H;
  lightCtx = lightCanvas.getContext('2d');
  lightCtx.imageSmoothingEnabled = false;
  cloudCanvas = document.createElement('canvas');
  cloudCanvas.width = C.W; cloudCanvas.height = C.H;
  cloudCtx = cloudCanvas.getContext('2d');
  cloudCtx.imageSmoothingEnabled = false;
  worldCanvas = document.createElement('canvas');
  worldCanvas.width = C.W; worldCanvas.height = C.H;
  worldCtx = worldCanvas.getContext('2d');
  worldCtx.imageSmoothingEnabled = false;
  tileset = buildTileset();
}

function buildTileset() {
  const ts = document.createElement('canvas');
  ts.width = 240; ts.height = 8;
  const ctx = ts.getContext('2d');

  // Tile 1: Grass block (x=8)
  ctx.fillStyle = '#7a4a1e'; ctx.fillRect(8, 3, 8, 4);
  ctx.fillStyle = '#8a5628'; ctx.fillRect(8, 3, 1, 4);
  ctx.fillStyle = '#9a6a38'; ctx.fillRect(10, 4, 2, 1);
  ctx.fillStyle = '#9a6a38'; ctx.fillRect(13, 5, 2, 1);
  ctx.fillStyle = '#9a6a38'; ctx.fillRect(10, 6, 1, 1);
  ctx.fillStyle = '#5a3212'; ctx.fillRect(8, 7, 8, 1);
  ctx.fillStyle = '#286014'; ctx.fillRect(8, 2, 8, 1);
  ctx.fillStyle = '#48a825'; ctx.fillRect(8, 1, 8, 1);
  ctx.fillStyle = '#62d030'; ctx.fillRect(8, 0, 8, 1);
  ctx.fillStyle = '#88f050'; ctx.fillRect(9,  0, 1, 1);
  ctx.fillStyle = '#88f050'; ctx.fillRect(12, 0, 1, 1);
  ctx.fillStyle = '#88f050'; ctx.fillRect(15, 0, 1, 1);

  // Tile 2: Platform — wood planks (x=16)
  ctx.fillStyle = '#c89040'; ctx.fillRect(16, 0, 8, 5);
  ctx.fillStyle = '#e8b860'; ctx.fillRect(16, 0, 8, 1);
  ctx.fillStyle = '#a87030'; ctx.fillRect(16, 3, 8, 1);
  ctx.fillStyle = '#784820'; ctx.fillRect(16, 4, 8, 1);
  ctx.fillStyle = '#986228'; ctx.fillRect(19, 1, 1, 3);
  ctx.fillStyle = '#986228'; ctx.fillRect(23, 1, 1, 3);
  ctx.fillStyle = '#5a3010'; ctx.fillRect(17, 1, 1, 1);
  ctx.fillStyle = '#5a3010'; ctx.fillRect(21, 1, 1, 1);
  ctx.fillStyle = '#5a3010'; ctx.fillRect(25, 1, 1, 1);
  ctx.fillStyle = '#b07830'; ctx.fillRect(18, 2, 1, 1);
  ctx.fillStyle = '#b07830'; ctx.fillRect(22, 2, 1, 1);

  // Tile 3: Spikes (x=24)
  ctx.fillStyle = '#ffffff'; ctx.fillRect(25, 0, 1, 1);
  ctx.fillStyle = '#111111'; ctx.fillRect(24, 1, 1, 1);
  ctx.fillStyle = '#e8e8e8'; ctx.fillRect(25, 1, 1, 1);
  ctx.fillStyle = '#111111'; ctx.fillRect(26, 1, 1, 1);
  ctx.fillStyle = '#111111'; ctx.fillRect(24, 2, 1, 3);
  ctx.fillStyle = '#e8e8e8'; ctx.fillRect(25, 2, 1, 3);
  ctx.fillStyle = '#c0c0c0'; ctx.fillRect(26, 2, 1, 3);
  ctx.fillStyle = '#111111'; ctx.fillRect(27, 2, 1, 3);
  ctx.fillStyle = '#ffffff'; ctx.fillRect(30, 0, 1, 1);
  ctx.fillStyle = '#111111'; ctx.fillRect(29, 1, 1, 1);
  ctx.fillStyle = '#e8e8e8'; ctx.fillRect(30, 1, 1, 1);
  ctx.fillStyle = '#111111'; ctx.fillRect(31, 1, 1, 1);
  ctx.fillStyle = '#111111'; ctx.fillRect(28, 2, 1, 3);
  ctx.fillStyle = '#e8e8e8'; ctx.fillRect(29, 2, 1, 3);
  ctx.fillStyle = '#c0c0c0'; ctx.fillRect(30, 2, 1, 3);
  ctx.fillStyle = '#111111'; ctx.fillRect(31, 2, 1, 3);
  ctx.fillStyle = '#111111'; ctx.fillRect(24, 5, 8, 1);
  ctx.fillStyle = '#ffee00'; ctx.fillRect(24, 6, 8, 1);
  ctx.fillStyle = '#cc8800'; ctx.fillRect(24, 7, 8, 1);

  // Tile 4: Goal — faceted gem (x=32)
  ctx.fillStyle = '#ffee22'; ctx.fillRect(35, 0, 2, 1);
  ctx.fillStyle = '#ffee22'; ctx.fillRect(34, 1, 4, 1);
  ctx.fillStyle = '#ffee22'; ctx.fillRect(33, 2, 6, 1);
  ctx.fillStyle = '#ffcc00'; ctx.fillRect(32, 3, 8, 2);
  ctx.fillStyle = '#ddaa00'; ctx.fillRect(33, 5, 6, 1);
  ctx.fillStyle = '#bb8800'; ctx.fillRect(34, 6, 4, 1);
  ctx.fillStyle = '#996600'; ctx.fillRect(35, 7, 2, 1);
  ctx.fillStyle = '#ffffff'; ctx.fillRect(34, 1, 1, 1);
  ctx.fillStyle = '#ffff88'; ctx.fillRect(35, 0, 1, 1);
  ctx.fillStyle = '#fff0aa'; ctx.fillRect(33, 3, 2, 1);
  ctx.fillStyle = '#cc9900'; ctx.fillRect(38, 3, 1, 2);
  ctx.fillStyle = '#ffdd44'; ctx.fillRect(33, 2, 1, 1);

  // Tile 5: Dirt A (x=40)
  ctx.fillStyle = '#7a4a1e'; ctx.fillRect(40, 0, 8, 8);
  ctx.fillStyle = '#9a7040'; ctx.fillRect(41, 1, 3, 3);
  ctx.fillStyle = '#b08858'; ctx.fillRect(41, 1, 3, 1);
  ctx.fillStyle = '#b08858'; ctx.fillRect(41, 1, 1, 3);
  ctx.fillStyle = '#6a4820'; ctx.fillRect(43, 2, 1, 2);
  ctx.fillStyle = '#6a4820'; ctx.fillRect(42, 4, 2, 1);
  ctx.fillStyle = '#8a6030'; ctx.fillRect(45, 5, 2, 1);
  ctx.fillStyle = '#6a4020'; ctx.fillRect(46, 6, 1, 1);

  // Tile 6: Concrete (x=48)
  ctx.fillStyle = '#888888'; ctx.fillRect(48, 0, 8, 8);
  ctx.fillStyle = '#b2b2b2'; ctx.fillRect(48, 0, 8, 1);
  ctx.fillStyle = '#b2b2b2'; ctx.fillRect(48, 0, 1, 8);
  ctx.fillStyle = '#545454'; ctx.fillRect(48, 7, 8, 1);
  ctx.fillStyle = '#545454'; ctx.fillRect(55, 0, 1, 8);
  ctx.fillStyle = '#9a9a9a'; ctx.fillRect(50, 2, 4, 4);
  ctx.fillStyle = '#aaaaaa'; ctx.fillRect(50, 2, 4, 1);
  ctx.fillStyle = '#aaaaaa'; ctx.fillRect(50, 2, 1, 4);
  ctx.fillStyle = '#707070'; ctx.fillRect(53, 3, 1, 3);
  ctx.fillStyle = '#707070'; ctx.fillRect(50, 5, 4, 1);

  // Dirt B (x=56)
  ctx.fillStyle = '#7a4a1e'; ctx.fillRect(56, 0, 8, 8);
  ctx.fillStyle = '#9a7040'; ctx.fillRect(59, 4, 3, 2);
  ctx.fillStyle = '#b08858'; ctx.fillRect(59, 4, 3, 1);
  ctx.fillStyle = '#b08858'; ctx.fillRect(59, 4, 1, 2);
  ctx.fillStyle = '#6a4820'; ctx.fillRect(61, 5, 1, 1);
  ctx.fillStyle = '#6a4820'; ctx.fillRect(59, 6, 3, 1);
  ctx.fillStyle = '#8a6030'; ctx.fillRect(57, 1, 2, 1);
  ctx.fillStyle = '#6a4020'; ctx.fillRect(58, 2, 1, 1);

  // Dirt C (x=64)
  ctx.fillStyle = '#7a4a1e'; ctx.fillRect(64, 0, 8, 8);
  ctx.fillStyle = '#9a7040'; ctx.fillRect(65, 1, 2, 2);
  ctx.fillStyle = '#b08858'; ctx.fillRect(65, 1, 2, 1);
  ctx.fillStyle = '#b08858'; ctx.fillRect(65, 1, 1, 2);
  ctx.fillStyle = '#6a4820'; ctx.fillRect(66, 2, 1, 1);
  ctx.fillStyle = '#6a4820'; ctx.fillRect(65, 3, 2, 1);
  ctx.fillStyle = '#9a7040'; ctx.fillRect(69, 4, 3, 3);
  ctx.fillStyle = '#b08858'; ctx.fillRect(69, 4, 3, 1);
  ctx.fillStyle = '#b08858'; ctx.fillRect(69, 4, 1, 3);
  ctx.fillStyle = '#6a4820'; ctx.fillRect(71, 5, 1, 2);
  ctx.fillStyle = '#6a4820'; ctx.fillRect(69, 7, 3, 1);

  // Dirt D (x=72)
  ctx.fillStyle = '#7a4a1e'; ctx.fillRect(72, 0, 8, 8);
  ctx.fillStyle = '#5a3210'; ctx.fillRect(72, 3, 8, 1);
  ctx.fillStyle = '#8a6030'; ctx.fillRect(72, 4, 5, 1);
  ctx.fillStyle = '#9a7040'; ctx.fillRect(74, 1, 2, 1);
  ctx.fillStyle = '#6a4020'; ctx.fillRect(75, 2, 1, 1);
  ctx.fillStyle = '#9a7040'; ctx.fillRect(74, 5, 2, 2);
  ctx.fillStyle = '#6a4820'; ctx.fillRect(75, 6, 1, 1);

  // Tile 7: Mossy Concrete (x=80)
  ctx.fillStyle = '#6a6a6a'; ctx.fillRect(80, 0, 8, 8);
  ctx.fillStyle = '#949494'; ctx.fillRect(80, 0, 1, 8);
  ctx.fillStyle = '#444444'; ctx.fillRect(80, 7, 8, 1);
  ctx.fillStyle = '#444444'; ctx.fillRect(87, 0, 1, 8);
  ctx.fillStyle = '#7a7a7a'; ctx.fillRect(82, 2, 4, 4);
  ctx.fillStyle = '#8e8e8e'; ctx.fillRect(82, 2, 4, 1);
  ctx.fillStyle = '#8e8e8e'; ctx.fillRect(82, 2, 1, 4);
  ctx.fillStyle = '#525252'; ctx.fillRect(85, 3, 1, 3);
  ctx.fillStyle = '#525252'; ctx.fillRect(82, 5, 4, 1);
  ctx.fillStyle = '#1c4c08'; ctx.fillRect(80, 0, 8, 1);
  ctx.fillStyle = '#3c8820'; ctx.fillRect(80, 0, 3, 1);
  ctx.fillStyle = '#3c8820'; ctx.fillRect(84, 0, 2, 1);
  ctx.fillStyle = '#2a6410'; ctx.fillRect(81, 1, 1, 1);
  ctx.fillStyle = '#2a6410'; ctx.fillRect(85, 1, 1, 1);
  ctx.fillStyle = '#3a5c14'; ctx.fillRect(83, 4, 1, 1);
  ctx.fillStyle = '#2e4a10'; ctx.fillRect(86, 6, 1, 1);

  // Vine A (x=88)
  ctx.fillStyle = '#3c8820'; ctx.fillRect(88+3, 0, 1, 8);
  ctx.fillStyle = '#2a6a12'; ctx.fillRect(88+4, 0, 1, 8);
  ctx.fillStyle = '#62c030'; ctx.fillRect(88+5, 2, 2, 1);
  ctx.fillStyle = '#4aa822'; ctx.fillRect(88+5, 3, 3, 1);
  ctx.fillStyle = '#4aa822'; ctx.fillRect(88+5, 4, 1, 1);
  ctx.fillStyle = '#286010'; ctx.fillRect(88+6, 4, 1, 1);

  // Vine B (x=96)
  ctx.fillStyle = '#3c8820'; ctx.fillRect(96+3, 0, 1, 8);
  ctx.fillStyle = '#2a6a12'; ctx.fillRect(96+4, 0, 1, 8);
  ctx.fillStyle = '#62c030'; ctx.fillRect(96+1, 3, 2, 1);
  ctx.fillStyle = '#4aa822'; ctx.fillRect(96+0, 4, 3, 1);
  ctx.fillStyle = '#4aa822'; ctx.fillRect(96+1, 5, 1, 1);
  ctx.fillStyle = '#286010'; ctx.fillRect(96+0, 5, 1, 1);

  // Vine C (x=104)
  ctx.fillStyle = '#3c8820'; ctx.fillRect(104+3, 0, 1, 8);
  ctx.fillStyle = '#2a6a12'; ctx.fillRect(104+4, 0, 1, 8);
  ctx.fillStyle = '#62c030'; ctx.fillRect(104+2, 1, 1, 1);
  ctx.fillStyle = '#4aa822'; ctx.fillRect(104+1, 2, 2, 1);
  ctx.fillStyle = '#286010'; ctx.fillRect(104+1, 3, 1, 1);
  ctx.fillStyle = '#62c030'; ctx.fillRect(104+5, 4, 2, 1);
  ctx.fillStyle = '#4aa822'; ctx.fillRect(104+5, 5, 2, 1);
  ctx.fillStyle = '#286010'; ctx.fillRect(104+6, 5, 1, 1);

  // Pole (x=112)
  ctx.fillStyle = '#888888'; ctx.fillRect(112+3, 1, 2, 6);
  ctx.fillStyle = '#aaaaaa'; ctx.fillRect(112+3, 1, 1, 6);
  ctx.fillStyle = '#555555'; ctx.fillRect(112+4, 1, 1, 6);
  ctx.fillStyle = '#888888'; ctx.fillRect(112+1, 3, 6, 2);
  ctx.fillStyle = '#aaaaaa'; ctx.fillRect(112+1, 3, 6, 1);
  ctx.fillStyle = '#555555'; ctx.fillRect(112+1, 4, 6, 1);
  ctx.fillStyle = '#cccccc'; ctx.fillRect(112+3, 1, 1, 1);
  ctx.fillStyle = '#333333'; ctx.fillRect(112+3, 6, 2, 1);

  function grassCap(ox) {
    ctx.fillStyle = '#286014'; ctx.fillRect(ox, 2, 8, 1);
    ctx.fillStyle = '#48a825'; ctx.fillRect(ox, 1, 8, 1);
    ctx.fillStyle = '#62d030'; ctx.fillRect(ox, 0, 8, 1);
    ctx.fillStyle = '#88f050'; ctx.fillRect(ox + 1, 0, 1, 1);
    ctx.fillStyle = '#88f050'; ctx.fillRect(ox + 4, 0, 1, 1);
    ctx.fillStyle = '#88f050'; ctx.fillRect(ox + 7, 0, 1, 1);
  }

  // Grass-top variant 1 (x=120)
  ctx.fillStyle = '#7a4a1e'; ctx.fillRect(120, 3, 8, 4);
  ctx.fillStyle = '#8a5628'; ctx.fillRect(120, 3, 1, 4);
  ctx.fillStyle = '#9a7040'; ctx.fillRect(122, 4, 3, 2);
  ctx.fillStyle = '#b08858'; ctx.fillRect(122, 4, 3, 1);
  ctx.fillStyle = '#b08858'; ctx.fillRect(122, 4, 1, 2);
  ctx.fillStyle = '#6a4820'; ctx.fillRect(124, 5, 1, 1);
  ctx.fillStyle = '#9a6a38'; ctx.fillRect(121, 3, 1, 1);
  ctx.fillStyle = '#5a3212'; ctx.fillRect(120, 7, 8, 1);
  grassCap(120);

  // Grass-top variant 2 (x=128)
  ctx.fillStyle = '#7a4a1e'; ctx.fillRect(128, 3, 8, 4);
  ctx.fillStyle = '#8a5628'; ctx.fillRect(128, 3, 1, 4);
  ctx.fillStyle = '#9a6a38'; ctx.fillRect(131, 3, 2, 1);
  ctx.fillStyle = '#5a3210'; ctx.fillRect(128, 5, 7, 1);
  ctx.fillStyle = '#8a6030'; ctx.fillRect(128, 6, 4, 1);
  ctx.fillStyle = '#5a3212'; ctx.fillRect(128, 7, 8, 1);
  grassCap(128);

  // Grass-top variant 3 (x=136)
  ctx.fillStyle = '#7a4a1e'; ctx.fillRect(136, 3, 8, 4);
  ctx.fillStyle = '#8a5628'; ctx.fillRect(136, 3, 1, 4);
  ctx.fillStyle = '#9a6a38'; ctx.fillRect(138, 3, 1, 1);
  ctx.fillStyle = '#9a6a38'; ctx.fillRect(141, 4, 1, 1);
  ctx.fillStyle = '#9a6a38'; ctx.fillRect(137, 5, 1, 1);
  ctx.fillStyle = '#9a6a38'; ctx.fillRect(140, 6, 2, 1);
  ctx.fillStyle = '#6a4020'; ctx.fillRect(141, 6, 1, 1);
  ctx.fillStyle = '#5a3212'; ctx.fillRect(136, 7, 8, 1);
  grassCap(136);

  // Tile 10: Hardwood (x=144)
  ctx.fillStyle = '#9a5828'; ctx.fillRect(144, 0, 8, 8);
  ctx.fillStyle = '#c07840'; ctx.fillRect(144, 0, 8, 1);
  ctx.fillStyle = '#b06030'; ctx.fillRect(144, 1, 8, 2);
  ctx.fillStyle = '#784820'; ctx.fillRect(144, 3, 8, 3);
  ctx.fillStyle = '#5a3212'; ctx.fillRect(144, 6, 8, 1);
  ctx.fillStyle = '#3a1c00'; ctx.fillRect(144, 7, 8, 1);
  ctx.fillStyle = '#6a3c10'; ctx.fillRect(147, 1, 1, 5);
  ctx.fillStyle = '#4a2808'; ctx.fillRect(145, 6, 1, 1);

  // Mossy top variant 2 (x=184)
  ctx.fillStyle = '#6a6a6a'; ctx.fillRect(184, 0, 8, 8);
  ctx.fillStyle = '#949494'; ctx.fillRect(184, 0, 1, 8);
  ctx.fillStyle = '#444444'; ctx.fillRect(184, 7, 8, 1);
  ctx.fillStyle = '#444444'; ctx.fillRect(191, 0, 1, 8);
  ctx.fillStyle = '#7a7a7a'; ctx.fillRect(186, 2, 4, 4);
  ctx.fillStyle = '#8e8e8e'; ctx.fillRect(186, 2, 4, 1);
  ctx.fillStyle = '#8e8e8e'; ctx.fillRect(186, 2, 1, 4);
  ctx.fillStyle = '#525252'; ctx.fillRect(189, 3, 1, 3);
  ctx.fillStyle = '#525252'; ctx.fillRect(186, 5, 4, 1);
  ctx.fillStyle = '#1c4c08'; ctx.fillRect(184, 0, 8, 1);
  ctx.fillStyle = '#3c8820'; ctx.fillRect(184, 0, 4, 1);
  ctx.fillStyle = '#3c8820'; ctx.fillRect(189, 0, 2, 1);
  ctx.fillStyle = '#2a6410'; ctx.fillRect(184, 1, 1, 1);
  ctx.fillStyle = '#2a6410'; ctx.fillRect(186, 1, 1, 1);
  ctx.fillStyle = '#2a6410'; ctx.fillRect(190, 1, 1, 1);
  ctx.fillStyle = '#3a5c14'; ctx.fillRect(185, 2, 1, 1);
  ctx.fillStyle = '#3a5c14'; ctx.fillRect(188, 5, 1, 1);
  ctx.fillStyle = '#2e4a10'; ctx.fillRect(187, 3, 1, 1);

  // Mossy top variant 3 (x=192)
  ctx.fillStyle = '#6a6a6a'; ctx.fillRect(192, 0, 8, 8);
  ctx.fillStyle = '#949494'; ctx.fillRect(192, 0, 1, 8);
  ctx.fillStyle = '#444444'; ctx.fillRect(192, 7, 8, 1);
  ctx.fillStyle = '#444444'; ctx.fillRect(199, 0, 1, 8);
  ctx.fillStyle = '#363636'; ctx.fillRect(193, 3, 5, 1);
  ctx.fillStyle = '#888888'; ctx.fillRect(194, 4, 4, 1);
  ctx.fillStyle = '#777777'; ctx.fillRect(194, 5, 3, 1);
  ctx.fillStyle = '#1c4c08'; ctx.fillRect(192, 0, 8, 1);
  ctx.fillStyle = '#3c8820'; ctx.fillRect(192, 0, 3, 1);
  ctx.fillStyle = '#3c8820'; ctx.fillRect(196, 0, 2, 1);
  ctx.fillStyle = '#2a6410'; ctx.fillRect(193, 1, 1, 1);
  ctx.fillStyle = '#2a6410'; ctx.fillRect(197, 1, 1, 1);
  ctx.fillStyle = '#3a5c14'; ctx.fillRect(195, 2, 1, 1);
  ctx.fillStyle = '#2e4a10'; ctx.fillRect(193, 6, 1, 1);

  // Mossy top variant 4 (x=200)
  ctx.fillStyle = '#6a6a6a'; ctx.fillRect(200, 0, 8, 8);
  ctx.fillStyle = '#949494'; ctx.fillRect(200, 0, 1, 8);
  ctx.fillStyle = '#444444'; ctx.fillRect(200, 7, 8, 1);
  ctx.fillStyle = '#444444'; ctx.fillRect(207, 0, 1, 8);
  ctx.fillStyle = '#808080'; ctx.fillRect(201, 2, 5, 4);
  ctx.fillStyle = '#929292'; ctx.fillRect(201, 2, 5, 1);
  ctx.fillStyle = '#929292'; ctx.fillRect(201, 2, 1, 4);
  ctx.fillStyle = '#505050'; ctx.fillRect(205, 3, 1, 3);
  ctx.fillStyle = '#505050'; ctx.fillRect(202, 5, 4, 1);
  ctx.fillStyle = '#1c4c08'; ctx.fillRect(200, 0, 8, 1);
  ctx.fillStyle = '#3c8820'; ctx.fillRect(201, 0, 1, 1);
  ctx.fillStyle = '#3c8820'; ctx.fillRect(204, 0, 3, 1);
  ctx.fillStyle = '#2a6410'; ctx.fillRect(205, 1, 1, 1);
  ctx.fillStyle = '#3a5c14'; ctx.fillRect(202, 6, 1, 1);

  // Mossy underground variant 1 (x=208)
  ctx.fillStyle = '#6a6a6a'; ctx.fillRect(208, 0, 8, 8);
  ctx.fillStyle = '#949494'; ctx.fillRect(208, 0, 1, 8);
  ctx.fillStyle = '#444444'; ctx.fillRect(208, 7, 8, 1);
  ctx.fillStyle = '#444444'; ctx.fillRect(215, 0, 1, 8);
  ctx.fillStyle = '#7a7a7a'; ctx.fillRect(210, 2, 4, 4);
  ctx.fillStyle = '#8e8e8e'; ctx.fillRect(210, 2, 4, 1);
  ctx.fillStyle = '#8e8e8e'; ctx.fillRect(210, 2, 1, 4);
  ctx.fillStyle = '#525252'; ctx.fillRect(213, 3, 1, 3);
  ctx.fillStyle = '#525252'; ctx.fillRect(210, 5, 4, 1);
  ctx.fillStyle = '#3a5c14'; ctx.fillRect(209, 0, 2, 1);
  ctx.fillStyle = '#2e4a10'; ctx.fillRect(211, 1, 1, 1);
  ctx.fillStyle = '#3a5c14'; ctx.fillRect(213, 6, 2, 1);
  ctx.fillStyle = '#2a6410'; ctx.fillRect(209, 5, 1, 1);

  // Mossy underground variant 2 (x=216)
  ctx.fillStyle = '#6a6a6a'; ctx.fillRect(216, 0, 8, 8);
  ctx.fillStyle = '#949494'; ctx.fillRect(216, 0, 1, 8);
  ctx.fillStyle = '#444444'; ctx.fillRect(216, 7, 8, 1);
  ctx.fillStyle = '#444444'; ctx.fillRect(223, 0, 1, 8);
  ctx.fillStyle = '#363636'; ctx.fillRect(217, 3, 5, 1);
  ctx.fillStyle = '#888888'; ctx.fillRect(218, 4, 4, 1);
  ctx.fillStyle = '#3a5c14'; ctx.fillRect(217, 0, 3, 1);
  ctx.fillStyle = '#2e4a10'; ctx.fillRect(218, 1, 1, 1);
  ctx.fillStyle = '#3a5c14'; ctx.fillRect(220, 6, 2, 1);
  ctx.fillStyle = '#2a6410'; ctx.fillRect(217, 5, 1, 1);

  // Mossy underground variant 3 (x=224)
  ctx.fillStyle = '#6a6a6a'; ctx.fillRect(224, 0, 8, 8);
  ctx.fillStyle = '#949494'; ctx.fillRect(224, 0, 1, 8);
  ctx.fillStyle = '#444444'; ctx.fillRect(224, 7, 8, 1);
  ctx.fillStyle = '#444444'; ctx.fillRect(231, 0, 1, 8);
  ctx.fillStyle = '#7a7a7a'; ctx.fillRect(225, 1, 3, 2);
  ctx.fillStyle = '#8e8e8e'; ctx.fillRect(225, 1, 3, 1);
  ctx.fillStyle = '#525252'; ctx.fillRect(227, 2, 1, 1);
  ctx.fillStyle = '#7a7a7a'; ctx.fillRect(228, 4, 2, 2);
  ctx.fillStyle = '#8e8e8e'; ctx.fillRect(228, 4, 2, 1);
  ctx.fillStyle = '#525252'; ctx.fillRect(229, 5, 1, 1);
  ctx.fillStyle = '#3a5c14'; ctx.fillRect(225, 0, 2, 1);
  ctx.fillStyle = '#2e4a10'; ctx.fillRect(228, 0, 1, 1);
  ctx.fillStyle = '#3a5c14'; ctx.fillRect(226, 6, 2, 1);
  ctx.fillStyle = '#2a6410'; ctx.fillRect(230, 3, 1, 1);

  // Mossy underground variant 4 (x=232)
  ctx.fillStyle = '#626262'; ctx.fillRect(232, 0, 8, 8);
  ctx.fillStyle = '#909090'; ctx.fillRect(232, 0, 1, 8);
  ctx.fillStyle = '#404040'; ctx.fillRect(232, 7, 8, 1);
  ctx.fillStyle = '#404040'; ctx.fillRect(239, 0, 1, 8);
  ctx.fillStyle = '#727272'; ctx.fillRect(234, 2, 4, 4);
  ctx.fillStyle = '#848484'; ctx.fillRect(234, 2, 4, 1);
  ctx.fillStyle = '#848484'; ctx.fillRect(234, 2, 1, 4);
  ctx.fillStyle = '#4c4c4c'; ctx.fillRect(237, 3, 1, 3);
  ctx.fillStyle = '#4c4c4c'; ctx.fillRect(234, 5, 4, 1);
  ctx.fillStyle = '#3a5c14'; ctx.fillRect(233, 0, 3, 1);
  ctx.fillStyle = '#2a6410'; ctx.fillRect(237, 1, 1, 1);
  ctx.fillStyle = '#3a5c14'; ctx.fillRect(233, 6, 1, 1);
  ctx.fillStyle = '#2e4a10'; ctx.fillRect(237, 5, 2, 1);

  // CAVE_BG (x=176)
  ctx.fillStyle = '#b88c52'; ctx.fillRect(176, 0, 8, 8);
  ctx.fillStyle = '#d0a868'; ctx.fillRect(176, 0, 8, 1);
  ctx.fillStyle = '#c09858'; ctx.fillRect(176, 0, 1, 7);
  ctx.fillStyle = '#907040'; ctx.fillRect(176, 7, 8, 1);
  ctx.fillStyle = '#987040'; ctx.fillRect(183, 0, 1, 8);
  ctx.fillStyle = '#a87848'; ctx.fillRect(178, 2, 4, 3);
  ctx.fillStyle = '#c89858'; ctx.fillRect(178, 2, 4, 1);
  ctx.fillStyle = '#c89858'; ctx.fillRect(178, 2, 1, 3);
  ctx.fillStyle = '#7c5830'; ctx.fillRect(181, 3, 1, 2);
  ctx.fillStyle = '#7c5830'; ctx.fillRect(179, 5, 3, 1);
  ctx.fillStyle = '#c49850'; ctx.fillRect(177, 6, 2, 1);
  ctx.fillStyle = '#987040'; ctx.fillRect(177, 7, 2, 1);

  // SPIKE_DOWN (x=152): vertically flipped spikes
  ctx.save();
  ctx.translate(152, 7);
  ctx.scale(1, -1);
  ctx.drawImage(ts, 24, 0, 8, 8, 0, 0, 8, 8);
  ctx.restore();

  // SPIKE_RIGHT (x=160): rotated 90° CW
  ctx.save();
  ctx.translate(167, 0);
  ctx.rotate(Math.PI / 2);
  ctx.drawImage(ts, 24, 0, 8, 8, 0, 0, 8, 8);
  ctx.restore();

  // SPIKE_LEFT (x=168): rotated 90° CCW
  ctx.save();
  ctx.translate(168, 7);
  ctx.rotate(-Math.PI / 2);
  ctx.drawImage(ts, 24, 0, 8, 8, 0, 0, 8, 8);
  ctx.restore();

  return ts;
}

function renderGoalGlow(ctx, state) {
  const cam = state.camera;
  const tiles = state.level.tiles;
  const t = state.frameCount;
  const startTX = Math.floor(cam.rx / C.TW);
  const startTY = Math.floor(cam.ry / C.TH);
  const endTX = Math.ceil((cam.rx + C.W) / C.TW);
  const endTY = Math.ceil((cam.ry + C.H) / C.TH);

  for (let ty = startTY; ty <= endTY; ty++) {
    for (let tx = startTX; tx <= endTX; tx++) {
      if (tileAt(tiles, tx, ty) !== C.TILE.GOAL) continue;
      const cx = tx * C.TW + C.TW / 2 - cam.rx;
      const cy = ty * C.TH + C.TH / 2 - cam.ry;

      const breathe = 0.5 + 0.5 * Math.sin(t * 0.07);
      ctx.globalAlpha = 0.20 + 0.12 * breathe;
      ctx.fillStyle = '#ffee22';
      ctx.beginPath();
      ctx.arc(cx, cy, 11 + breathe * 3, 0, Math.PI * 2);
      ctx.fill();

      for (let ring = 0; ring < 2; ring++) {
        const phase = ((t * 0.022) + ring * 0.5) % 1;
        const r = 4 + phase * 22;
        ctx.globalAlpha = (1 - phase) * 0.28;
        ctx.fillStyle = '#ffe066';
        ctx.beginPath();
        ctx.arc(cx, cy, r, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
  ctx.globalAlpha = 1;
}

function renderTiles(ctx, state, tileset) {
  const cam = state.camera;
  const tiles = state.level.tiles;
  const startTX = Math.floor(cam.rx / C.TW);
  const startTY = Math.floor(cam.ry / C.TH);
  const endTX = Math.ceil((cam.rx + C.W) / C.TW);
  const endTY = Math.ceil((cam.ry + C.H) / C.TH);

  const bg = state.level.bgTiles;
  if (bg) {
    ctx.fillStyle = '#b48850';
    for (let ty = startTY; ty <= endTY; ty++) {
      if (!bg[ty]) continue;
      for (let tx = startTX; tx <= endTX; tx++) {
        if (!bg[ty][tx]) continue;
        ctx.fillRect(tx * C.TW - cam.rx, ty * C.TH - cam.ry, C.TW, C.TH);
      }
    }
  }

  for (let ty = startTY; ty <= endTY; ty++) {
    for (let tx = startTX; tx <= endTX; tx++) {
      const id = tileAt(tiles, tx, ty);
      if (id === C.TILE.EMPTY) continue;
      const dx = tx * C.TW - cam.rx;
      const dy = ty * C.TH - cam.ry;
      let sx = id * C.TW;
      if (id === C.TILE.DIRT) {
        if (!isSolid(tiles, tx, ty - 1)) {
          sx = [8, 120, 128, 136][(tx * 7 ^ (tx >> 2) ^ ty * 13 ^ (ty >> 1)) & 3];
        } else {
          sx = [40, 56, 64, 72][(tx * 3 + ty * 7) % 4];
        }
      }
      if (id === C.TILE.MOSSY) {
        if (!isSolid(tiles, tx, ty - 1)) {
          sx = [80, 184, 192, 200][(tx * 7 ^ (tx >> 2) ^ ty * 13 ^ (ty >> 1)) & 3];
        } else {
          sx = [208, 216, 224, 232][(tx * 3 + ty * 7) % 4];
        }
      }
      if (id === C.TILE.VINE) sx = [88, 96, 104][(tx * 3 + ty * 7) % 3];
      if (id === C.TILE.POLE) sx = 112;
      if (id === C.TILE.HARDWOOD)    sx = 144;
      if (id === C.TILE.SPIKE_DOWN)  sx = 152;
      if (id === C.TILE.SPIKE_RIGHT) sx = 160;
      if (id === C.TILE.SPIKE_LEFT)  sx = 168;
      if (id === C.TILE.WATER) {
        const f = state.frameCount;
        const isTop = tileAt(tiles, tx, ty - 1) !== C.TILE.WATER;
        ctx.globalAlpha = 0.72;
        ctx.fillStyle = '#0a2878';
        ctx.fillRect(dx, dy, C.TW, C.TH);
        const w1 = Math.sin(f * 0.07 + tx * 1.1) > 0 ? 1 : 0;
        const w2 = Math.sin(f * 0.05 + tx * 0.8 + 1.8) > 0 ? 1 : 0;
        ctx.fillStyle = '#1848c0';
        ctx.fillRect(dx, dy + 2 + w1, C.TW, 1);
        ctx.fillRect(dx, dy + 5 + w2, C.TW, 1);
        if (isTop) {
          ctx.fillStyle = '#60b0ff';
          ctx.fillRect(dx, dy, C.TW, 1);
          ctx.fillStyle = '#2868d8';
          ctx.fillRect(dx, dy + 1, C.TW, 1);
        }
        ctx.globalAlpha = 1.0;
        continue;
      }
      if (id === C.TILE.WATERFALL) {
        const f = state.frameCount;
        const isTop = tileAt(tiles, tx, ty - 1) !== C.TILE.WATERFALL;
        ctx.globalAlpha = 0.78;
        ctx.fillStyle = '#0a2878';
        ctx.fillRect(dx, dy, C.TW, C.TH);
        for (const sx of [1, 3, 6]) {
          for (let py = 0; py < C.TH; py++) {
            const v = Math.sin((ty * C.TH + py - f * 0.45) * 0.55 + sx * 1.3);
            if (v > 0.25) {
              ctx.globalAlpha = (v - 0.25) * 0.95;
              ctx.fillStyle = '#70b8ff';
              ctx.fillRect(dx + sx, dy + py, 1, 1);
            }
          }
        }
        if (isTop) {
          ctx.globalAlpha = 0.9;
          ctx.fillStyle = '#d0f0ff';
          ctx.fillRect(dx, dy, C.TW, 1);
          ctx.globalAlpha = 0.55;
          ctx.fillStyle = '#90ccff';
          ctx.fillRect(dx, dy + 1, C.TW, 1);
        }
        ctx.globalAlpha = 1.0;
        continue;
      }
      if (id === C.TILE.CRUMBLE) {
        const key = tx + ',' + ty;
        const cdata = state.crumbleTiles ? state.crumbleTiles.get(key) : null;
        const timer = cdata ? cdata.standTimer : 0;
        const shaking = timer >= 60;
        const shakeAmp = shaking ? Math.min(2, Math.floor((timer - 60) / 15) + 1) : 0;
        const ox = dx + (shaking ? Math.round(Math.sin(timer * 1.3) * shakeAmp) : 0);
        ctx.fillStyle = '#a06030';
        ctx.fillRect(ox, dy, C.TW, C.TH);
        ctx.fillStyle = '#c07840';
        ctx.fillRect(ox, dy, C.TW, 2);
        ctx.fillStyle = '#5a2a0a';
        ctx.fillRect(ox, dy + 6, C.TW, 2);
        ctx.fillStyle = '#7a3c18';
        ctx.fillRect(ox + 2, dy + 3, 1, 2);
        ctx.fillRect(ox + 5, dy + 3, 1, 2);
        if (shaking) {
          ctx.fillStyle = '#3a160a';
          const stage = Math.floor((timer - 60) / 10);
          if (stage >= 0) { ctx.fillRect(ox + 1, dy + 2, 3, 1); }
          if (stage >= 1) { ctx.fillRect(ox + 5, dy + 4, 2, 1); ctx.fillRect(ox + 6, dy + 3, 1, 2); }
          if (stage >= 2) { ctx.fillRect(ox + 3, dy + 1, 1, 5); }
        }
        continue;
      }
      if (id === C.TILE.STONE_BG) {
        const mA = ty % 2 === 0 ? 4 : 3;
        const mB = ty % 2 === 0 ? 3 : 4;
        ctx.fillStyle = '#1a1a22';
        ctx.fillRect(dx, dy, C.TW, C.TH);
        ctx.fillStyle = '#2e2e3a';
        ctx.fillRect(dx,      dy + 1, mA - 1,        3);
        ctx.fillRect(dx + mA, dy + 1, C.TW - mA - 1, 3);
        ctx.fillRect(dx,      dy + 5, mB - 1,        2);
        ctx.fillRect(dx + mB, dy + 5, C.TW - mB - 1, 2);
        ctx.fillStyle = '#3c3c4c';
        ctx.fillRect(dx,      dy + 1, 1, 1);
        ctx.fillRect(dx + mA, dy + 1, 1, 1);
        ctx.fillRect(dx,      dy + 5, 1, 1);
        ctx.fillRect(dx + mB, dy + 5, 1, 1);
        continue;
      }
      if (id === C.TILE.PILLAR) {
        const hasAbove = tileAt(tiles, tx, ty - 1) === C.TILE.PILLAR;
        const hasBelow = tileAt(tiles, tx, ty + 1) === C.TILE.PILLAR;
        const hi = '#d4c8a8', mid = '#a89868', sh = '#6a5840';
        const shTop = hasAbove ? dy     : dy + 3;
        const shBot = hasBelow ? dy + 8 : dy + 5;
        if (shTop < shBot) {
          ctx.fillStyle = mid; ctx.fillRect(dx + 2, shTop, 4, shBot - shTop);
          ctx.fillStyle = hi;  ctx.fillRect(dx + 2, shTop, 1, shBot - shTop);
          ctx.fillStyle = sh;  ctx.fillRect(dx + 5, shTop, 1, shBot - shTop);
        }
        if (!hasAbove) {
          ctx.fillStyle = hi;  ctx.fillRect(dx,     dy,     8, 1);
          ctx.fillStyle = mid; ctx.fillRect(dx,     dy + 1, 8, 1);
          ctx.fillStyle = mid; ctx.fillRect(dx + 1, dy + 2, 6, 1);
        }
        if (!hasBelow) {
          ctx.fillStyle = mid; ctx.fillRect(dx + 1, dy + 5, 6, 1);
          ctx.fillStyle = mid; ctx.fillRect(dx,     dy + 6, 8, 1);
          ctx.fillStyle = sh;  ctx.fillRect(dx,     dy + 7, 8, 1);
        }
        continue;
      }
      if (id === C.TILE.TORCH) {
        const ff = Math.floor(state.frameCount / 6) % 3;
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
        const flameY  = ff === 1 ? dy - 1 : dy;
        const flameX  = ff === 2 ? dx + 1 : dx + 2;
        const flameH  = ff === 1 ? 5 : 4;
        ctx.fillStyle = '#c83000';
        ctx.fillRect(flameX,     flameY,          4, flameH);
        ctx.fillStyle = '#ff7010';
        ctx.fillRect(flameX + 1, flameY,          2, flameH);
        ctx.fillStyle = '#ffcc30';
        ctx.fillRect(flameX + 1, flameY + 1,      2, flameH - 2);
        ctx.fillStyle = '#fff8a0';
        ctx.fillRect(flameX + 1, flameY + 1,      1, 1);
        continue;
      }
      if (id === C.TILE.SIGN_INST || id === C.TILE.SIGN_SHOP) {
        const isShop = id === C.TILE.SIGN_SHOP;
        ctx.fillStyle = '#000000';
        ctx.fillRect(dx - 1, dy - 1, 18, 12);
        ctx.fillRect(dx + 5, dy + 9, 6, 8);
        ctx.fillStyle = '#6a3818';
        ctx.fillRect(dx, dy, 16, 10);
        ctx.fillStyle = isShop ? '#c0a020' : '#4060c0';
        ctx.fillRect(dx + 1, dy + 1, 14, 8);
        ctx.fillStyle = isShop ? '#e8c840' : '#6888e8';
        ctx.fillRect(dx + 1, dy + 1, 14, 2);
        ctx.fillStyle = isShop ? '#887018' : '#2840a0';
        ctx.fillRect(dx + 1, dy + 7, 14, 1);
        ctx.fillStyle = '#6a3818';
        ctx.fillRect(dx + 6, dy + 10, 4, 6);
        continue;
      }
      ctx.drawImage(tileset, sx, 0, C.TW, C.TH, dx, dy, C.TW, C.TH);
      if (id === C.TILE.DIRT && !isSolid(tiles, tx, ty + 1)) {
        ctx.fillStyle = '#5a3210';
        ctx.fillRect(dx, dy + 5, C.TW, 3);
      }
      if (id === C.TILE.DIRT) {
        let dU = 12, dD = 12, dL = 12, dR = 12;
        for (let d = 1; d <= 12; d++) { if (!isSolid(tiles, tx, ty - d)) { dU = d - 1; break; } }
        for (let d = 1; d <= 12; d++) { if (!isSolid(tiles, tx, ty + d)) { dD = d - 1; break; } }
        for (let d = 1; d <= 12; d++) { if (!isSolid(tiles, tx - d, ty)) { dL = d - 1; break; } }
        for (let d = 1; d <= 12; d++) { if (!isSolid(tiles, tx + d, ty)) { dR = d - 1; break; } }
        const interior = Math.min(dU, dD, dL, dR);
        if (interior > 0) {
          ctx.globalAlpha = Math.min(0.38, interior * 0.08);
          ctx.fillStyle = '#000000';
          ctx.fillRect(dx, dy, C.TW, C.TH);
          ctx.globalAlpha = 1.0;
        }
      }
    }
  }
}

function renderPlayer(ctx, state) {
  const p = state.player;
  const cam = state.camera;
  const bobOffset = p.netAttached ? Math.round(Math.sin(state.frameCount * 0.12) * 1.5) : 0;
  const px = Math.round(p.x) - cam.rx;

  if (p.hurtTimer > 0 && Math.floor(p.hurtTimer / 5) % 2 === 0) return;

  if (p.onWall) p.facing = p.wallDir;
  else if (p.vx > 0.1) p.facing = 1;
  else if (p.vx < -0.1) p.facing = -1;

  const moving = Math.abs(p.vx) > 0.1;
  const frame = Math.floor(state.frameCount / (p.sprinting ? 4 : 10)) % 2;
  const idle = !moving && p.onGround && !p.onWall && !p.netAttached;
  const squeeze = idle ? Math.round(Math.abs(Math.sin(state.frameCount * 0.04)) * 0.9) : 0;
  const blinking = idle && (state.frameCount % 180) >= 175;
  const py = Math.round(p.y) - cam.ry + bobOffset;

  const headFirst = !p.onGround && !p.onWall && !p.netAttached && !state.godMode
                 && p.fallDist > 64;

  if (p.fallDist > 20 * C.TH && !p.onGround) {
    const intensity = Math.min(1, (p.fallDist - 20 * C.TH) / (6 * C.TH));
    const cx = px + 3;
    const fc = state.frameCount;
    const streaks = [[-3,5,0,2],[1,4,5,3],[-2,3,9,2],[2,4,2,3],[-1,5,14,2]];
    for (const [xo, w, ph, spd] of streaks) {
      const t = (fc * spd + ph * 4) % 24;
      const yOff = 2 + t;
      ctx.globalAlpha = (1 - t / 26) * intensity * 0.75;
      ctx.fillStyle = '#d8f0ff';
      ctx.fillRect(cx + xo, py - yOff, w, 1);
    }
    ctx.globalAlpha = 1;
  }

  ctx.save();
  if (p.facing < 0) {
    ctx.translate(2 * px + p.w, 0);
    ctx.scale(-1, 1);
  }
  if (headFirst) {
    const cy = py + 3;
    ctx.translate(0, cy);
    ctx.scale(1, -1);
    ctx.translate(0, -cy);
  }

  const _pc    = PLAYER_COLORS[state.upgrades ? (state.upgrades.color ?? 0) : 0];
  const bodyCol = p.won ? '#ffdd00' : _pc.body;
  const hiCol   = p.won ? '#ffff66' : _pc.hi;
  const feetCol = p.won ? '#cc9900' : _pc.feet;
  const darkCol = '#0a0018';

  ctx.fillStyle = darkCol;
  ctx.fillRect(px,   py - 1 + squeeze,       6, 1);
  ctx.fillRect(px-1, py + squeeze,            1, 7 - squeeze);
  ctx.fillRect(px+6, py + squeeze,            1, 7 - squeeze);
  if (p.onWall) {
    ctx.fillRect(px, py+6, 6, 1);
  } else if (!p.onGround || (moving && frame === 1)) {
    ctx.fillRect(px,   py+6, 2, 1);
    ctx.fillRect(px+4, py+6, 2, 1);
    ctx.fillRect(px+2, py+7, 2, 1);
  } else {
    ctx.fillRect(px+2, py+6, 2, 1);
    ctx.fillRect(px-1, py+7, 3, 1);
    ctx.fillRect(px+4, py+7, 3, 1);
  }

  const swingFrac = p.netSwinging
    ? Math.sin((p.netSwingTimer / C.NET_SWING_FRAMES) * Math.PI)
    : 0;
  const netAngle = Math.PI + Math.PI * swingFrac;
  const armX = px + 3;
  const armY = py + 3;
  const NET_LEN = 16;
  const tipX = armX + Math.cos(netAngle) * NET_LEN;
  const tipY = armY + Math.sin(netAngle) * NET_LEN;
  const ntx = Math.round(tipX);
  const nty = Math.round(tipY);

  if (!p.netAttached) {
    const ndx = tipX - armX, ndy = tipY - armY;
    const len = Math.ceil(Math.hypot(ndx, ndy));
    const ang = Math.atan2(ndy, ndx);
    ctx.save();
    ctx.translate(armX, armY);
    ctx.rotate(ang);
    ctx.fillStyle = '#000000';
    ctx.fillRect(0, -1, len, 1);
    ctx.fillRect(0,  1, len, 1);
    ctx.fillStyle = '#c09050';
    ctx.fillRect(0,  0, len, 1);
    ctx.restore();
  }

  ctx.fillStyle = bodyCol;
  ctx.fillRect(px, py + squeeze, 6, 6 - squeeze);

  ctx.fillStyle = hiCol;
  ctx.fillRect(px, py + squeeze,     3, 1);
  ctx.fillRect(px, py + 1 + squeeze, 1, Math.max(0, 2 - squeeze));

  ctx.fillStyle = blinking ? bodyCol : '#ffffff';
  ctx.fillRect(px+1, py + 2 + squeeze, 1, 1);
  ctx.fillRect(px+5, py + 2 + squeeze, 1, 1);

  ctx.fillStyle = feetCol;
  if (p.onWall) {
    ctx.fillRect(px+1, py+4, 2, 1);
    ctx.fillRect(px+3, py+4, 2, 1);
  } else if (!p.onGround || (moving && frame === 1)) {
    ctx.fillRect(px+2, py+6, 2, 1);
  } else {
    ctx.fillRect(px,   py+6, 2, 1);
    ctx.fillRect(px+4, py+6, 2, 1);
  }

  if (!p.netAttached) {
    const bagW = 8, bagH = 5;
    const bagX = Math.cos(netAngle) >= 0 ? ntx - bagW : ntx;
    ctx.fillStyle = '#000000';
    ctx.fillRect(bagX, nty, bagW, bagH);
    for (let r = 0; r < 3; r++) {
      for (let c = 0; c < 6; c++) {
        ctx.fillStyle = (r + c) % 2 === 0 ? '#ffffff' : '#000000';
        ctx.fillRect(bagX + 1 + c, nty + 1 + r, 1, 1);
      }
    }
  }

  ctx.restore();

  if (p.netAttached) {
    const armSX = Math.round(p.x) + 3 - cam.rx;
    const armSY = Math.round(p.y) + 3 - cam.ry + bobOffset;
    const bx = Math.round(p.poleX) - cam.rx;
    const by = Math.round(p.poleY) - cam.ry;
    const midX = Math.round((armSX + bx) / 2);
    const midY = Math.round(by + bobOffset * 0.6);
    function drawStickSeg(x1, y1, x2, y2) {
      const sdx = x2 - x1, sdy = y2 - y1;
      const slen = Math.ceil(Math.hypot(sdx, sdy));
      if (slen === 0) return;
      const sang = Math.atan2(sdy, sdx);
      ctx.save();
      ctx.translate(x1, y1);
      ctx.rotate(sang);
      ctx.fillStyle = '#000000';
      ctx.fillRect(0, -1, slen, 1);
      ctx.fillRect(0,  1, slen, 1);
      ctx.fillStyle = '#c09050';
      ctx.fillRect(0,  0, slen, 1);
      ctx.restore();
    }
    drawStickSeg(armSX, armSY, midX, midY);
    drawStickSeg(midX, midY, bx, by);
    const bagW = 8, bagH = 5;
    const bagX = p.facing >= 0 ? bx - bagW : bx;
    ctx.fillStyle = '#000000';
    ctx.fillRect(bagX, by, bagW, bagH);
    for (let r = 0; r < 3; r++) {
      for (let c = 0; c < 6; c++) {
        ctx.fillStyle = (r + c) % 2 === 0 ? '#ffffff' : '#000000';
        ctx.fillRect(bagX + 1 + c, by + 1 + r, 1, 1);
      }
    }
  }

  if (state.upgrades && state.upgrades.hat > 0) {
    drawPlayerHat(ctx, px, py + squeeze, state.upgrades.hat, p.facing);
  }
}

export function drawPlayerHat(ctx, px, py, level, facing) {
  const hx = px;
  ctx.fillStyle = '#000';
  if (level === 1) {
    ctx.fillRect(hx - 1, py - 4, 8, 5);
    ctx.fillRect(hx - 2, py - 2, 10, 3);
    ctx.fillStyle = '#cc3333';
    ctx.fillRect(hx, py - 3, 6, 3);
    ctx.fillStyle = '#ff5555';
    ctx.fillRect(hx, py - 3, 6, 1);
    ctx.fillStyle = '#aa2222';
    ctx.fillRect(hx - 1, py - 1, 8, 1);
  } else if (level === 2) {
    ctx.fillRect(hx,     py - 7, 6, 7);
    ctx.fillRect(hx - 2, py - 2, 10, 4);
    ctx.fillStyle = '#224488';
    ctx.fillRect(hx + 1, py - 6, 4, 5);
    ctx.fillStyle = '#3366bb';
    ctx.fillRect(hx + 1, py - 6, 4, 1);
    ctx.fillStyle = '#224488';
    ctx.fillRect(hx - 1, py - 1, 8, 2);
    ctx.fillStyle = '#3366bb';
    ctx.fillRect(hx - 1, py - 1, 8, 1);
  } else if (level === 3) {
    ctx.fillRect(hx + 1, py - 12, 4, 4);
    ctx.fillRect(hx,     py - 10, 6, 10);
    ctx.fillRect(hx - 2, py - 2, 10, 4);
    ctx.fillStyle = '#441166';
    ctx.fillRect(hx + 1, py - 9, 4, 8);
    ctx.fillRect(hx + 2, py - 11, 2, 2);
    ctx.fillStyle = '#7722aa';
    ctx.fillRect(hx + 1, py - 9, 4, 1);
    ctx.fillStyle = '#441166';
    ctx.fillRect(hx - 1, py - 1, 8, 2);
    ctx.fillStyle = '#cc44ff';
    ctx.fillRect(hx + 1, py - 4, 4, 1);
  } else if (level >= 4) {
    ctx.fillRect(hx - 2, py - 2, 10, 3);
    ctx.fillRect(hx - 1, py - 4, 4, 4);
    ctx.fillRect(hx + 3, py - 4, 4, 4);
    ctx.fillRect(hx + 1, py - 5, 4, 5);
    ctx.fillStyle = '#886600';
    ctx.fillRect(hx - 1, py - 1, 8, 1);
    ctx.fillStyle = '#ffcc00';
    ctx.fillRect(hx,     py - 3, 2, 2);
    ctx.fillRect(hx + 4, py - 3, 2, 2);
    ctx.fillRect(hx + 2, py - 4, 2, 3);
    ctx.fillStyle = '#ffee44';
    ctx.fillRect(hx,     py - 3, 2, 1);
    ctx.fillRect(hx + 4, py - 3, 2, 1);
    ctx.fillRect(hx + 2, py - 4, 2, 1);
  }
}

// pass 0 = background entities, pass 1 = foreground creatures
function renderEntities(ctx, state, pass = 0) {
  const CREATURES = new Set(['enemy', 'squirrel', 'bird', 'fish']);
  const cam = state.camera;
  for (const ent of state.entities) {
    if (ent.dead) continue;
    const isCr = CREATURES.has(ent.type);
    if (pass === 0 && isCr) continue;
    if (pass === 1 && !isCr) continue;
    if (ent.type === 'enemy') {
      const ex = Math.round(ent.x) - cam.rx;
      const ey = Math.round(ent.y) - cam.ry;
      const dir = ent.data.dir;
      const bob = Math.floor(state.frameCount / 10) % 2;
      const by  = ey + bob;
      const fw  = bob;

      ctx.save();
      if (dir < 0) { ctx.translate(ex * 2 + 14, 0); ctx.scale(-1, 1); }

      ctx.fillStyle = '#000000';
      ctx.fillRect(ex + 7,  by - 2, 8,  1);
      ctx.fillRect(ex + 7,  by - 1, 1,  2);
      ctx.fillRect(ex + 14, by - 1, 1,  8);
      ctx.fillRect(ex + 1,  by - 1, 7,  1);
      ctx.fillRect(ex + 1,  by,     1,  1);
      ctx.fillRect(ex - 1,  by + 1, 1,  6);
      ctx.fillRect(ex + 1,  by + 7, 1,  1);
      ctx.fillRect(ex + 2,  by + 7, 11, 1);
      ctx.fillRect(ex + 13, by + 7, 1,  1);

      ctx.fillStyle = '#7a1818';
      ctx.fillRect(ex + 10, by - 1, 1, 2);
      ctx.fillStyle = '#d03020';
      ctx.fillRect(ex +  9 + fw, by - 3, 3, 1);
      ctx.fillStyle = '#ff5838';
      ctx.fillRect(ex + 10 + fw, by - 4, 2, 1);
      ctx.fillStyle = '#d03020';
      ctx.fillRect(ex +  9 + fw, by - 4, 1, 1);

      ctx.fillStyle = '#1e3808';
      ctx.fillRect(ex + 8, by - 1, 6, 1);
      ctx.fillStyle = '#5a7025';
      ctx.fillRect(ex + 9, by - 1, 4, 1);
      ctx.fillStyle = '#86b03a';
      ctx.fillRect(ex + 9, by - 1, 2, 1);

      ctx.fillStyle = '#1e3808';
      ctx.fillRect(ex + 2,  by,      12, 1);
      ctx.fillRect(ex,      by + 1,   1, 6);
      ctx.fillRect(ex + 13, by,       1, 6);
      ctx.fillRect(ex + 2,  by + 6,  11, 1);

      ctx.fillStyle = '#5a7025';
      ctx.fillRect(ex + 3,  by,      9, 1);
      ctx.fillRect(ex + 1,  by + 1, 11, 3);

      ctx.fillStyle = '#789828';
      ctx.fillRect(ex + 1,  by + 4, 11, 2);
      ctx.fillRect(ex + 3,  by + 6,  8, 1);

      ctx.fillStyle = '#86b03a';
      ctx.fillRect(ex + 3,  by,      5, 1);
      ctx.fillRect(ex + 1,  by + 1,  3, 1);
      ctx.fillRect(ex + 1,  by + 2,  2, 1);
      ctx.fillStyle = '#bede58';
      ctx.fillRect(ex + 8,  by + 1,  1, 1);
      ctx.fillRect(ex + 5,  by + 2,  1, 1);

      ctx.fillStyle = '#3a5018';
      ctx.fillRect(ex + 1,  by + 4,  1, 2);

      ctx.fillStyle = '#100800';
      ctx.fillRect(ex + 11, by + 1,  2, 3);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(ex + 11, by + 1,  1, 1);

      ctx.fillStyle = '#c89020';
      ctx.fillRect(ex + 14, by + 1,  3, 1);
      ctx.fillRect(ex + 14, by + 2,  2, 1);
      ctx.fillRect(ex + 14, by + 3 + bob, 1, 1);
      ctx.fillStyle = '#987010';
      ctx.fillRect(ex + 16, by + 1,  1, 1);

      ctx.fillStyle = '#80b028';
      const rp = Math.floor(state.frameCount / 5) % 3;
      if      (rp === 0) { ctx.fillRect(ex + 2, ey + 8, 10, 1); }
      else if (rp === 1) { ctx.fillRect(ex + 2, ey + 8, 4, 1); ctx.fillRect(ex + 8, ey + 8, 4, 1); }
      else               { ctx.fillRect(ex + 4, ey + 8, 8, 1); }

      ctx.restore();
    } else if (ent.type === 'mplatform') {
      const ex = Math.round(ent.x) - cam.rx;
      const ey = Math.round(ent.y) - cam.ry;
      const mat = ent.data.material || 'wood';
      ctx.fillStyle = 'rgba(0,0,0,0.25)';
      ctx.fillRect(ex + 1, ey + ent.h, ent.w - 2, 2);
      if (mat === 'stone') {
        ctx.fillStyle = '#888888';
        ctx.fillRect(ex, ey, ent.w, ent.h);
        ctx.fillStyle = '#bbbbbb';
        ctx.fillRect(ex, ey, ent.w, 1);
        ctx.fillStyle = '#444444';
        ctx.fillRect(ex, ey + ent.h - 1, ent.w, 1);
        ctx.fillStyle = 'rgba(0,0,0,0.18)';
        for (let g = 8; g < ent.w; g += 9) ctx.fillRect(ex + g, ey, 1, ent.h);
      } else if (mat === 'ice') {
        ctx.fillStyle = '#6ab8ee';
        ctx.fillRect(ex, ey, ent.w, ent.h);
        ctx.fillStyle = '#c8eeff';
        ctx.fillRect(ex, ey, ent.w, 1);
        ctx.fillStyle = '#3a88bb';
        ctx.fillRect(ex, ey + ent.h - 1, ent.w, 1);
        ctx.globalAlpha = 0.5;
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(ex + 2, ey + 1, 3, 1);
        if (ent.w > 16) ctx.fillRect(ex + Math.floor(ent.w * 0.55), ey + 1, 2, 1);
        ctx.globalAlpha = 1;
      } else {
        ctx.fillStyle = '#7a4a18';
        ctx.fillRect(ex, ey, ent.w, ent.h);
        ctx.fillStyle = '#a06030';
        ctx.fillRect(ex, ey, ent.w, 1);
        ctx.fillStyle = '#3a200a';
        ctx.fillRect(ex, ey + ent.h - 1, ent.w, 1);
        ctx.fillStyle = 'rgba(0,0,0,0.2)';
        for (let g = 6; g < ent.w; g += 8) ctx.fillRect(ex + g, ey + 1, 1, ent.h - 2);
      }
    } else if (ent.type === 'jumper') {
      ctx.fillStyle = '#aa44ff';
      ctx.fillRect(Math.round(ent.x) - cam.rx, Math.round(ent.y) - cam.ry, ent.w, ent.h);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(Math.round(ent.x) - cam.rx + 1, Math.round(ent.y) - cam.ry + 1, 2, 2);
      ctx.fillRect(Math.round(ent.x) - cam.rx + 4, Math.round(ent.y) - cam.ry + 1, 2, 2);
    } else if (ent.type === 'shop') {
      const ex = Math.round(ent.x) - cam.rx;
      const ey = Math.round(ent.y) - cam.ry;
      const f  = state.frameCount;

      const bob   = Math.round(Math.sin(f * 0.04) * 2);
      const by    = ey - bob;
      const chx   = ex + 26, chy = by - 4;

      const talon  = 62;
      const legTop = 48 - bob;
      const kneeY  = legTop + Math.round((talon - legTop) * 0.57);
      const squat  = Math.max(0, -bob);

      for (let s = 0; s < 4; s++) {
        const phase = (f + s * 20) % 80;
        const sAlpha = Math.max(0, 0.75 - phase / 80);
        const sx = Math.round(chx + 2 + Math.sin(f * 0.06 + s * 2.1) * 3);
        const sy = Math.round(chy - 2 - phase * 0.38);
        const sz = 2 + Math.floor(phase / 18);
        ctx.globalAlpha = sAlpha;
        ctx.fillStyle = '#aaaaaa';
        ctx.fillRect(sx, sy, sz, sz);
      }
      ctx.globalAlpha = 1.0;

      ctx.fillStyle = '#000000';
      for (let i = -1; i < 14; i++) {
        const hw = i < 0 ? 0 : 1 + Math.round(19 * i / 13);
        ctx.fillRect(ex + 19 - hw, by + i, hw * 2 + 2, 1);
      }
      ctx.fillRect(ex - 1, by + 13, 42, 36);
      ctx.fillRect(chx - 1, chy - 1, 9, 16);
      ctx.fillRect(ex + 6,         ey + legTop - 1, 7,                kneeY - legTop + 2);
      ctx.fillRect(ex + 5 - squat, ey + kneeY - 1,  9 + squat * 2,   5);
      ctx.fillRect(ex + 6,         ey + kneeY + 3,  7,                talon - kneeY - 2);
      ctx.fillRect(ex + 2,         ey + 61,          14,               4);
      ctx.fillRect(ex + 27,         ey + legTop - 1, 7,                kneeY - legTop + 2);
      ctx.fillRect(ex + 26 - squat, ey + kneeY - 1,  9 + squat * 2,   5);
      ctx.fillRect(ex + 27,         ey + kneeY + 3,  7,                talon - kneeY - 2);
      ctx.fillRect(ex + 24,         ey + 61,          14,               4);

      const lThighH = kneeY - legTop;
      ctx.fillStyle = '#9a4810';
      ctx.fillRect(ex+7, ey+legTop, 5, lThighH);
      ctx.fillStyle = '#c86020';
      ctx.fillRect(ex+8, ey+legTop, 3, Math.max(2, Math.round(lThighH * 0.45)));
      ctx.fillStyle = '#7a3008';
      ctx.fillRect(ex+7, ey+legTop + Math.round(lThighH * 0.45), 5, 1);
      ctx.fillRect(ex+7, ey+legTop + Math.round(lThighH * 0.8),  5, 1);
      ctx.fillStyle = '#b05818';
      ctx.fillRect(ex+6-squat, ey+kneeY, 7+squat*2, 3);
      const lShinH = talon - (kneeY + 3);
      ctx.fillStyle = '#9a4810';
      ctx.fillRect(ex+7, ey+kneeY+3, 5, lShinH);
      ctx.fillStyle = '#7a3008';
      ctx.fillRect(ex+7, ey+kneeY+3 + Math.round(lShinH * 0.55), 5, 1);
      ctx.fillStyle = '#d06020';
      ctx.fillRect(ex+3,  ey+63, 3, 1);
      ctx.fillRect(ex+6,  ey+62, 6, 2);
      ctx.fillRect(ex+12, ey+63, 3, 1);
      ctx.fillStyle = '#f09040';
      ctx.fillRect(ex+3,  ey+63, 1, 1);
      ctx.fillRect(ex+6,  ey+62, 1, 1);
      ctx.fillRect(ex+14, ey+63, 1, 1);

      ctx.fillStyle = '#9a4810';
      ctx.fillRect(ex+28, ey+legTop, 5, lThighH);
      ctx.fillStyle = '#c86020';
      ctx.fillRect(ex+29, ey+legTop, 3, Math.max(2, Math.round(lThighH * 0.45)));
      ctx.fillStyle = '#7a3008';
      ctx.fillRect(ex+28, ey+legTop + Math.round(lThighH * 0.45), 5, 1);
      ctx.fillRect(ex+28, ey+legTop + Math.round(lThighH * 0.8),  5, 1);
      ctx.fillStyle = '#b05818';
      ctx.fillRect(ex+27-squat, ey+kneeY, 7+squat*2, 3);
      ctx.fillStyle = '#9a4810';
      ctx.fillRect(ex+28, ey+kneeY+3, 5, lShinH);
      ctx.fillStyle = '#7a3008';
      ctx.fillRect(ex+28, ey+kneeY+3 + Math.round(lShinH * 0.55), 5, 1);
      ctx.fillStyle = '#d06020';
      ctx.fillRect(ex+25, ey+63, 3, 1);
      ctx.fillRect(ex+28, ey+62, 6, 2);
      ctx.fillRect(ex+34, ey+63, 3, 1);
      ctx.fillStyle = '#f09040';
      ctx.fillRect(ex+25, ey+63, 1, 1);
      ctx.fillRect(ex+28, ey+62, 1, 1);
      ctx.fillRect(ex+36, ey+63, 1, 1);

      ctx.fillStyle = '#1a0a00';
      ctx.fillRect(ex+1, by+44, 38, 4);
      ctx.fillStyle = '#5a3210';
      ctx.fillRect(ex+2, by+44, 36, 1);
      ctx.fillStyle = '#3a1e08';
      ctx.fillRect(ex+2, by+45, 36, 2);

      ctx.fillStyle = '#1a0a00';
      ctx.fillRect(ex, by+14, 40, 30);
      for (let row = 0; row < 4; row++) {
        const wy = by + 15 + row * 7;
        ctx.fillStyle = row % 2 === 0 ? '#3c2410' : '#342010';
        ctx.fillRect(ex+1, wy, 38, 6);
        ctx.fillStyle = '#503018';
        ctx.fillRect(ex+1, wy, 38, 1);
        ctx.fillStyle = '#1a0a00';
        ctx.fillRect(ex+1, wy+5, 38, 1);
        for (let g = 0; g < 7; g++) {
          ctx.fillRect(ex+1 + g*6, wy, 1, 6);
        }
      }

      ctx.fillStyle = '#0a0400';
      ctx.fillRect(ex+3, by+17, 11, 10);
      ctx.fillStyle = '#88cc22';
      ctx.fillRect(ex+5, by+19, 7, 6);
      ctx.fillStyle = '#aae844';
      ctx.fillRect(ex+5, by+19, 3, 3);
      ctx.fillStyle = '#3a9010';
      ctx.fillRect(ex+5, by+22, 7, 1);
      ctx.fillRect(ex+8, by+19, 1, 6);
      ctx.fillStyle = '#0a0400';
      ctx.fillRect(ex+3, by+17, 1, 10);
      ctx.fillRect(ex+13, by+17, 1, 10);
      ctx.fillRect(ex+3, by+17, 11, 1);
      ctx.fillRect(ex+3, by+26, 11, 1);

      ctx.fillStyle = '#0a0400';
      ctx.fillRect(ex+26, by+17, 11, 10);
      ctx.fillStyle = '#88cc22';
      ctx.fillRect(ex+28, by+19, 7, 6);
      ctx.fillStyle = '#aae844';
      ctx.fillRect(ex+28, by+19, 3, 3);
      ctx.fillStyle = '#3a9010';
      ctx.fillRect(ex+28, by+22, 7, 1);
      ctx.fillRect(ex+31, by+19, 1, 6);
      ctx.fillStyle = '#0a0400';
      ctx.fillRect(ex+26, by+17, 1, 10);
      ctx.fillRect(ex+36, by+17, 1, 10);
      ctx.fillRect(ex+26, by+17, 11, 1);
      ctx.fillRect(ex+26, by+26, 11, 1);

      ctx.fillStyle = '#0a0400';
      ctx.fillRect(ex+14, by+27, 12, 17);
      ctx.fillStyle = '#4a2c10';
      ctx.fillRect(ex+15, by+27, 10, 1);
      ctx.fillRect(ex+14, by+27, 1, 17);
      ctx.fillRect(ex+25, by+27, 1, 17);
      ctx.fillStyle = '#0d0500';
      ctx.fillRect(ex+15, by+28, 10, 16);
      ctx.fillStyle = '#c09830';
      ctx.fillRect(ex+23, by+36, 1, 1);

      for (let i = 0; i < 14; i++) {
        const hw = 1 + Math.round(19 * i / 13);
        ctx.fillStyle = i % 2 === 0 ? '#282838' : '#1e1e2e';
        ctx.fillRect(ex + 20 - hw, by + i, hw * 2, 1);
        if (i > 0) {
          ctx.fillStyle = '#0e0e1e';
          ctx.fillRect(ex + 20 - hw,     by + i, 1, 1);
          ctx.fillRect(ex + 20 + hw - 1, by + i, 1, 1);
        }
      }
      ctx.fillStyle = '#0e0e1e';
      ctx.fillRect(ex, by+14, 40, 1);
      ctx.fillStyle = '#383848';
      ctx.fillRect(ex, by+13, 40, 1);

      ctx.fillStyle = '#525252';
      ctx.fillRect(chx, chy, 7, 14);
      ctx.fillStyle = '#3a3a3a';
      ctx.fillRect(chx, chy, 1, 14);
      ctx.fillStyle = '#404040';
      ctx.fillRect(chx+6, chy, 1, 14);
      ctx.fillStyle = '#282828';
      ctx.fillRect(chx, chy+4,  7, 1);
      ctx.fillRect(chx, chy+9,  7, 1);
      ctx.fillStyle = '#282828';
      ctx.fillRect(chx+3, chy,   1, 4);
      ctx.fillRect(chx+1, chy+5, 1, 4);
      ctx.fillRect(chx+5, chy+5, 1, 4);
      ctx.fillRect(chx+3, chy+10, 1, 4);
      ctx.fillStyle = '#686868';
      ctx.fillRect(chx+1, chy+1,  5, 1);
      ctx.fillRect(chx+1, chy+5,  2, 1);
      ctx.fillRect(chx+2, chy+10, 2, 1);

    } else if (ent.type === 'tree') {
      drawTree(ctx, Math.round(ent.x) - cam.rx, Math.round(ent.y) - cam.ry, ent.data.variant);
    } else if (ent.type === 'statue') {
      drawStatue(ctx, Math.round(ent.x) - cam.rx, Math.round(ent.y) - cam.ry);
    } else if (ent.type === 'squirrel') {
      drawSquirrel(ctx, Math.round(ent.x) - cam.rx, Math.round(ent.y) - cam.ry,
                   ent.data.dir, ent.data.state, state.frameCount);
    } else if (ent.type === 'bird') {
      drawBird(ctx, Math.round(ent.x) - cam.rx, Math.round(ent.y) - cam.ry,
               ent.data.dir, ent.data.state, state.frameCount);
    } else if (ent.type === 'fish') {
      drawFish(ctx, Math.round(ent.x) - cam.rx, Math.round(ent.y) - cam.ry,
               ent.data.dir, ent.data.col, state.frameCount);
    } else if (ent.type === 'bullet') {
      ctx.fillStyle = '#ffff66';
      ctx.fillRect(Math.round(ent.x) - cam.rx, Math.round(ent.y) - cam.ry, ent.w, ent.h);
    } else if (ent.type === 'coin') {
      const ex = Math.round(ent.x) - cam.rx;
      const ey = Math.round(ent.y) - cam.ry;
      ctx.fillStyle = '#3a2000';
      ctx.fillRect(ex+1, ey-1, 4, 1);
      ctx.fillRect(ex,   ey,   1, 1);
      ctx.fillRect(ex+5, ey,   1, 1);
      ctx.fillRect(ex-1, ey+1, 1, 4);
      ctx.fillRect(ex+6, ey+1, 1, 4);
      ctx.fillRect(ex,   ey+5, 1, 1);
      ctx.fillRect(ex+5, ey+5, 1, 1);
      ctx.fillRect(ex+1, ey+6, 4, 1);
      ctx.fillStyle = '#cc9900';
      ctx.fillRect(ex + 1, ey,     4, 6);
      ctx.fillRect(ex,     ey + 1, 6, 4);
      ctx.fillStyle = '#ffdd00';
      ctx.fillRect(ex + 2, ey + 1, 2, 4);
      ctx.fillRect(ex + 1, ey + 1, 1, 2);
      ctx.fillStyle = '#ffff88';
      ctx.fillRect(ex + 1, ey + 1, 2, 1);
    } else if (ent.type === 'bigcoin') {
      const ex = Math.round(ent.x) - cam.rx;
      const ey = Math.round(ent.y) - cam.ry;
      ctx.fillStyle = '#3a2000';
      ctx.fillRect(ex+2, ey-1, 4, 1);
      ctx.fillRect(ex+1, ey,   1, 1);
      ctx.fillRect(ex+6, ey,   1, 1);
      ctx.fillRect(ex,   ey+1, 1, 1);
      ctx.fillRect(ex+7, ey+1, 1, 1);
      ctx.fillRect(ex-1, ey+2, 1, 4);
      ctx.fillRect(ex+8, ey+2, 1, 4);
      ctx.fillRect(ex,   ey+6, 1, 1);
      ctx.fillRect(ex+7, ey+6, 1, 1);
      ctx.fillRect(ex+1, ey+7, 1, 1);
      ctx.fillRect(ex+6, ey+7, 1, 1);
      ctx.fillRect(ex+2, ey+8, 4, 1);
      ctx.fillStyle = '#cc7700';
      ctx.fillRect(ex + 2, ey,     4, 8);
      ctx.fillRect(ex,     ey + 2, 8, 4);
      ctx.fillStyle = '#ffaa00';
      ctx.fillRect(ex + 1, ey + 1, 6, 6);
      ctx.fillStyle = '#ffdd55';
      ctx.fillRect(ex + 3, ey + 1, 2, 6);
      ctx.fillRect(ex + 1, ey + 1, 2, 3);
      ctx.fillStyle = '#ffff99';
      ctx.fillRect(ex + 1, ey + 1, 3, 2);
    }
  }
}

export function drawSignDialog(ctx, title, lines, titleCol) {
  const contentW = Math.max(pixelTextW(title), ...lines.map(l => pixelTextW(l))) + 14;
  const boxH = 13 + lines.length * 8;
  const bx = Math.round((C.W - contentW) / 2);
  const by = C.H - boxH - 6;
  ctx.fillStyle = 'rgba(6,3,0,0.9)';
  ctx.fillRect(bx, by, contentW, boxH);
  ctx.fillStyle = '#5a3010';
  ctx.fillRect(bx, by, contentW, 1);
  ctx.fillRect(bx, by + boxH - 1, contentW, 1);
  ctx.fillRect(bx, by + 1, 1, boxH - 2);
  ctx.fillRect(bx + contentW - 1, by + 1, 1, boxH - 2);
  pixelText(ctx, title, bx + 7, by + 4, titleCol);
  for (let i = 0; i < lines.length; i++) {
    pixelText(ctx, lines[i], bx + 7, by + 12 + i * 8, '#cccccc');
  }
}

function renderDebug(ctx, state, fps) {
  const cam = state.camera;
  const p = state.player;

  ctx.strokeStyle = 'rgba(255,255,255,0.15)';
  ctx.lineWidth = 0.5;
  const startTX = Math.floor(cam.rx / C.TW);
  const startTY = Math.floor(cam.ry / C.TH);
  for (let tx = startTX; tx <= startTX + C.W / C.TW + 1; tx++) {
    const x = tx * C.TW - cam.rx;
    ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, C.H); ctx.stroke();
  }
  for (let ty = startTY; ty <= startTY + C.H / C.TH + 1; ty++) {
    const y = ty * C.TH - cam.ry;
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(C.W, y); ctx.stroke();
  }

  ctx.strokeStyle = '#00ff00';
  ctx.lineWidth = 0.5;
  ctx.strokeRect(Math.round(p.x) - cam.rx, Math.round(p.y) - cam.ry, p.w, p.h);
  for (const ent of state.entities) {
    ctx.strokeStyle = '#ff8800';
    ctx.strokeRect(Math.round(ent.x) - cam.rx, Math.round(ent.y) - cam.ry, ent.w, ent.h);
  }

  pixelText(ctx, `FPS:${fps} VX:${p.vx.toFixed(1)} VY:${p.vy.toFixed(1)}`, 3, 3, '#ffff00');
  pixelText(ctx, `X:${Math.round(p.x)} Y:${Math.round(p.y)} GND:${p.onGround?1:0}`, 3, 10, '#ffff00');
}

const GLYPH = {
  ' ':[0,0,0,0,0],'!':[4,4,4,0,4],'#':[10,31,10,31,10],
  '(':[6,8,8,8,6],')':[12,2,2,2,12],',':[0,0,0,4,8],
  '-':[0,0,14,0,0],'.':[0,0,0,0,4],'/':[1,2,4,8,16],
  ':':[0,4,0,4,0],'=':[0,14,0,14,0],'?':[14,1,6,0,4],
  '[':[14,8,8,8,14],']':[14,2,2,2,14],'^':[4,10,17,0,0],
  '●':[0,14,14,14,0],
  '0':[14,17,17,17,14],'1':[4,12,4,4,14],'2':[30,1,14,16,31],
  '3':[30,1,14,1,30], '4':[18,18,31,2,2], '5':[31,16,30,1,30],
  '6':[15,16,30,17,14],'7':[31,1,2,4,4],  '8':[14,17,14,17,14],
  '9':[14,17,15,1,30],
  'A':[14,17,31,17,17],'B':[30,17,30,17,30],'C':[15,16,16,16,15],
  'D':[30,17,17,17,30],'E':[31,16,30,16,31],'F':[31,16,30,16,16],
  'G':[15,16,19,17,15],'H':[17,17,31,17,17],'I':[14,4,4,4,14],
  'J':[7,2,2,18,12],  'K':[17,18,28,18,17],'L':[16,16,16,16,31],
  'M':[17,27,21,17,17],'N':[17,25,21,19,17],'O':[14,17,17,17,14],
  'P':[30,17,30,16,16],'Q':[14,17,17,19,15],'R':[30,17,30,18,17],
  'S':[15,16,14,1,30], 'T':[31,4,4,4,4],   'U':[17,17,17,17,14],
  'V':[17,17,17,10,4], 'W':[17,17,21,27,17],'X':[17,10,4,10,17],
  'Y':[17,17,10,4,4],  'Z':[31,2,4,8,31],
};

export function pixelText(ctx, text, x, y, col, sc = 1) {
  ctx.fillStyle = col;
  let cx = x;
  for (const ch of String(text).toUpperCase()) {
    const g = GLYPH[ch];
    if (g) for (let r = 0; r < 5; r++) for (let c = 0; c < 5; c++)
      if (g[r] & (16 >> c)) ctx.fillRect(cx + c * sc, y + r * sc, sc, sc);
    cx += 6 * sc;
  }
}
export function pixelTextW(text, sc = 1) { return String(text).length * 6 * sc; }

const CLOUD_SHAPES = [
  [[1,0,2,1],[0,1,4,2]],
  [[0,0,1,1],[3,0,1,1],[0,1,4,2]],
  [[1,0,2,1],[5,0,2,1],[0,1,8,2]],
  [[2,0,3,1],[1,1,5,1],[0,2,7,2]],
  [[1,0,2,1],[4,0,3,1],[8,0,1,1],[0,1,10,2]],
  [[0,0,1,1],[2,0,3,1],[6,0,2,1],[0,1,9,2]],
];
const CLOUD_WIDTHS = [4, 4, 8, 7, 10, 9];

function drawBlockCloud(ctx, x, y, tmpl, bs) {
  for (const [rx, ry, rw, rh] of CLOUD_SHAPES[tmpl]) {
    ctx.fillRect(Math.round(x + rx * bs), Math.round(y + ry * bs), rw * bs, rh * bs);
  }
}

export function renderForegroundClouds(ctx, t, cloudBase = 0) {
  const defs = [
    { speed: 0.20, yf: 0.09, tmpl: 2, bs: 14, off: 0.00 },
    { speed: 0.14, yf: 0.40, tmpl: 4, bs: 18, off: 0.55 },
    { speed: 0.27, yf: 0.06, tmpl: 0, bs: 10, off: 0.30 },
    { speed: 0.17, yf: 0.60, tmpl: 5, bs: 16, off: 0.78 },
    { speed: 0.22, yf: 0.26, tmpl: 3, bs: 12, off: 0.12 },
    { speed: 0.11, yf: 0.48, tmpl: 1, bs: 20, off: 0.65 },
  ];
  ctx.fillStyle = '#ddeeff';
  ctx.globalAlpha = 0.20;
  for (const d of defs) {
    const sy = C.H * d.yf + cloudBase;
    if (sy < -20 || sy > C.H + 20) continue;
    const cw = CLOUD_WIDTHS[d.tmpl] * d.bs;
    const span = C.W + cw;
    const x = C.W - (t * d.speed + d.off * span) % span;
    drawBlockCloud(ctx, x, sy, d.tmpl, d.bs);
  }
  ctx.globalAlpha = 1;
}

function renderClouds(ctx, vw, vh, t, grassFac = 1) {
  const invZ = vw / C.W;
  const defs = [
    { speed: 0.07, yf: 0.08, tmpl: 0, bs: 4, off: 0.00 },
    { speed: 0.04, yf: 0.22, tmpl: 2, bs: 6, off: 0.38 },
    { speed: 0.11, yf: 0.05, tmpl: 1, bs: 3, off: 0.63 },
    { speed: 0.05, yf: 0.30, tmpl: 4, bs: 5, off: 0.82 },
    { speed: 0.09, yf: 0.14, tmpl: 3, bs: 5, off: 0.51 },
    { speed: 0.06, yf: 0.24, tmpl: 5, bs: 4, off: 0.19 },
    { speed: 0.08, yf: 0.10, tmpl: 0, bs: 3, off: 0.74 },
    { speed: 0.03, yf: 0.18, tmpl: 4, bs: 6, off: 0.44 },
  ];
  if (grassFac < 0.01) return;
  ctx.fillStyle = '#e8f4ff';
  for (const d of defs) {
    const cw = CLOUD_WIDTHS[d.tmpl] * d.bs;
    const span = C.W + cw;
    const xs = C.W - (t * d.speed + d.off * span) % span;
    ctx.globalAlpha = 0.42 * grassFac;
    drawBlockCloud(ctx, xs * invZ, C.H * d.yf * invZ, d.tmpl, d.bs * invZ);
  }
  ctx.globalAlpha = 1;
}

function zoneFactors(cam) {
  const ry = cam.ry;
  const c = x => Math.max(0, Math.min(1, x));
  const g = c((ry - 800) / 400);
  const i = c((400 - ry) / 400);
  const t = Math.max(0, 1 - Math.max(g, i));
  return { g, t, i };
}

function blendCol(grassHex, templeHex, iceHex, g, t, i) {
  const p = h => [parseInt(h.slice(1,3),16), parseInt(h.slice(3,5),16), parseInt(h.slice(5,7),16)];
  const [gr, gg, gb] = p(grassHex), [tr, tg, tb] = p(templeHex), [ir, ig, ib] = p(iceHex);
  return `rgb(${Math.round(gr*g+tr*t+ir*i)},${Math.round(gg*g+tg*t+ig*i)},${Math.round(gb*g+tb*t+ib*i)})`;
}

function drawSweep(ctx, rx, parallax, vw, vh, invZ, color, baseFrac, waveFns, vertOff = 0) {
  const ox = rx * parallax;
  ctx.fillStyle = color;
  ctx.beginPath(); ctx.moveTo(0, vh);
  for (let xs = 0; xs <= C.W; xs += 2) {
    const wx = xs + ox;
    let sy = C.H * baseFrac + vertOff;
    for (const [fn, amp] of waveFns) sy += fn(wx) * amp;
    ctx.lineTo(xs * invZ, sy * invZ);
  }
  ctx.lineTo(vw, vh); ctx.closePath(); ctx.fill();
}

function drawPillars(ctx, rx, vw, vh, invZ, color, parallax, pillars, vertOff = 0) {
  ctx.fillStyle = color;
  const PAT = 800;
  const off = (rx * parallax) % PAT;
  for (const {x, w, hf} of pillars) {
    for (const d of [-PAT, 0, PAT]) {
      const sx = (x + d - off) * invZ;
      if (sx + w * invZ < 0 || sx > vw) continue;
      const ph = hf * C.H;
      const topY = (C.H - ph + vertOff) * invZ;
      ctx.fillRect(sx, topY, w * invZ, vh - topY + 10 * invZ);
      ctx.fillRect(sx - 2*invZ, topY - 3*invZ, (w + 4) * invZ, 3 * invZ);
    }
  }
}

const STARS = Array.from({length: 40}, (_, k) => ({
  x: (k * 97 + 31) % 800,
  yf: ((k * 53 + 11) % 60) / 100,
}));

const DAY_CYCLE = 21600; // 6 min at 60fps
const NIGHT_STARS = Array.from({length: 80}, (_, k) => ({
  x: (k * 137 + 73) % 800,
  y: ((k * 61 + 17) % 80) / 100,
  s: (k % 3 === 0) ? 2 : 1,
}));

function getDayPhase(fc) {
  return (fc % DAY_CYCLE) / DAY_CYCLE; // 0=midnight, 0.25=dawn, 0.5=noon, 0.75=dusk
}

function getDayBrightness(phase) {
  return (Math.cos(phase * Math.PI * 2 + Math.PI) + 1) / 2; // 0 at midnight, 1 at noon
}

function drawSun(ctx, sx, sy, r) {
  const grd = ctx.createRadialGradient(sx, sy, 0, sx, sy, r * 2.5);
  grd.addColorStop(0,   'rgba(255,240,160,0.9)');
  grd.addColorStop(0.3, 'rgba(255,200,60,0.5)');
  grd.addColorStop(1,   'rgba(255,160,0,0)');
  ctx.fillStyle = grd;
  ctx.fillRect(sx - r * 2.5, sy - r * 2.5, r * 5, r * 5);
  ctx.beginPath();
  ctx.arc(sx, sy, r, 0, Math.PI * 2);
  ctx.fillStyle = '#fff8c0';
  ctx.fill();
  ctx.beginPath();
  ctx.arc(sx, sy, r * 0.7, 0, Math.PI * 2);
  ctx.fillStyle = '#fffde8';
  ctx.fill();
}

function drawMoon(ctx, mx, my, r) {
  ctx.beginPath();
  ctx.arc(mx, my, r, 0, Math.PI * 2);
  ctx.fillStyle = '#c8ccd8';
  ctx.fill();
  // crescent shadow
  ctx.beginPath();
  ctx.arc(mx + r * 0.35, my, r * 0.85, 0, Math.PI * 2);
  ctx.fillStyle = '#0e0c2e';
  ctx.fill();
  // subtle glow
  const grd = ctx.createRadialGradient(mx, my, r * 0.5, mx, my, r * 2.2);
  grd.addColorStop(0,   'rgba(180,200,255,0.18)');
  grd.addColorStop(1,   'rgba(180,200,255,0)');
  ctx.fillStyle = grd;
  ctx.fillRect(mx - r * 2.2, my - r * 2.2, r * 4.4, r * 4.4);
}

function renderBackground(ctx, cam, vw, vh, phase) {
  const invZ = vw / C.W;
  const { g, t, i } = zoneFactors(cam);
  const rx = cam.rx;
  const ry = cam.ry;
  const sin = Math.sin, abs = Math.abs, max = Math.max;

  const ascent = Math.max(0, cam.spawnRy - ry);
  const vf0 = ascent * 0.010;
  const vf1 = ascent * 0.018;
  const vf2 = ascent * 0.026;

  const dayB = getDayBrightness(phase ?? 0.5);
  const nightA = Math.max(0, 1 - dayB * 2.5); // 1 at midnight, 0 from ~midday
  const sunAngle = (phase - 0.5) * Math.PI * 2;
  const moonAngle = sunAngle + Math.PI;
  const bodyR = Math.round(5 * invZ);

  // Draw celestial bodies (behind all parallax layers)
  if (g > 0.01 || i > 0.01) {
    const zoneA = g + i * 0.6;
    // Sun
    const sunVis = Math.max(0, Math.sin((phase - 0.25) * Math.PI * 2)); // 0 at midnight, 1 at noon
    if (sunVis > 0.01 && zoneA > 0.01) {
      const sunX = vw * 0.5 + Math.sin(sunAngle) * vw * 0.40;
      const sunY = vh * 0.50 - Math.cos(sunAngle) * vh * 0.46;
      ctx.globalAlpha = sunVis * zoneA;
      drawSun(ctx, sunX, sunY, bodyR * 1.6);
    }
    // Moon
    const moonVis = Math.max(0, nightA * 1.4 - 0.1);
    if (moonVis > 0.01 && zoneA > 0.01) {
      const moonX = vw * 0.5 + Math.sin(moonAngle) * vw * 0.40;
      const moonY = vh * 0.50 - Math.cos(moonAngle) * vh * 0.46;
      ctx.globalAlpha = Math.min(1, moonVis) * zoneA;
      drawMoon(ctx, moonX, moonY, bodyR * 1.4);
    }
    ctx.globalAlpha = 1;
  }

  if (g > 0.01) {
    // Night stars in outdoor zone
    if (nightA > 0.02) {
      const starOff2 = (rx * 0.02) % 800;
      ctx.fillStyle = '#e8eeff';
      ctx.globalAlpha = nightA * g;
      for (const {x, y, s} of NIGHT_STARS) {
        const sx = ((x - starOff2) % 800 + 800) % 800 * invZ;
        const sy = (y * vh * 0.55 + vf0) * invZ;
        ctx.fillRect(sx, sy, s * invZ, s * invZ);
      }
    }
    ctx.globalAlpha = g;
    drawSweep(ctx, rx, 0.10, vw, vh, invZ, '#1e3358', 0.55,
      [[w => sin(w*0.006), -35], [w => sin(w*0.011), -20], [w => sin(w*0.029), -10]], vf0);
    drawSweep(ctx, rx, 0.25, vw, vh, invZ, '#1a4a22', 0.70,
      [[w => max(0,sin(w*0.05)), -28], [w => max(0,sin(w*0.09)), -16], [w => max(0,sin(w*0.17)), -9]], vf1);
    drawSweep(ctx, rx, 0.45, vw, vh, invZ, '#2a5c1e', 0.80,
      [[w => max(0,sin(w*0.08)), -18], [w => max(0,sin(w*0.13)), -12], [w => max(0,sin(w*0.23)), -7]], vf2);
  }

  if (t > 0.01) {
    ctx.globalAlpha = t;
    ctx.fillStyle = '#ffffff';
    const starOff = (rx * 0.04) % 800;
    for (const {x, yf} of STARS) {
      const sx = ((x - starOff) % 800 + 800) % 800 * invZ;
      ctx.fillRect(sx, (yf * C.H + vf0) * invZ, invZ, invZ);
    }
    drawPillars(ctx, rx, vw, vh, invZ, '#1a1030', 0.12, [
      {x:50,w:22,hf:0.62},{x:140,w:18,hf:0.48},{x:240,w:26,hf:0.70},
      {x:350,w:20,hf:0.52},{x:450,w:16,hf:0.60},{x:550,w:24,hf:0.74},
      {x:650,w:19,hf:0.50},{x:740,w:22,hf:0.57},
    ], vf0);
    drawPillars(ctx, rx, vw, vh, invZ, '#241840', 0.30, [
      {x:40,w:16,hf:0.44},{x:115,w:14,hf:0.34},{x:195,w:18,hf:0.50},
      {x:275,w:15,hf:0.30},{x:365,w:17,hf:0.42},{x:455,w:16,hf:0.37},
      {x:545,w:19,hf:0.48},{x:645,w:14,hf:0.32},{x:725,w:16,hf:0.45},
    ], vf1);
  }

  if (i > 0.01) {
    ctx.globalAlpha = i;
    drawSweep(ctx, rx, 0.10, vw, vh, invZ, '#7aaec8', 0.52,
      [[w => -abs(sin(w*0.008)), -40], [w => -abs(sin(w*0.015)), -22], [w => -abs(sin(w*0.035)), -12]], vf0);
    drawSweep(ctx, rx, 0.10, vw, vh, invZ, '#d8eef8', 0.62,
      [[w => -abs(sin(w*0.008)), -28], [w => -abs(sin(w*0.015)), -12], [w => -abs(sin(w*0.035)), -6]], vf0);
    drawSweep(ctx, rx, 0.35, vw, vh, invZ, '#5888a8', 0.72,
      [[w => -abs(sin(w*0.025)), -28], [w => -abs(sin(w*0.045)), -16], [w => -abs(sin(w*0.075)), -9]], vf1);
  }

  ctx.globalAlpha = 1;
}

function renderShadows(ctx, state) {
  const cam = state.camera;
  const tiles = state.level.tiles;
  const levelH = tileH(tiles);

  function dropShadow(wx, wy, ww, wh) {
    const cx = Math.floor((wx + ww / 2) / C.TW);
    const startTY = Math.ceil((wy + wh) / C.TH);
    let groundY = null;
    for (let ty = startTY; ty < levelH; ty++) {
      const t = tileAt(tiles, cx, ty);
      if (t === C.TILE.SOLID || t === C.TILE.DIRT || t === C.TILE.CONCRETE || t === C.TILE.MOSSY || t === C.TILE.ONE_WAY) {
        groundY = ty * C.TH;
        break;
      }
    }
    if (groundY === null) return;
    const dist = groundY - (wy + wh);
    if (dist < 0 || dist > 40) return;
    const t = 1 - dist / 40;
    const sw = Math.max(2, Math.round(ww * (0.3 + 0.7 * t)));
    ctx.globalAlpha = 0.45 * t;
    ctx.fillRect(
      Math.round(wx - cam.rx + (ww - sw) / 2),
      groundY - cam.ry,
      sw, 1
    );
  }

  ctx.fillStyle = '#000000';
  const p = state.player;
  dropShadow(p.x, p.y, p.w, p.h);
  for (const ent of state.entities) dropShadow(ent.x, ent.y, ent.w, ent.h);
  ctx.globalAlpha = 1;
}

function drawHeart(ctx, x, y, filled) {
  ctx.fillStyle = filled ? '#ff3344' : '#661122';
  ctx.fillRect(x+1, y,   2, 1); ctx.fillRect(x+4, y,   2, 1);
  ctx.fillRect(x,   y+1, 7, 2);
  ctx.fillRect(x+1, y+3, 5, 1);
  ctx.fillRect(x+2, y+4, 3, 1);
  ctx.fillRect(x+3, y+5, 1, 1);
  if (filled) {
    ctx.fillStyle = '#ff8899';
    ctx.fillRect(x+1, y,   1, 1); ctx.fillRect(x+4, y,   1, 1);
    ctx.fillRect(x,   y+1, 2, 1);
  }
}

function drawCoinHUD(ctx, x, y) {
  ctx.fillStyle = '#c89020';
  ctx.fillRect(x+1, y,   3, 1);
  ctx.fillRect(x,   y+1, 5, 3);
  ctx.fillRect(x+1, y+4, 3, 1);
  ctx.fillStyle = '#ffdd44';
  ctx.fillRect(x+1, y+1, 1, 1);
  ctx.fillRect(x+2, y,   1, 1);
}

function drawGemHUD(ctx, x, y) {
  ctx.fillStyle = '#22cc88';
  ctx.fillRect(x+2, y,   1, 1);
  ctx.fillRect(x+1, y+1, 3, 1);
  ctx.fillRect(x,   y+2, 5, 1);
  ctx.fillRect(x+1, y+3, 3, 1);
  ctx.fillRect(x+2, y+4, 1, 1);
  ctx.fillStyle = '#88ffcc';
  ctx.fillRect(x+2, y,   1, 1);
  ctx.fillRect(x+1, y+1, 1, 1);
}

function renderLighting(wCtx, state, vw, vh, phase) {
  const cam = state.camera;
  const { g: zg, t: zt, i: zi } = zoneFactors(cam);
  const dayB = getDayBrightness(phase ?? 0.5);
  const nightDark = Math.pow(Math.max(0, 1 - dayB * 1.4), 1.8) * 0.58 * zg;
  const ambientDark = Math.min(0.72, Math.max(0, zg * 0.32 + zt * 0.22 + zi * 0.14 + nightDark));

  const startTX = Math.floor(cam.rx / C.TW);
  const startTY = Math.floor(cam.ry / C.TH);
  const endTX   = Math.ceil((cam.rx + C.W) / C.TW);
  const endTY   = Math.ceil((cam.ry + C.H) / C.TH);
  const torches = [];
  for (let ty = startTY; ty <= endTY; ty++) {
    for (let tx = startTX; tx <= endTX; tx++) {
      if (tileAt(state.level.tiles, tx, ty) === C.TILE.TORCH) {
        torches.push({
          sx: tx * C.TW - cam.rx + C.TW * 0.5,
          sy: ty * C.TH - cam.ry - 1,
        });
      }
    }
  }

  const fc = state.frameCount;
  const flicker = Math.sin(fc * 0.17) * 2.5 + Math.sin(fc * 0.29) * 1.5;

  if (ambientDark > 0.02) {
    if (lightCanvas.width !== vw || lightCanvas.height !== vh) {
      lightCanvas.width = vw;
      lightCanvas.height = vh;
    }
    lightCtx.clearRect(0, 0, vw, vh);
    lightCtx.globalCompositeOperation = 'source-over';
    lightCtx.fillStyle = `rgba(5,0,22,${ambientDark.toFixed(3)})`;
    lightCtx.fillRect(0, 0, vw, vh);

    if (torches.length > 0) {
      lightCtx.globalCompositeOperation = 'destination-out';
      for (const { sx, sy } of torches) {
        const r = 54 + flicker;
        const g = lightCtx.createRadialGradient(sx, sy, 0, sx, sy, r);
        g.addColorStop(0,    'rgba(0,0,0,1)');
        g.addColorStop(0.45, 'rgba(0,0,0,0.75)');
        g.addColorStop(0.75, 'rgba(0,0,0,0.3)');
        g.addColorStop(1,    'rgba(0,0,0,0)');
        lightCtx.fillStyle = g;
        lightCtx.fillRect(sx - r - 2, sy - r - 2, r * 2 + 4, r * 2 + 4);
      }
      lightCtx.globalCompositeOperation = 'source-over';
    }

    wCtx.drawImage(lightCanvas, 0, 0);
  }

  if (torches.length > 0) {
    const glowAlpha = 0.07 + ambientDark * 0.15;
    wCtx.globalCompositeOperation = 'lighter';
    wCtx.globalAlpha = glowAlpha;
    for (const { sx, sy } of torches) {
      const r = 46 + flicker;
      const g = wCtx.createRadialGradient(sx, sy, 0, sx, sy, r);
      g.addColorStop(0,   'rgba(255,180,50,1)');
      g.addColorStop(0.4, 'rgba(255,110,15,0.5)');
      g.addColorStop(1,   'rgba(200,60,0,0)');
      wCtx.fillStyle = g;
      wCtx.fillRect(sx - r - 2, sy - r - 2, r * 2 + 4, r * 2 + 4);
    }
    wCtx.globalCompositeOperation = 'source-over';
    wCtx.globalAlpha = 1;
  }
}

export function render(ctx, state, tileset, fps) {
  if (state.caveRoom.active) {
    ctx.clearRect(0, 0, C.W, C.H);
    renderCaveRoom(ctx, state);
    if (state.transition.phase) {
      const { frames, total } = state.transition;
      const mid = total / 2;
      const alpha = frames < mid ? frames / mid : 1 - (frames - mid) / mid;
      ctx.globalAlpha = Math.min(1, alpha);
      ctx.fillStyle = '#000';
      ctx.fillRect(0, 0, C.W, C.H);
      ctx.globalAlpha = 1;
    }
    return;
  }
  if (state.shopRoom.active) {
    ctx.clearRect(0, 0, C.W, C.H);
    renderShopRoom(ctx, state);
    return;
  }

  const zoom = state.camera.zoom;
  const vw = Math.round(C.W / zoom);
  const vh = Math.round(C.H / zoom);

  if (worldCanvas.width !== vw || worldCanvas.height !== vh) {
    worldCanvas.width = vw;
    worldCanvas.height = vh;
    worldCtx.imageSmoothingEnabled = false;
  }

  const { g: zg, t: zt, i: zi } = zoneFactors(state.camera);
  const _dayPhase = getDayPhase(state.frameCount);
  const _dayB = getDayBrightness(_dayPhase);
  const _gh = 4 * _dayB * (1 - _dayB); // golden hour, peaks at dawn/dusk

  // Night sky base (always drawn)
  const nightSky = worldCtx.createLinearGradient(0, 0, 0, vh);
  nightSky.addColorStop(0,   blendCol('#080618', '#080618', '#0a1028', zg, zt, zi));
  nightSky.addColorStop(0.5, blendCol('#0e0c2e', '#0e0c2e', '#101828', zg, zt, zi));
  nightSky.addColorStop(1,   blendCol('#181040', '#181040', '#141832', zg, zt, zi));
  worldCtx.fillStyle = nightSky;
  worldCtx.fillRect(0, 0, vw, vh);

  // Day sky overlay, fades in with dayBrightness
  if (_dayB > 0.01) {
    worldCtx.globalAlpha = _dayB * 0.92;
    const daySky = worldCtx.createLinearGradient(0, 0, 0, vh);
    daySky.addColorStop(0,   blendCol('#1a4fa0', '#080618', '#6898b8', zg, zt, zi));
    daySky.addColorStop(0.5, blendCol('#3a7ac0', '#0e0c2e', '#90bcd8', zg, zt, zi));
    daySky.addColorStop(1,   blendCol('#80cce0', '#181040', '#c8e8f8', zg, zt, zi));
    worldCtx.fillStyle = daySky;
    worldCtx.fillRect(0, 0, vw, vh);
    worldCtx.globalAlpha = 1;
  }

  // Golden hour tint at dawn and dusk
  if (_gh > 0.05 && zg > 0.05) {
    worldCtx.globalAlpha = _gh * 0.38 * zg;
    const ghGrad = worldCtx.createLinearGradient(0, vh * 0.3, 0, vh);
    ghGrad.addColorStop(0, 'rgba(255,140,30,0)');
    ghGrad.addColorStop(1, 'rgba(255,80,10,1)');
    worldCtx.fillStyle = ghGrad;
    worldCtx.fillRect(0, vh * 0.3, vw, vh * 0.7);
    worldCtx.globalAlpha = 1;
  }

  renderBackground(worldCtx, state.camera, vw, vh, _dayPhase);
  renderClouds(worldCtx, vw, vh, state.frameCount, zg);
  renderGoalGlow(worldCtx, state);
  renderTiles(worldCtx, state, tileset);
  renderWaterfallFX(worldCtx, state);
  renderWaterSurface(worldCtx, state);
  renderShadows(worldCtx, state);
  renderEntities(worldCtx, state, 0);
  renderGrass(worldCtx, state);
  renderEntities(worldCtx, state, 1);
  renderParticles(worldCtx, state);
  renderPlayer(worldCtx, state);
  renderLighting(worldCtx, state, vw, vh, _dayPhase);
  if (state.debug) renderDebug(worldCtx, state, fps);

  ctx.imageSmoothingEnabled = false;
  const shk = state.camera.shake;
  const shkX = shk > 0 ? Math.round((Math.random() * 2 - 1) * shk) : 0;
  const shkY = shk > 0 ? Math.round((Math.random() * 2 - 1) * shk) : 0;
  ctx.drawImage(worldCanvas, shkX, shkY, C.W, C.H);

  uiCtx.clearRect(0, 0, C.W, C.H);

  {
    const _ascent = state.camera.spawnRy - state.camera.ry;
    const BAND_H = 80, LAYER_START = 1000, LAYER_END = 3000;
    const rng = n => { const x = Math.sin(n * 127.1) * 43758.5453; return x - Math.floor(x); };
    const firstBand = Math.ceil(LAYER_START / BAND_H);
    const lastBand  = Math.floor(LAYER_END  / BAND_H);
    cloudCtx.clearRect(0, 0, C.W, C.H);
    for (let b = firstBand; b <= lastBand; b++) {
      if (rng(b) < 0.40) continue;
      const altitude = b * BAND_H + (rng(b + 0.3) - 0.5) * BAND_H;
      const sy = _ascent - altitude + C.H * 0.5;
      if (sy < -80 || sy > C.H + 80) continue;
      const tmpl = Math.floor(rng(b + 0.1) * 6);
      const bs   = Math.round(9  + rng(b + 0.2) * 12);
      const spd  = 0.07 + rng(b + 0.4) * 0.16;
      const cw   = CLOUD_WIDTHS[tmpl] * bs;
      const x    = C.W - (state.frameCount * spd + rng(b + 0.5) * (C.W + cw)) % (C.W + cw);
      cloudCtx.fillStyle = '#ddeeff';
      cloudCtx.globalAlpha = 0.13 + rng(b + 0.6) * 0.12;
      drawBlockCloud(cloudCtx, x, sy, tmpl, bs);
    }
    cloudCtx.globalAlpha = 1;
    const FADE = 50;
    cloudCtx.globalCompositeOperation = 'destination-out';
    const topGrad = cloudCtx.createLinearGradient(0, 0, 0, FADE);
    topGrad.addColorStop(0, 'rgba(0,0,0,1)');
    topGrad.addColorStop(1, 'rgba(0,0,0,0)');
    cloudCtx.fillStyle = topGrad;
    cloudCtx.fillRect(0, 0, C.W, FADE);
    const botGrad = cloudCtx.createLinearGradient(0, C.H - FADE, 0, C.H);
    botGrad.addColorStop(0, 'rgba(0,0,0,0)');
    botGrad.addColorStop(1, 'rgba(0,0,0,1)');
    cloudCtx.fillStyle = botGrad;
    cloudCtx.fillRect(0, C.H - FADE, C.W, FADE);
    cloudCtx.globalCompositeOperation = 'source-over';
    uiCtx.drawImage(cloudCanvas, 0, 0);
  }

  if (!state.editor.active) {
    const p = state.player;
    const cam = state.camera;

    uiCtx.fillStyle = 'rgba(0,0,0,0.45)';
    uiCtx.fillRect(2, 2, p.maxHealth * 9 + 1, 9);
    for (let i = 0; i < p.maxHealth; i++) {
      drawHeart(uiCtx, 4 + i * 9, 3, i < p.health);
    }

    const BAR_X = C.W - 6;
    const barY = 4, barH = C.H - 8;
    const progress = cam.spawnRy > 0
      ? Math.max(0, Math.min(1, (cam.spawnRy - cam.ry) / cam.spawnRy))
      : 0;
    uiCtx.fillStyle = 'rgba(0,0,0,0.45)';
    uiCtx.fillRect(BAR_X, barY, 4, barH);
    const fillH = Math.round(barH * progress);
    if (fillH > 0) {
      const barGrad = uiCtx.createLinearGradient(0, barY + barH - fillH, 0, barY + barH);
      barGrad.addColorStop(0, '#44ffaa');
      barGrad.addColorStop(1, '#22cc88');
      uiCtx.fillStyle = barGrad;
      uiCtx.fillRect(BAR_X + 1, barY + barH - fillH, 2, fillH);
    }
    uiCtx.fillStyle = '#ffffff';
    uiCtx.fillRect(BAR_X, barY, 4, 1);

    const coinStr = state.score.toString();
    const gemStr  = state.gems.toString();
    const coinTW = pixelTextW(coinStr, 1);
    const gemTW  = pixelTextW(gemStr,  1);
    const blockW = Math.max(coinTW, gemTW) + 8;
    const blockX = BAR_X - 3 - blockW;
    uiCtx.fillStyle = 'rgba(0,0,0,0.45)';
    uiCtx.fillRect(blockX - 2, 2, blockW + 4, 20);
    drawCoinHUD(uiCtx, blockX, 4);
    pixelText(uiCtx, coinStr, blockX + 8, 4, '#ffdd00', 1);
    drawGemHUD(uiCtx, blockX, 14);
    pixelText(uiCtx, gemStr,  blockX + 8, 14, '#44ffcc', 1);
  }

  if (state.zoneAnnounce && state.zoneAnnounce.frames > 0 && !state.editor.active) {
    const { name, frames } = state.zoneAnnounce;
    const TOTAL = 200, FADE_IN = 25, FADE_OUT = 50;
    let alpha;
    if (frames > TOTAL - FADE_IN) alpha = (TOTAL - frames) / FADE_IN;
    else if (frames < FADE_OUT) alpha = frames / FADE_OUT;
    else alpha = 1;
    const nameW = pixelTextW(name, 2);
    const subText = '- - -';
    const subW = pixelTextW(subText, 1);
    const cx = Math.round(C.W / 2 - nameW / 2);
    const sx = Math.round(C.W / 2 - subW / 2);
    const cy = Math.round(C.H * 0.30);
    uiCtx.globalAlpha = alpha * 0.65;
    uiCtx.fillStyle = '#000000';
    uiCtx.fillRect(cx - 10, cy - 8, nameW + 20, 22);
    uiCtx.globalAlpha = alpha;
    pixelText(uiCtx, subText, sx, cy - 6, '#888866', 1);
    pixelText(uiCtx, name, cx, cy + 1, '#f0e0a0', 2);
    pixelText(uiCtx, subText, sx, cy + 13, '#888866', 1);
    uiCtx.globalAlpha = 1;
  }

  if (!state.editor.active && state.player.won) {
    ctx.fillStyle = 'rgba(0,0,0,0.5)';
    ctx.fillRect(0, C.H / 2 - 26, C.W, 46);
    const winW = pixelTextW('YOU WIN!', 3);
    const subW = pixelTextW('PRESS JUMP TO RESTART', 2);
    pixelText(uiCtx, 'YOU WIN!', Math.round(C.W / 2 - winW / 2), C.H / 2 - 18, '#ffdd44', 3);
    pixelText(uiCtx, 'PRESS JUMP TO RESTART', Math.round(C.W / 2 - subW / 2), C.H / 2 + 8, '#aaaaaa', 2);
  }

  if (state.godMode && !state.editor.active) {
    const label = 'GOD MODE';
    const lw = pixelTextW(label, 2);
    const gx = Math.round((C.W - lw) / 2);
    uiCtx.fillStyle = 'rgba(0,0,0,0.55)';
    uiCtx.fillRect(gx - 4, 2, lw + 8, 13);
    pixelText(uiCtx, label, gx, 4, '#ffdd00', 2);
  }

  if (!state.editor.active && !state.shopRoom.active && !state.caveRoom.active && !state.transition.phase) {
    const p = state.player;
    for (const e of state.entities) {
      if (e.type === 'shop' && !e.dead &&
          p.x + p.w > e.x + 14 && p.x < e.x + 26 &&
          p.y + p.h > e.y + 27 && p.y < e.y + 45) {
        const hint = 'E - ENTER SHOP';
        const hw = pixelTextW(hint);
        const hx = Math.round(C.W / 2 - hw / 2);
        const hy = C.H - 14;
        uiCtx.fillStyle = 'rgba(0,0,0,0.7)';
        uiCtx.fillRect(hx - 3, hy - 2, hw + 6, 10);
        pixelText(uiCtx, hint, hx, hy, '#ffff88');
        break;
      }
    }
    {
      const pcx = p.x + p.w / 2, pcy = p.y + p.h / 2;
      const r = 3;
      const stx = Math.floor(p.x / C.TW), sty = Math.floor(p.y / C.TH);
      let foundSign = 0;
      outer: for (let dy2 = -r; dy2 <= r; dy2++) {
        for (let dx2 = -r; dx2 <= r; dx2++) {
          const ttx = stx + dx2, tty = sty + dy2;
          const tid = tileAt(state.level.tiles, ttx, tty);
          if (tid === C.TILE.SIGN_INST || tid === C.TILE.SIGN_SHOP) {
            const scx = ttx * C.TW + C.TW / 2, scy = tty * C.TH + C.TH / 2;
            if (Math.abs(pcx - scx) < C.TW * 3 && Math.abs(pcy - scy) < C.TH * 2) {
              foundSign = tid; break outer;
            }
          }
        }
      }
      if (foundSign === C.TILE.SIGN_SHOP) {
        drawSignDialog(uiCtx, 'MYSTERY SHOP', [
          'BUY UPGRADES WITH COINS!',
          'JUMP HIGHER  RUN FASTER',
          'WALK RIGHT INTO THE DOOR',
        ], '#ffdd44');
      } else if (foundSign === C.TILE.SIGN_INST) {
        drawSignDialog(uiCtx, 'HOW TO PLAY', [
          'ARROWS OR WASD: MOVE',
          'Z OR UP: JUMP',
          'X: SPRINT',
          'COLLECT COINS  REACH THE STAR',
        ], '#88aaff');
      }
    }
  }

  if (state.editor.active) renderEditor(ctx, state, tileset);

  if (state.transition.phase) {
    const { frames, total } = state.transition;
    const mid = total / 2;
    const alpha = frames < mid ? frames / mid : 1 - (frames - mid) / mid;
    ctx.globalAlpha = Math.min(1, alpha);
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, C.W, C.H);
    ctx.globalAlpha = 1;
  }
}
