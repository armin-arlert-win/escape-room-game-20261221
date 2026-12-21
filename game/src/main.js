// main.js — boot and wiring: builds the run, renders the current screen,
// ticks the countdown, wires the keyboard, and honours the screenshot
// deep links (?shot=start|play|keypad|win). The deep links only set the
// initial visual state for screenshots; normal play (no parameter) always
// starts at the title screen and every puzzle must still be solved.

import { tickTimer, addItem, noteClue, formatClock, hintUnlocked } from './state.js';
import { createRun, buildHandlers } from './input.js';
import { renderTitle, renderRoom, renderEndScreen } from './render.js';
import { sounds } from './audio.js';

const root = document.getElementById('app');
const statusLine = document.getElementById('status');

const run = createRun();
let handlers = null;

function rerender() {
  const state = run.state;
  statusLine.textContent = state.message || '';
  if (state.screen === 'title') {
    renderTitle(root, () => handlers.onStart());
  } else if (state.screen === 'room') {
    renderRoom(root, state, handlers);
  } else {
    renderEndScreen(root, state, () => handlers.onRestart());
  }
}

handlers = buildHandlers(run, rerender);

// The countdown ticks once a second while the player is in the room.
// Only the timer text is touched each tick — rebuilding the whole room
// every second would steal focus and swallow clicks mid-keypad.
window.setInterval(() => {
  const before = run.state.screen;
  tickTimer(run.state);
  if (run.state.screen === 'lost' && before !== 'lost') {
    if (!run.state.muted) sounds.lose();
    rerender();
    return;
  }
  if (run.state.screen === 'room') {
    const timerEl = root.querySelector('.timer');
    if (timerEl) {
      timerEl.textContent = `⏱ ${formatClock(run.state.secondsLeft)}`;
      timerEl.classList.toggle('timer-low', run.state.secondsLeft <= 60);
    }
    // The hint button wakes at 60 seconds even with no clicks.
    const hintBtn = root.querySelector('.hint-button');
    if (hintBtn && hintUnlocked(run.state)) {
      hintBtn.disabled = false;
      hintBtn.title = 'Ask for a hint';
    }
  }
}, 1000);

window.addEventListener('keydown', (event) => handlers.onKey(event));

// --- screenshot deep links ------------------------------------------------
// ?shot=start  → the title screen (also the default, no parameter)
// ?shot=play   → the room, mid-game: drawer open, key + note carried
// ?shot=keypad → the room with the wall-safe keypad overlay open
// ?shot=win    → the escape screen, as if the door had just opened
// ?seed=… is accepted and ignored. Nothing here skips a puzzle in normal
// play: these states are only the opening frame for a screenshot.
function applyShotParam() {
  const params = new URLSearchParams(window.location.search);
  const shot = params.get('shot');
  if (!shot || shot === 'start') return;
  const state = run.state;
  if (shot === 'play' || shot === 'keypad') {
    state.screen = 'room';
    state.drawerOpen = true;
    addItem(state, 'brassKey');
    addItem(state, 'tornNote');
    noteClue(state, 'The drawer code was 472 — Lisbon, Marrakech, Bergen.');
    state.message = 'The drawer is open. The safe still waits — and so does the door.';
    if (shot === 'keypad') state.overlay = 'safe';
    rerender();
  } else if (shot === 'win') {
    state.screen = 'won';
    state.drawerOpen = true;
    state.safeOpen = true;
    state.doorUnlocked = true;
    addItem(state, 'brassKey');
    addItem(state, 'tornNote');
    addItem(state, 'dialCard');
    addItem(state, 'magnifier');
    noteClue(state, 'The drawer code was 472 — Lisbon, Marrakech, Bergen.');
    noteClue(state, 'The safe code was 7439 — the stopped clock and the red spines.');
    noteClue(state, 'The door dial is set: left 3, right 7, left 2.');
    noteClue(state, 'The door opened — key and dial together.');
    state.timeUsedSeconds = 342;
    state.secondsLeft = 258;
    state.message = 'The door swings open onto the evening street.';
    rerender();
  }
  // Any other ?shot= value is ignored: the title screen stands.
}

applyShotParam();
if (run.state.screen === 'title') rerender();
