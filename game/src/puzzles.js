// puzzles.js — the pure lock logic: the drawer combination, the safe
// keypad and the door's rotary dial. Each checker takes the player's entry
// and the game state and returns { ok, message }. No DOM here, so the
// rules can be play-tested on their own.

import {
  DRAWER_CODE,
  SAFE_CODE,
  DOOR_DIAL_SEQUENCE,
  MAP_CITIES,
} from './config.js';

// --- Drawer: 3-digit combination ----------------------------------------
// The code is the legend numbers in map-pin order, left to right.
export function mapCodeInPinOrder() {
  return [...MAP_CITIES]
    .sort((a, b) => a.pinX - b.pinX)
    .map((city) => String(city.number))
    .join('');
}

export function checkDrawerCode(entry) {
  if (entry.length !== 3) return { ok: false, message: 'The dial needs three numbers.' };
  if (entry === DRAWER_CODE) return { ok: true, message: 'Click — the drawer slides open.' };
  return { ok: false, message: 'A dull thunk. The drawer stays shut.' };
}

// --- Safe: 4-digit keypad ------------------------------------------------
// Clock hour, clock minute-tens, then the red-spined book numbers.
export function checkSafeCode(entry) {
  if (entry.length !== 4) return { ok: false, message: 'The keypad wants four digits.' };
  if (entry === SAFE_CODE) return { ok: true, message: 'The safe sighs open.' };
  return { ok: false, message: 'A dull thunk. The safe stays sealed.' };
}

// --- Door: rotary dial + brass key ---------------------------------------
// The dial turns are a sequence of (direction, value) steps. The player
// turns the dial one step at a time; each step is checked in order, and
// a wrong turn resets the sequence (the dial clicks back to the start).
export function createDialProgress() {
  return { step: 0, done: false };
}

export function dialStep(progress, dir, value) {
  if (progress.done) return { ok: true, message: 'The dial is already set.' };
  const expected = DOOR_DIAL_SEQUENCE[progress.step];
  if (!expected) return { ok: false, message: 'The dial will not turn further.' };
  if (dir === expected.dir && value === expected.value) {
    progress.step += 1;
    if (progress.step >= DOOR_DIAL_SEQUENCE.length) {
      progress.done = true;
      return { ok: true, message: 'The tumblers fall into place. The dial is set.' };
    }
    return { ok: true, message: `Click. Turn ${DOOR_DIAL_SEQUENCE[progress.step].dir === 'L' ? 'left' : 'right'} next.` };
  }
  progress.step = 0;
  return { ok: false, message: 'A dull thunk. The dial springs back to the start.' };
}

export function dialHintText() {
  return DOOR_DIAL_SEQUENCE.map((s) => `${s.dir} ${s.value}`).join(' — ');
}

// The door opens only when the dial is set AND the brass key is in the
// keyhole. The key must be in the inventory to be used.
export function canOpenDoor(state, dialProgress) {
  if (!dialProgress.done) return { ok: false, message: 'The dial is not set yet.' };
  if (!state.inventory.includes('brassKey')) return { ok: false, message: 'The keyhole is empty — you need a key.' };
  return { ok: true, message: 'The key turns. The door swings open.' };
}
