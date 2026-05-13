export const C = {
  TW: 8, TH: 8,
  W: 640, H: 360,
  MAP_W: 80,
  GRAVITY: 0.13,
  MAX_FALL: 3.5,
  JUMP_FORCE: -1.5,
  JUMP_HOLD: 0.20,
  JUMP_HOLD_FRAMES: 14,
  WALL_JUMP_FORCE: -2.8,
  WALK_SPEED: 0.8,
  SPRINT_SPEED: 1.7,
  NET_SWING_FRAMES: 55,
  WALL_SLIDE_SPEED: 0.7,
  WALL_JUMP_VX: 2.0,
  WALL_JUMP_LOCK: 10,
  COYOTE_FRAMES: 6,
  JUMP_BUFFER_FRAMES: 8,
  KEYS: {
    LEFT:   ['ArrowLeft',  'KeyA'],
    RIGHT:  ['ArrowRight', 'KeyD'],
    JUMP:   ['ArrowUp',    'KeyW', 'KeyZ'],
    ACTION: ['KeyX'],
    NET:    ['Space', 'KeyE'],
    DOWN:   ['ArrowDown', 'KeyS'],
    SPRINT: ['ShiftLeft', 'ShiftRight'],
    DEBUG:  ['Backquote'],
    GODMODE:['KeyG'],
    RESTART:['KeyR'],
    EDITOR: ['Tab'],
  },
  TILE: { EMPTY: 0, SOLID: 1, ONE_WAY: 2, SPIKE: 3, GOAL: 4, DIRT: 5, CONCRETE: 6, MOSSY: 7, VINE: 8, POLE: 9, HARDWOOD: 10, WATER: 11, WATERFALL: 12, SPIKE_DOWN: 13, SPIKE_LEFT: 14, SPIKE_RIGHT: 15, CAVE_BG: 16, CRUMBLE: 17, STONE_BG: 18, PILLAR: 19, TORCH: 20, SIGN_INST: 21, SIGN_SHOP: 22 },
};

export const PLAYER_COLORS = [
  { name: 'PURPLE', body: '#7733bb', hi: '#aa55ee', feet: '#4411aa' },
  { name: 'RED',    body: '#bb2222', hi: '#ee4444', feet: '#881111' },
  { name: 'BLUE',   body: '#2244bb', hi: '#4477ee', feet: '#112288' },
  { name: 'GREEN',  body: '#228833', hi: '#44bb55', feet: '#116622' },
  { name: 'YELLOW', body: '#bbaa00', hi: '#eecc22', feet: '#887800' },
];

export const MIRROR_X = 285;

export const SHOP_ITEMS = [
  { id: 'jump',  label: 'JUMP',  maxLevel: 3, costs: [5, 10, 18], standX: 186, rx: 186, floor: 'upper' },
  { id: 'speed', label: 'SPEED', maxLevel: 3, costs: [4,  8, 14], standX: 248, rx: 248, floor: 'upper' },
  { id: 'net',   label: 'NET',   maxLevel: 3, costs: [6, 12, 20], standX: 217, rx: 217, floor: 'lower' },
  { id: 'hat',   label: 'HAT',   maxLevel: 4, costs: [3,  4,  5, 6], standX: 102, rx: 102, floor: 'lower' },
];

export const WITCH_LINES = [
  '"WELCOME, LITTLE ONE..."',
  '"I HAVE WHAT YOU SEEK."',
  '"CHOOSE WISELY, TRAVELER."',
  '"DO NOT WASTE MY TIME."',
];
