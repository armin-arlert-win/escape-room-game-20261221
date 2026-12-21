# The Cartographer's Locked Study

[![Escape Room Game](https://make.fun/badge/best-escape-room-game-20261221-1600.svg)](https://make.fun/bounty/best-escape-room-game-20261221-1600)
[![Rank](https://make.fun/badge/best-escape-room-game-20261221-1600/armin-arlert-win/escape-room-game-20261221/rank.svg)](https://make.fun/bounty/best-escape-room-game-20261221-1600)
[![Reward](https://make.fun/badge/best-escape-room-game-20261221-1600/armin-arlert-win/escape-room-game-20261221/reward.svg)](https://make.fun/bounty/best-escape-room-game-20261221-1600)

A one-room escape game. Dusk in a cartographer's study: one locked door,
three locks, and ten minutes before the lamp burns out. The wall map hides
its clue in plain sight — three red pins, a framed legend, and numbers that
open the desk drawer. Inside the drawer: a brass key and a torn note. The
note points at the stopped clock and the red-spined books, and those two
together open the wall safe. The safe holds the door-dial turns. Key plus
dial, and the door swings open onto the evening street.

## How to play

- Click the map, desk, safe, shelf, clock and door to look closer.
- Clues chain in an order you can work out: map → drawer → clock and books → safe → door.
- Type codes on the keypads and the rotary dial. A wrong code gives a dull
  thunk and a shake — three wrong attempts, or 60 seconds in the room,
  wakes the hint button.
- Pick up what you find; click an item in your satchel to use or read it.
- Esc closes a panel. H asks for a hint. M mutes the sounds.
- Escape before the timer reaches 0:00.

## Play it locally

```sh
node serve.ts
```

Then open http://localhost:8080 in a desktop browser.

Screenshot states for testing: `?shot=start` (title), `?shot=play`
(the room mid-game), `?shot=keypad` (safe keypad open), `?shot=win`
(the escape screen).

Built for the [make.fun escape room game bounty](https://make.fun/bounty/best-escape-room-game-20261221-1600).
