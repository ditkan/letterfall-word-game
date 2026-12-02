# LETTERFALL — catch the letters, spell the word

[![make.fun bounty](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![rank](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/ditkan/letterfall-word-game/rank.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![reward](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/ditkan/letterfall-word-game/reward.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)

Entry for the make.fun bounty [Build a Word Game People Want to Play](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01).

## How to play

A riddle names a word — but only its first letter is shown. Letters rain from
the night sky. Steer the basket (← → or A / D, or the mouse) and catch the
**next** letter the word needs, in order.

- Catch the right next letter: it fills a slot, with a chime and points.
- Catch a wrong letter: you lose one of 3 hearts.
- Dodge the bomb letters: catching one costs a heart.
- Golden ★ wild letters fill any slot.
- Finish the word for a bonus — the next word is longer and falls faster.
- Combos multiply your points. Game over at 0 hearts; Space restarts. P pauses.

60 hand-written riddle + word pairs, 4–8 letters, all in `game/src/words.js`.

## Run it

Serve `game/` from any static server (for example `node serve.ts`, then open
http://localhost:8080) — no install, no network needed. The game runs in a
desktop browser from its own files.

## Layout

- `game/index.html` — the page
- `game/src/` — one job per file: `config.js`, `random.js`, `words.js`,
  `audio.js`, `input.js`, `letters.js`, `game.js`, `render.js`, `shots.js`,
  `main.js`
- `main.ts` — the hand-in program: copies `game/` and `screenshots/` to
  `/output` and writes `dossier.json` with the vendored make.fun library
- `screenshots/` — four genuine 1280×720 captures of the game
