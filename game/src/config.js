// config.js — every fixed fact of "The Cartographer's Locked Study":
// the room's puzzle data, codes, hints and tuning. No logic lives here,
// only the numbers and words the other modules read.

export const GAME_TITLE = "The Cartographer's Locked Study";
export const GAME_SUBTITLE = 'A one-room escape · dusk in the map room';

// 10 minutes on the clock, in seconds.
export const TIME_LIMIT_SECONDS = 600;

// Hints unlock once the room has stalled: either 60 seconds have passed
// since the room opened, or the player has made 3 wrong attempts.
export const HINT_UNLOCK_SECONDS = 60;
export const HINT_UNLOCK_WRONG_ATTEMPTS = 3;

// --- Puzzle 1: the wall map ---------------------------------------------
// Three red pins mark cities on the map. The framed legend on the wall
// lists those same cities with a number each. Read the numbers in the
// order the pins sit on the map, left to right, and you have the drawer code.
export const MAP_CITIES = [
  { name: 'Lisbon', number: 4, pinX: 22, pinY: 58 },
  { name: 'Marrakech', number: 7, pinX: 47, pinY: 66 },
  { name: 'Bergen', number: 2, pinX: 74, pinY: 26 },
];
export const DRAWER_CODE = '472';

// --- Puzzle 2: the desk drawer ------------------------------------------
// Inside the drawer: a brass key, and a torn note.
export const TORN_NOTE_TEXT =
  '“The clock stopped at the hour the safe was sealed. ' +
  'The red spines remember the rest.”';

// --- Puzzle 3: clock + bookshelf ----------------------------------------
// The brass clock on the wall is stopped at 7:40. The bookshelf holds
// numbered books; the red-spined ones, in shelf order, are 3 and 9.
// Safe code = clock hour, clock minute-tens, then the red spines.
export const CLOCK_HOUR = 7;
export const CLOCK_MINUTE = 40;
export const RED_SPINE_NUMBERS = [3, 9];
export const SAFE_CODE = '7439';

// --- Puzzle 4: the wall safe --------------------------------------------
// Inside the safe: a dial-combination card and a magnifier.
export const DIAL_CARD_TEXT = 'Door dial — turn LEFT to 3, then RIGHT to 7, then LEFT to 2.';
export const DOOR_DIAL_SEQUENCE = [
  { dir: 'L', value: 3 },
  { dir: 'R', value: 7 },
  { dir: 'L', value: 2 },
];

// --- Hints, in order: each press of the hint button gives the next one ---
export const HINTS = [
  'Look at the wall map. Three red pins — and the framed legend beside it lists those cities with numbers.',
  'The drawer code is the legend numbers, in the order the pins sit on the map, left to right.',
  'Open the drawer. Read the torn note inside, then look at the clock — and at the red books on the shelf.',
  'The safe code is four digits: the stopped clock gives the first two, the red-spined books the last two.',
  'The safe holds a card with the door dial turns. You also need the brass key in the keyhole.',
];

// --- Hotspot labels shown in the room -----------------------------------
export const HOTSPOT_LABELS = {
  map: 'Wall map',
  legend: 'Framed legend',
  desk: 'Desk drawer',
  safe: 'Wall safe',
  shelf: 'Bookshelf',
  clock: 'Brass clock',
  door: 'Heavy door',
};
