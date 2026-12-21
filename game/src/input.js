// input.js — click and keyboard handling: hotspots, keypads, the dial,
// inventory use, hints and mute. It mutates the state through the helpers
// in state.js and puzzles.js, plays sounds, then asks main.js to re-render.

import {
  createState,
  addItem,
  hasItem,
  noteClue,
  registerWrongAttempt,
  hintUnlocked,
} from './state.js';
import { HINTS } from './config.js';
import {
  checkDrawerCode,
  checkSafeCode,
  createDialProgress,
  dialStep,
  canOpenDoor,
} from './puzzles.js';
import { sounds, primeAudio } from './audio.js';
import { hintTextFor } from './render.js';

// A fresh run's transient fields (entries, dial direction) live beside the
// state so state.js stays serialisable and small.
export function createRun() {
  return {
    state: createState(),
    drawerEntry: '',
    safeEntry: '',
    dialProgress: createDialProgress(),
    dialDir: null,
    message: 'Click something in the room to look closer.',
  };
}

export function buildHandlers(run, rerender) {
  const { state } = run;

  function say(text) {
    run.message = text;
    state.message = text;
  }

  function wrong(text) {
    registerWrongAttempt(state);
    state.shakeDisplay = true;
    if (!state.muted) sounds.thunk();
    say(text);
  }

  function openOverlay(kind) {
    primeAudio();
    state.overlay = kind;
    rerender();
  }

  const api = {
    onStart() {
      primeAudio();
      if (!state.muted) sounds.click();
      state.screen = 'room';
      state.overlay = null;
      say('The door clicks shut behind you. Ten minutes on the clock.');
      rerender();
    },

    onRestart() {
      // Mutate the existing state object in place: buildHandlers closed
      // over this object, so replacing it would leave every handler
      // writing to the stale one.
      const fresh = createState();
      Object.keys(run.state).forEach((key) => delete run.state[key]);
      Object.assign(run.state, fresh);
      run.drawerEntry = '';
      run.safeEntry = '';
      run.dialProgress = createDialProgress();
      run.dialDir = null;
      run.message = 'Click something in the room to look closer.';
      run.state.message = run.message;
      rerender();
    },

    onHotspot(kind) {
      primeAudio();
      if (!state.muted) sounds.click();
      if (kind === 'map') {
        noteClue(state, 'Three red pins on the map — Lisbon, Marrakech, Bergen.');
        openOverlay('map');
      } else if (kind === 'desk') openOverlay('drawer');
      else if (kind === 'safe') openOverlay('safe');
      else if (kind === 'shelf') {
        noteClue(state, 'Two red-spined books on the shelf.');
        openOverlay('shelf');
      } else if (kind === 'clock') {
        noteClue(state, 'The brass clock stopped at 7:40.');
        openOverlay('clock');
      } else if (kind === 'door') openOverlay('door');
    },

    onCloseOverlay() {
      state.overlay = null;
      rerender();
    },

    onTake(itemId) {
      primeAudio();
      addItem(state, itemId);
      if (!state.muted) sounds.pickup();
      const names = {
        brassKey: 'Brass key taken. It fits a keyhole somewhere.',
        tornNote: 'Torn note taken. Read it from your satchel.',
        dialCard: 'Dial card taken. Read it from your satchel.',
        magnifier: 'Magnifier taken. It might help you read something small.',
      };
      say(names[itemId] || 'Taken.');
      rerender();
    },

    onReadNote() {
      state.overlay = 'note';
      rerender();
    },

    onReadCard() {
      state.overlay = 'card';
      rerender();
    },

    onInventory(itemId) {
      primeAudio();
      if (itemId === 'tornNote') {
        state.overlay = 'note';
      } else if (itemId === 'dialCard') {
        state.overlay = 'card';
      } else if (itemId === 'magnifier') {
        say('The magnifier shows the map pins clearly — three red dots, no more.');
        state.overlay = null;
      } else if (itemId === 'brassKey') {
        say('A heavy brass key. It belongs in a keyhole — the door’s, most likely.');
        state.overlay = null;
      } else {
        state.selectedItem = state.selectedItem === itemId ? null : itemId;
      }
      if (!state.muted) sounds.click();
      rerender();
    },

    onDrawerDigit(digit) {
      primeAudio();
      state.shakeDisplay = false;
      if (!state.muted) sounds.key();
      run.drawerEntry += digit;
      state.drawerEntry = run.drawerEntry;
      if (run.drawerEntry.length === 3) {
        const result = checkDrawerCode(run.drawerEntry);
        if (result.ok) {
          state.drawerOpen = true;
          noteClue(state, 'The drawer code was 472 — Lisbon, Marrakech, Bergen.');
          if (!state.muted) sounds.unlock();
          say(result.message);
          run.drawerEntry = '';
          state.drawerEntry = '';
        } else {
          wrong(result.message);
          run.drawerEntry = '';
          state.drawerEntry = '';
        }
      }
      rerender();
    },

    onDrawerClear() {
      run.drawerEntry = '';
      state.drawerEntry = '';
      rerender();
    },

    onSafeDigit(digit) {
      primeAudio();
      state.shakeDisplay = false;
      if (!state.muted) sounds.key();
      run.safeEntry += digit;
      state.safeEntry = run.safeEntry;
      if (run.safeEntry.length === 4) {
        const result = checkSafeCode(run.safeEntry);
        if (result.ok) {
          state.safeOpen = true;
          noteClue(state, 'The safe code was 7439 — the stopped clock and the red spines.');
          if (!state.muted) sounds.unlock();
          say(result.message);
          run.safeEntry = '';
          state.safeEntry = '';
        } else {
          wrong(result.message);
          run.safeEntry = '';
          state.safeEntry = '';
        }
      }
      rerender();
    },

    onSafeClear() {
      run.safeEntry = '';
      state.safeEntry = '';
      rerender();
    },

    onDialTurn(dir) {
      primeAudio();
      run.dialDir = dir;
      if (!state.muted) sounds.dial();
      say(`Dial turned ${dir === 'L' ? 'left' : 'right'} — now pick a number.`);
      rerender();
    },

    onDialNumber(value) {
      primeAudio();
      if (!run.dialDir) {
        say('Turn the dial left or right first, then pick a number.');
        rerender();
        return;
      }
      const result = dialStep(run.dialProgress, run.dialDir, value);
      run.dialDir = null;
      if (result.ok) {
        if (!state.muted) sounds.dial();
        if (run.dialProgress.done) {
          noteClue(state, 'The door dial is set: left 3, right 7, left 2.');
          if (!state.muted) sounds.unlock();
        }
        say(result.message);
      } else {
        wrong(result.message);
      }
      rerender();
    },

    onOpenDoor() {
      primeAudio();
      const result = canOpenDoor(state, run.dialProgress);
      if (!result.ok) {
        wrong(result.message);
        rerender();
        return;
      }
      state.doorUnlocked = true;
      state.timeUsedSeconds = 600 - state.secondsLeft;
      state.screen = 'won';
      state.overlay = null;
      noteClue(state, 'The door opened — key and dial together.');
      if (!state.muted) sounds.win();
      say(result.message);
      rerender();
    },

    onHint() {
      primeAudio();
      if (!hintUnlocked(state)) {
        say('The hint button is still asleep. It wakes after 60 seconds in the room, or after 3 wrong attempts.');
        rerender();
        return;
      }
      const text = hintTextFor(state);
      state.hintIndex = Math.min(state.hintIndex + 1, HINTS.length);
      if (!state.muted) sounds.click();
      say(`Hint: ${text}`);
      rerender();
    },

    onMute() {
      state.muted = !state.muted;
      rerender();
    },

    onKey(event) {
      if (event.key === 'Escape') {
        if (state.overlay) {
          state.overlay = null;
          rerender();
        }
      } else if (event.key === 'h' || event.key === 'H') {
        api.onHint();
      } else if (event.key === 'm' || event.key === 'M') {
        api.onMute();
      }
    },
  };
  return api;
}
