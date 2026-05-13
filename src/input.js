import { C } from './constants.js';

export function makeInput() {
  return { held: {}, pressed: {}, _down: new Set(), _pressed: new Set(),
           mouse: { x: 0, y: 0, clicked: false, _clicked: false, held: false, _held: false, rightHeld: false, _rightHeld: false, scroll: 0, _scroll: 0 } };
}

export function attachInput(input) {
  document.addEventListener('keydown', e => {
    if (!input._down.has(e.code)) input._pressed.add(e.code);
    input._down.add(e.code);
    e.preventDefault();
  });
  document.addEventListener('keyup', e => {
    input._down.delete(e.code);
  });
  const canvas = document.getElementById('screen');
  canvas.addEventListener('mousemove', e => {
    const r = canvas.getBoundingClientRect();
    input.mouse.x = (e.clientX - r.left) * (C.W / r.width);
    input.mouse.y = (e.clientY - r.top)  * (C.H / r.height);
  });
  canvas.addEventListener('mousedown', e => {
    if (e.button === 0) { input.mouse._clicked = true; input.mouse._held = true; }
    if (e.button === 2) input.mouse._rightHeld = true;
    e.preventDefault();
  });
  canvas.addEventListener('mouseup', e => {
    if (e.button === 0) input.mouse._held = false;
    if (e.button === 2) input.mouse._rightHeld = false;
  });
  canvas.addEventListener('contextmenu', e => e.preventDefault());
  canvas.addEventListener('wheel', e => { input.mouse._scroll += e.deltaY; e.preventDefault(); }, { passive: false });
}

export function pollInput(input) {
  for (const [action, codes] of Object.entries(C.KEYS)) {
    input.held[action]    = codes.some(c => input._down.has(c));
    input.pressed[action] = codes.some(c => input._pressed.has(c));
  }
  input._pressed.clear();
  input.mouse.clicked = input.mouse._clicked;
  input.mouse._clicked = false;
  input.mouse.held = input.mouse._held;
  input.mouse.rightHeld = input.mouse._rightHeld;
  input.mouse.scroll = input.mouse._scroll;
  input.mouse._scroll = 0;
}
