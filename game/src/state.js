// state.js — the game's mutable state: timer, inventory, flags, and the
// stall counters that gate the hint button. Nothing here touches the DOM;
// render.js reads this state and input.js mutates it through these helpers.

import {
  TIME_LIMIT_SECONDS,
  HINT_UNLOCK_SECONDS,
  HINT_UNLOCK_WRONG_ATTEMPTS,
} from './config.js';

export function createState() {
  return {
    // 'title' | 'room' | 'won' | 'lost'
    screen: 'title',
    // seconds left on the 10:00 countdown; only ticks while screen === 'room'
    secondsLeft: TIME_LIMIT_SECONDS,
    // seconds spent inside the room (drives the hint unlock)
    secondsInRoom: 0,
    // inventory holds item ids: 'brassKey', 'tornNote', 'dialCard', 'magnifier'
    inventory: [],
    // which item (if any) the player has selected to use
    selectedItem: null,
    // puzzle progress
    drawerOpen: false,
    safeOpen: false,
    doorUnlocked: false,
    // stall tracking
    wrongAttempts: 0,
    hintIndex: 0,
    // the overlay currently open: null | 'map' | 'drawer' | 'safe' |
    // 'shelf' | 'clock' | 'door' | 'note' | 'card'
    overlay: null,
    muted: false,
    // set on a wrong code so the lock display shakes once; cleared on
    // the next digit press
    shakeDisplay: false,
    // seconds the win took, recorded when the door opens
    timeUsedSeconds: 0,
    // clues the player has actually found (shown on the win screen)
    cluesFound: [],
  };
}

// --- inventory -----------------------------------------------------------

export function hasItem(state, itemId) {
  return state.inventory.includes(itemId);
}

export function addItem(state, itemId) {
  if (!hasItem(state, itemId)) state.inventory.push(itemId);
}

export function noteClue(state, clue) {
  if (!state.cluesFound.includes(clue)) state.cluesFound.push(clue);
}

// --- timer ---------------------------------------------------------------

export function tickTimer(state) {
  if (state.screen !== 'room') return;
  state.secondsLeft -= 1;
  state.secondsInRoom += 1;
  if (state.secondsLeft <= 0) {
    state.secondsLeft = 0;
    state.screen = 'lost';
    state.overlay = null;
  }
}

export function formatClock(totalSeconds) {
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
}

// --- wrong attempts & hints ----------------------------------------------

export function registerWrongAttempt(state) {
  state.wrongAttempts += 1;
}

export function hintUnlocked(state) {
  return (
    state.secondsInRoom >= HINT_UNLOCK_SECONDS ||
    state.wrongAttempts >= HINT_UNLOCK_WRONG_ATTEMPTS
  );
}

export function nextHint(state) {
  if (!hintUnlocked(state)) return null;
  return state.hintIndex;
}
