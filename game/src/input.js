// input.js — keyboard (and click) input for both players on one keyboard.
// One clear job: turn raw key events into per-player, per-frame input snapshots
// with edge-triggered presses (punchPressed / kickPressed / jumpPressed are true
// for exactly one frame). The game logic never touches the DOM keyboard directly.
const P1_KEYS = {
  left: 'KeyA',
  right: 'KeyD',
  jump: 'KeyW',
  block: 'KeyS',
  punch: 'KeyF',
  kick: 'KeyG',
};
const P2_KEYS = {
  left: 'ArrowLeft',
  right: 'ArrowRight',
  jump: 'ArrowUp',
  block: 'ArrowDown',
  punch: 'KeyK',
  kick: 'KeyL',
};

function emptyInput() {
  return {
    left: false,
    right: false,
    jump: false,
    block: false,
    punchPressed: false,
    kickPressed: false,
    jumpPressed: false,
  };
}

export function createInput() {
  const held = new Set();
  const pressed = new Set();
  const state = {
    onKeyDown(event) {
      if (event.repeat) return;
      held.add(event.code);
      pressed.add(event.code);
      // Arrow keys and space scroll the page; the arena keeps them.
      if (event.code.startsWith('Arrow') || event.code === 'Space') event.preventDefault();
    },
    onKeyUp(event) {
      held.delete(event.code);
    },
    // Build one frame's snapshot for a player from a key map, then clear edges.
    snapshotFor(keys) {
      const snap = emptyInput();
      snap.left = held.has(keys.left);
      snap.right = held.has(keys.right);
      snap.jump = held.has(keys.jump);
      snap.block = held.has(keys.block);
      snap.punchPressed = pressed.has(keys.punch);
      snap.kickPressed = pressed.has(keys.kick);
      snap.jumpPressed = pressed.has(keys.jump);
      return snap;
    },
    // Call once per frame after both snapshots are taken.
    endFrame() {
      pressed.clear();
    },
    isHeld(code) {
      return held.has(code);
    },
    wasPressed(code) {
      return pressed.has(code);
    },
  };
  return state;
}

export function playerInputs(input) {
  return [input.snapshotFor(P1_KEYS), input.snapshotFor(P2_KEYS)];
}

// Keys the shell (main.js) listens for outside the fight: R restarts, Enter/Space starts.
export const RESTART_KEY = 'KeyR';
export const START_KEYS = new Set(['Enter', 'Space']);
