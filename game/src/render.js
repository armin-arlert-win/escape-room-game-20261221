// render.js — builds the room DOM and every overlay: the title screen,
// the single-frame study (map, desk, safe, shelf, clock, door), the
// inventory bar, the timer bar, and the win / lose screens. It reads the
// state and the puzzle data; it never decides whether a code is right —
// that is puzzles.js. Callers re-render after every state change.

import {
  GAME_TITLE,
  GAME_SUBTITLE,
  MAP_CITIES,
  TORN_NOTE_TEXT,
  DIAL_CARD_TEXT,
  CLOCK_HOUR,
  CLOCK_MINUTE,
  RED_SPINE_NUMBERS,
  HINTS,
  HOTSPOT_LABELS,
} from './config.js';
import { formatClock, hintUnlocked, hasItem } from './state.js';
import { dialHintText } from './puzzles.js';

const ITEM_NAMES = {
  brassKey: 'Brass key',
  tornNote: 'Torn note',
  dialCard: 'Dial card',
  magnifier: 'Magnifier',
};

const ITEM_GLYPHS = {
  brassKey: '⚿',
  tornNote: '✎',
  dialCard: '❖',
  magnifier: '○',
};

// Books on the shelf: title, spine number, red or not. The red ones carry
// the last two digits of the safe code, in shelf order.
const SHELF_BOOKS = [
  { title: 'Atlas of Tides', number: 5, red: false },
  { title: 'The Red Meridian', number: 3, red: true },
  { title: 'Charts of the North', number: 8, red: false },
  { title: 'A Sailor’s Almanac', number: 1, red: false },
  { title: 'The Red Horizon', number: 9, red: true },
  { title: 'Harbour Lights', number: 6, red: false },
  { title: 'Longitude & Luck', number: 4, red: false },
];

export function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined && text !== null) node.textContent = text;
  return node;
}

function clockHands() {
  // The stopped clock: hour hand at 7, minute hand at 40 (8 on the dial).
  const hourDeg = ((CLOCK_HOUR % 12) + CLOCK_MINUTE / 60) * 30;
  const minuteDeg = CLOCK_MINUTE * 6;
  return { hourDeg, minuteDeg };
}

// --- top-level screens --------------------------------------------------------

export function renderTitle(root, onStart) {
  root.innerHTML = '';
  const screen = el('div', 'screen title-screen');
  const card = el('div', 'title-card');
  card.appendChild(el('h1', 'game-title', GAME_TITLE));
  card.appendChild(el('p', 'game-subtitle', GAME_SUBTITLE));
  const story = el(
    'p',
    'game-story',
    'Dusk. The cartographer has locked you in his study and left by the ' +
      'only door. The key is somewhere in this room — and so is the way out. ' +
      'You have ten minutes before the lamp burns out.',
  );
  card.appendChild(story);
  const how = el('div', 'how-to');
  how.appendChild(el('h2', null, 'How to play'));
  const list = el('ul');
  [
    'Click the map, desk, safe, shelf, clock and door to look closer.',
    'Clues chain: what one lock hides opens the next.',
    'Wrong codes give a dull thunk — three of them wake the hint button.',
    'Esc closes a panel. H asks for a hint. M mutes the sounds.',
  ].forEach((line) => list.appendChild(el('li', null, line)));
  how.appendChild(list);
  card.appendChild(how);
  const start = el('button', 'big-button', 'Enter the study');
  start.addEventListener('click', onStart);
  card.appendChild(start);
  const foot = el('p', 'title-foot', 'A one-room escape · three locks · one way out');
  card.appendChild(foot);
  screen.appendChild(card);
  root.appendChild(screen);
}

export function renderEndScreen(root, state, onRestart) {
  root.innerHTML = '';
  const won = state.screen === 'won';
  const screen = el('div', 'screen ' + (won ? 'win-screen' : 'lose-screen'));
  const card = el('div', 'title-card');
  card.appendChild(el('h1', 'game-title', won ? 'You escaped.' : 'The lamp burns out.'));
  const detail = won
    ? `The door swings open onto the evening street. You were out in ${formatClock(
        state.timeUsedSeconds,
      )} — and you found ${state.cluesFound.length} clue${state.cluesFound.length === 1 ? '' : 's'} on the way.`
    : 'Darkness settles over the study. The cartographer’s locks keep their secrets — this time.';
  card.appendChild(el('p', 'game-story', detail));
  if (won && state.cluesFound.length > 0) {
    const clues = el('ul', 'clue-list');
    state.cluesFound.forEach((c) => clues.appendChild(el('li', null, c)));
    card.appendChild(clues);
  }
  const again = el('button', 'big-button', won ? 'Play again' : 'Try again');
  again.addEventListener('click', onRestart);
  card.appendChild(again);
  screen.appendChild(card);
  root.appendChild(screen);
}

// --- the room -----------------------------------------------------------------

export function renderRoom(root, state, handlers) {
  root.innerHTML = '';
  const room = el('div', 'screen room-screen');

  // Top bar: timer, hint button, mute.
  const topbar = el('div', 'topbar');
  const timer = el('div', 'timer', `⏱ ${formatClock(state.secondsLeft)}`);
  if (state.secondsLeft <= 60) timer.classList.add('timer-low');
  topbar.appendChild(timer);
  const hintBtn = el('button', 'hint-button', '💡 Hint');
  hintBtn.disabled = !hintUnlocked(state);
  hintBtn.title = hintUnlocked(state)
    ? 'Ask for a hint'
    : 'Hints wake after 60 seconds in the room, or after 3 wrong attempts.';
  hintBtn.addEventListener('click', handlers.onHint);
  topbar.appendChild(hintBtn);
  const muteBtn = el('button', 'mute-button', state.muted ? '🔇 Muted' : '🔊 Sound');
  muteBtn.addEventListener('click', handlers.onMute);
  topbar.appendChild(muteBtn);
  room.appendChild(topbar);

  // The room itself: one frame, wall above, floor below.
  const scene = el('div', 'scene');
  scene.appendChild(buildWall(state, handlers));
  scene.appendChild(buildFloor(state, handlers));
  room.appendChild(scene);

  // Message line under the scene.
  const message = el('div', 'message-line', state.message || 'Click something in the room to look closer.');
  room.appendChild(message);

  // Inventory bar.
  const inv = el('div', 'inventory');
  inv.appendChild(el('span', 'inventory-label', 'Satchel:'));
  if (state.inventory.length === 0) {
    inv.appendChild(el('span', 'inventory-empty', 'empty — find something to carry'));
  }
  state.inventory.forEach((itemId) => {
    const slot = el('button', 'inventory-slot', `${ITEM_GLYPHS[itemId]} ${ITEM_NAMES[itemId]}`);
    if (state.selectedItem === itemId) slot.classList.add('selected');
    slot.addEventListener('click', () => handlers.onInventory(itemId));
    inv.appendChild(slot);
  });
  room.appendChild(inv);

  root.appendChild(room);
  if (state.overlay) renderOverlay(root, state, handlers);
}

function buildWall(state, handlers) {
  const wall = el('div', 'wall');

  // Wall map with three red pins.
  const map = el('button', 'hotspot map');
  map.setAttribute('aria-label', HOTSPOT_LABELS.map);
  map.addEventListener('click', () => handlers.onHotspot('map'));
  const mapInner = el('div', 'map-inner');
  mapInner.appendChild(el('div', 'map-title', 'THE KNOWN WORLD'));
  MAP_CITIES.forEach((city) => {
    const pin = el('span', 'map-pin');
    pin.style.left = `${city.pinX}%`;
    pin.style.top = `${city.pinY}%`;
    pin.textContent = '●';
    mapInner.appendChild(pin);
    const label = el('span', 'map-city');
    label.style.left = `${city.pinX}%`;
    label.style.top = `${city.pinY + 9}%`;
    label.textContent = city.name;
    mapInner.appendChild(label);
  });
  map.appendChild(mapInner);
  map.appendChild(el('span', 'hotspot-tag', HOTSPOT_LABELS.map));
  wall.appendChild(map);

  // Framed legend beside the map.
  const legend = el('button', 'hotspot legend');
  legend.setAttribute('aria-label', HOTSPOT_LABELS.legend);
  legend.addEventListener('click', () => handlers.onHotspot('map'));
  const legendInner = el('div', 'legend-inner');
  legendInner.appendChild(el('div', 'legend-title', 'LEGEND'));
  MAP_CITIES.forEach((city) => {
    legendInner.appendChild(el('div', 'legend-row', `${city.name} — ${city.number}`));
  });
  legend.appendChild(legendInner);
  legend.appendChild(el('span', 'hotspot-tag', HOTSPOT_LABELS.legend));
  wall.appendChild(legend);

  // Brass clock, stopped.
  const clock = el('button', 'hotspot clock');
  clock.setAttribute('aria-label', HOTSPOT_LABELS.clock);
  clock.addEventListener('click', () => handlers.onHotspot('clock'));
  const face = el('div', 'clock-face');
  const { hourDeg, minuteDeg } = clockHands();
  const hourHand = el('div', 'hand hour-hand');
  hourHand.style.transform = `rotate(${hourDeg}deg)`;
  const minuteHand = el('div', 'hand minute-hand');
  minuteHand.style.transform = `rotate(${minuteDeg}deg)`;
  face.appendChild(hourHand);
  face.appendChild(minuteHand);
  face.appendChild(el('div', 'hand-pin', '•'));
  clock.appendChild(face);
  clock.appendChild(el('span', 'hotspot-tag', HOTSPOT_LABELS.clock));
  wall.appendChild(clock);

  // Bookshelf.
  const shelf = el('button', 'hotspot shelf');
  shelf.setAttribute('aria-label', HOTSPOT_LABELS.shelf);
  shelf.addEventListener('click', () => handlers.onHotspot('shelf'));
  const shelfInner = el('div', 'shelf-inner');
  SHELF_BOOKS.forEach((book) => {
    const spine = el('span', 'book-spine' + (book.red ? ' red-spine' : ''));
    spine.textContent = book.number;
    spine.title = book.title;
    shelfInner.appendChild(spine);
  });
  shelf.appendChild(shelfInner);
  shelf.appendChild(el('span', 'hotspot-tag', HOTSPOT_LABELS.shelf));
  wall.appendChild(shelf);

  // Wall safe with a keypad.
  const safe = el('button', 'hotspot safe');
  safe.setAttribute('aria-label', HOTSPOT_LABELS.safe);
  safe.addEventListener('click', () => handlers.onHotspot('safe'));
  const safeInner = el('div', 'safe-inner');
  safeInner.appendChild(el('div', 'safe-dial', '○'));
  safeInner.appendChild(el('div', 'safe-keys', '1 2 3\n4 5 6\n7 8 9'));
  safe.appendChild(safeInner);
  safe.appendChild(el('span', 'hotspot-tag', state.safeOpen ? 'Safe (open)' : HOTSPOT_LABELS.safe));
  wall.appendChild(safe);

  return wall;
}

function buildFloor(state, handlers) {
  const floor = el('div', 'floor');

  // Desk with the locked drawer.
  const desk = el('button', 'hotspot desk');
  desk.setAttribute('aria-label', HOTSPOT_LABELS.desk);
  desk.addEventListener('click', () => handlers.onHotspot('desk'));
  const deskInner = el('div', 'desk-inner');
  deskInner.appendChild(el('div', 'desk-lamp', '🕯'));
  deskInner.appendChild(
    el('div', 'desk-drawer', state.drawerOpen ? '▢ drawer — open' : '▣ drawer — locked'),
  );
  desk.appendChild(deskInner);
  desk.appendChild(el('span', 'hotspot-tag', state.drawerOpen ? 'Desk (open)' : HOTSPOT_LABELS.desk));
  floor.appendChild(desk);

  // Heavy wooden door with a rotary dial and a keyhole.
  const door = el('button', 'hotspot door');
  door.setAttribute('aria-label', HOTSPOT_LABELS.door);
  door.addEventListener('click', () => handlers.onHotspot('door'));
  const doorInner = el('div', 'door-inner');
  doorInner.appendChild(el('div', 'door-dial', '◉'));
  doorInner.appendChild(el('div', 'door-keyhole', '⚿'));
  door.appendChild(doorInner);
  door.appendChild(
    el('span', 'hotspot-tag', state.doorUnlocked ? 'Door (unlocked)' : HOTSPOT_LABELS.door),
  );
  floor.appendChild(door);

  return floor;
}

// --- overlays -------------------------------------------------------------------

function overlayShell(title, onClose) {
  const backdrop = el('div', 'overlay-backdrop');
  const panel = el('div', 'overlay-panel');
  const head = el('div', 'overlay-head');
  head.appendChild(el('h2', null, title));
  const close = el('button', 'overlay-close', '✕ Close (Esc)');
  close.addEventListener('click', onClose);
  head.appendChild(close);
  panel.appendChild(head);
  backdrop.appendChild(panel);
  backdrop.addEventListener('click', (event) => {
    if (event.target === backdrop) onClose();
  });
  return { backdrop, panel };
}

export function renderOverlay(root, state, handlers) {
  const kind = state.overlay;
  if (!kind) return;
  const close = () => handlers.onCloseOverlay();
  if (kind === 'map') renderMapOverlay(root, state, close);
  else if (kind === 'drawer') renderDrawerOverlay(root, state, handlers, close);
  else if (kind === 'safe') renderSafeOverlay(root, state, handlers, close);
  else if (kind === 'shelf') renderShelfOverlay(root, state, close);
  else if (kind === 'clock') renderClockOverlay(root, state, close);
  else if (kind === 'door') renderDoorOverlay(root, state, handlers, close);
  else if (kind === 'note') renderNoteOverlay(root, state, close);
  else if (kind === 'card') renderCardOverlay(root, state, close);
}

function renderMapOverlay(root, state, onClose) {
  const { backdrop, panel } = overlayShell('The wall map', onClose);
  panel.appendChild(
    el(
      'p',
      null,
      'A hand-drawn chart of the known world, pinned with three red pins. ' +
        'The pins mark Lisbon, Marrakech and Bergen — the cities the ' +
        'cartographer kept returning to.',
    ),
  );
  const big = el('div', 'map-big');
  MAP_CITIES.forEach((city) => {
    const pin = el('span', 'map-pin');
    pin.style.left = `${city.pinX}%`;
    pin.style.top = `${city.pinY}%`;
    pin.textContent = '●';
    big.appendChild(pin);
    const label = el('span', 'map-city');
    label.style.left = `${city.pinX}%`;
    label.style.top = `${city.pinY + 9}%`;
    label.textContent = city.name;
    big.appendChild(label);
  });
  panel.appendChild(big);
  const legend = el('div', 'legend-big');
  legend.appendChild(el('strong', null, 'Framed legend, on the wall beside the map:'));
  MAP_CITIES.forEach((city) => {
    legend.appendChild(el('div', 'legend-row', `${city.name} — ${city.number}`));
  });
  panel.appendChild(legend);
  panel.appendChild(
    el('p', 'overlay-note', 'The pins sit in an order. The legend gives each city a number.'),
  );
  root.appendChild(backdrop);
}

function digitPad(onDigit, onClear, disabled) {
  const pad = el('div', 'digit-pad');
  ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0'].forEach((digit) => {
    const btn = el('button', 'digit-button', digit);
    btn.disabled = disabled;
    btn.addEventListener('click', () => onDigit(digit));
    pad.appendChild(btn);
  });
  const clear = el('button', 'digit-button clear-button', '⌫');
  clear.disabled = disabled;
  clear.addEventListener('click', onClear);
  pad.appendChild(clear);
  return pad;
}

function renderDrawerOverlay(root, state, handlers, onClose) {
  const { backdrop, panel } = overlayShell('The desk drawer', onClose);
  if (state.drawerOpen) {
    panel.appendChild(el('p', null, 'The drawer stands open. Inside, on green baize: a brass key and a torn note.'));
    const takeRow = el('div', 'take-row');
    if (!hasItem(state, 'brassKey')) {
      const takeKey = el('button', 'take-button', '⚿ Take the brass key');
      takeKey.addEventListener('click', () => handlers.onTake('brassKey'));
      takeRow.appendChild(takeKey);
    }
    if (!hasItem(state, 'tornNote')) {
      const takeNote = el('button', 'take-button', '✎ Take the torn note');
      takeNote.addEventListener('click', () => handlers.onTake('tornNote'));
      takeRow.appendChild(takeNote);
    }
    if (takeRow.children.length === 0) {
      takeRow.appendChild(el('p', null, 'You have taken everything worth taking.'));
    }
    panel.appendChild(takeRow);
    const read = el('button', 'link-button', 'Read the torn note');
    read.addEventListener('click', () => handlers.onReadNote());
    panel.appendChild(read);
  } else {
    panel.appendChild(
      el('p', null, 'A brass combination dial, three wheels. The cartographer never wrote the code down — but he left it somewhere in plain sight.'),
    );
    const display = el('div', 'code-display', state.drawerEntry || '– – –');
    if (state.shakeDisplay) display.classList.add('shake');
    panel.appendChild(display);
    panel.appendChild(
      digitPad(
        (d) => handlers.onDrawerDigit(d),
        () => handlers.onDrawerClear(),
        false,
      ),
    );
  }
  root.appendChild(backdrop);
}

function renderSafeOverlay(root, state, handlers, onClose) {
  const { backdrop, panel } = overlayShell('The wall safe', onClose);
  if (state.safeOpen) {
    panel.appendChild(el('p', null, 'The safe stands open. Inside: a small card with the door dial turns, and a brass magnifier.'));
    const takeRow = el('div', 'take-row');
    if (!hasItem(state, 'dialCard')) {
      const takeCard = el('button', 'take-button', '❖ Take the dial card');
      takeCard.addEventListener('click', () => handlers.onTake('dialCard'));
      takeRow.appendChild(takeCard);
    }
    if (!hasItem(state, 'magnifier')) {
      const takeMag = el('button', 'take-button', '○ Take the magnifier');
      takeMag.addEventListener('click', () => handlers.onTake('magnifier'));
      takeRow.appendChild(takeMag);
    }
    if (takeRow.children.length === 0) {
      takeRow.appendChild(el('p', null, 'You have taken everything worth taking.'));
    }
    panel.appendChild(takeRow);
    const read = el('button', 'link-button', 'Read the dial card');
    read.addEventListener('click', () => handlers.onReadCard());
    panel.appendChild(read);
  } else {
    panel.appendChild(
      el('p', null, 'A steel safe with a four-digit keypad. A small plate reads: “Sealed at the hour the clock stopped.”'),
    );
    const display = el('div', 'code-display', state.safeEntry || '– – – –');
    if (state.shakeDisplay) display.classList.add('shake');
    panel.appendChild(display);
    panel.appendChild(
      digitPad(
        (d) => handlers.onSafeDigit(d),
        () => handlers.onSafeClear(),
        false,
      ),
    );
  }
  root.appendChild(backdrop);
}

function renderShelfOverlay(root, state, onClose) {
  const { backdrop, panel } = overlayShell('The bookshelf', onClose);
  panel.appendChild(
    el('p', null, 'Seven books, each spine stamped with a number. Two of them are bound in red leather — the cartographer’s favourites.'),
  );
  const shelf = el('div', 'shelf-big');
  SHELF_BOOKS.forEach((book) => {
    const row = el('div', 'shelf-row' + (book.red ? ' red-row' : ''));
    row.appendChild(el('span', 'shelf-number', String(book.number)));
    row.appendChild(el('span', 'shelf-title', book.title));
    if (book.red) row.appendChild(el('span', 'shelf-tag', 'red spine'));
    shelf.appendChild(row);
  });
  panel.appendChild(shelf);
  panel.appendChild(
    el('p', 'overlay-note', `The red-spined books, in shelf order, are ${RED_SPINE_NUMBERS.join(' and ')}. The note said they “remember the rest”.`),
  );
  root.appendChild(backdrop);
}

function renderClockOverlay(root, state, onClose) {
  const { backdrop, panel } = overlayShell('The brass clock', onClose);
  const { hourDeg, minuteDeg } = clockHands();
  const face = el('div', 'clock-face clock-big');
  const hourHand = el('div', 'hand hour-hand');
  hourHand.style.transform = `rotate(${hourDeg}deg)`;
  const minuteHand = el('div', 'hand minute-hand');
  minuteHand.style.transform = `rotate(${minuteDeg}deg)`;
  face.appendChild(hourHand);
  face.appendChild(minuteHand);
  face.appendChild(el('div', 'hand-pin', '•'));
  panel.appendChild(face);
  panel.appendChild(
    el(
      'p',
      null,
      `The clock has stopped at ${CLOCK_HOUR}:${String(CLOCK_MINUTE).padStart(2, '0')}. ` +
        'Its hands have not moved since the safe was sealed — or so the plate on the safe claims.',
    ),
  );
  root.appendChild(backdrop);
}

function renderDoorOverlay(root, state, handlers, onClose) {
  const { backdrop, panel } = overlayShell('The heavy door', onClose);
  panel.appendChild(
    el('p', null, 'Oak, iron-bound, with a rotary dial lock and a brass keyhole. The dial turns to numbers 0–9, left or right.'),
  );
  const progress = state.dialProgress;
  const status = el('div', 'dial-status', progress.done ? 'Dial set ✓' : `Turn ${progress.step + 1} of 3 — ${['left', 'right', 'left'][progress.step]}`);
  panel.appendChild(status);
  const dialRow = el('div', 'dial-row');
  const leftBtn = el('button', 'dial-button', '⟲ Turn left');
  leftBtn.addEventListener('click', () => handlers.onDialTurn('L'));
  const rightBtn = el('button', 'dial-button', '⟳ Turn right');
  rightBtn.addEventListener('click', () => handlers.onDialTurn('R'));
  dialRow.appendChild(leftBtn);
  dialRow.appendChild(rightBtn);
  panel.appendChild(dialRow);
  panel.appendChild(el('p', 'overlay-note', 'Pick a direction, then a number 0–9. The card from the safe knows the order.'));
  const numbers = el('div', 'digit-pad');
  for (let n = 0; n <= 9; n += 1) {
    const btn = el('button', 'digit-button', String(n));
    btn.addEventListener('click', () => handlers.onDialNumber(n));
    numbers.appendChild(btn);
  }
  panel.appendChild(numbers);
  const keyRow = el('div', 'take-row');
  const keyBtn = el('button', 'take-button', hasItem(state, 'brassKey') ? '⚿ Use the brass key' : '⚿ No key yet');
  keyBtn.disabled = !hasItem(state, 'brassKey') || !progress.done;
  keyBtn.title = !hasItem(state, 'brassKey')
    ? 'Find the brass key first.'
    : !progress.done
      ? 'Set the dial first.'
      : 'Turn the key and open the door.';
  keyBtn.addEventListener('click', () => handlers.onOpenDoor());
  keyRow.appendChild(keyBtn);
  panel.appendChild(keyRow);
  root.appendChild(backdrop);
}

function renderNoteOverlay(root, state, onClose) {
  const { backdrop, panel } = overlayShell('The torn note', onClose);
  panel.appendChild(el('blockquote', 'note-text', TORN_NOTE_TEXT));
  panel.appendChild(
    el('p', 'overlay-note', 'The note is torn at the edge — the rest of the sentence is gone.'),
  );
  root.appendChild(backdrop);
}

function renderCardOverlay(root, state, onClose) {
  const { backdrop, panel } = overlayShell('The dial card', onClose);
  panel.appendChild(el('blockquote', 'note-text', DIAL_CARD_TEXT));
  panel.appendChild(el('p', 'overlay-note', `In short: ${dialHintText()}.`));
  root.appendChild(backdrop);
}

// --- hint text ----------------------------------------------------------------

export function hintTextFor(state) {
  const idx = state.hintIndex;
  if (idx >= HINTS.length) return 'You have every hint the room can give. The door is the last lock.';
  return HINTS[idx];
}
