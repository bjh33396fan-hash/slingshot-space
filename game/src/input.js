// ROLE: the controls. Keyboard (W/up thrust or drive, A/D or left/right turn, E or space scan or
// dig, L drop the rover or lift it off, M chart, P pause, Enter start) and touch or mouse (hold
// the left half to turn, the right half to thrust), read once a step into { turn, thrust, scan,
// land } plus one-shot presses.

const held = new Set();
const pressed = new Set();
let pointer = null;

const KEYMAP = {
  KeyW: 'thrust', ArrowUp: 'thrust',
  KeyA: 'left', ArrowLeft: 'left',
  KeyD: 'right', ArrowRight: 'right',
  KeyE: 'scan', Space: 'scan',
  KeyM: 'chart', KeyP: 'pause', Enter: 'start', Escape: 'pause', KeyL: 'land',
};

export function attachInput(target) {
  window.addEventListener('keydown', (event) => {
    const action = KEYMAP[event.code];
    if (action === undefined) return;
    event.preventDefault();
    if (!held.has(action)) pressed.add(action);
    held.add(action);
  });
  window.addEventListener('keyup', (event) => {
    const action = KEYMAP[event.code];
    if (action !== undefined) held.delete(action);
  });
  window.addEventListener('blur', () => held.clear());
  target.addEventListener('pointerdown', (event) => {
    pointer = { x: event.clientX / target.clientWidth };
    pressed.add('start');
  });
  target.addEventListener('pointermove', (event) => {
    if (pointer !== null) pointer.x = event.clientX / target.clientWidth;
  });
  window.addEventListener('pointerup', () => {
    pointer = null;
  });
}

/** The steering input for this step. */
export function readControls() {
  let turn = (held.has('right') ? 1 : 0) - (held.has('left') ? 1 : 0);
  let thrust = held.has('thrust');
  if (pointer !== null) {
    if (pointer.x < 0.5) turn = pointer.x < 0.25 ? -1 : 1;
    else thrust = true;
  }
  return { turn, thrust, scan: held.has('scan'), land: took('land') };
}

/** True once for each press of `action` since the last call. */
export function took(action) {
  const had = pressed.has(action);
  pressed.delete(action);
  return had;
}
