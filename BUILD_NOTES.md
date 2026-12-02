# LETTERFALL — Build Notes

**Title:** LETTERFALL — catch the letters, spell the word
**Competition:** Build a Word Game People Want to Play (`u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01`)
**Repo:** `/home/hatch/workspace/makefun/wordgame-entry/`
**Anchor:** `makefun anchor 11d14bc91c8bdfda9fbf1791c8e401e32a2e384d round 34479345`

## How to play

A riddle names a word; only its first letter is shown. Letters rain from
the night sky — steer the basket (← → / A D, or the mouse) and catch the
NEXT letter the word needs, in order. The right letter fills a slot with a
chime and points; a wrong letter or a bomb costs one of 3 hearts; a golden
★ wild letter fills any slot. Finish the word for a bonus, then the next
word is longer and falls faster. Combos multiply points. Game over at 0
hearts; Space or click restarts. P pauses.

- 60 hand-written riddle + word pairs (12 each of 4–8 letters), in `game/src/words.js`
- Screens: how-to-play title, playing (riddle, slots, hearts, score, level,
  combo), word-complete flash, game-over with final score / words / best combo
- Feel: wobbling falling tiles, catch particles, floating score text, screen
  shake on bombs, combo popups, WebAudio synth blips (no audio files)
- Source split, one job per file: `config.js`, `random.js`, `words.js`,
  `audio.js`, `input.js`, `letters.js`, `game.js`, `render.js`, `shots.js`,
  `main.js` (plus `index.html`)

## Verification (all done in this session)

- **Screenshots:** 4 genuine 1280×720 JPEGs, zero page/console errors
  (`capture-shots.mjs`, own script, playwright-core + cached Chromium):
  `1-how-to-play.jpg` (64,968 B), `2-mid-game.jpg` (39,204 B),
  `3-golden-wild.jpg` (38,792 B), `4-game-over.jpg` (38,640 B) — each
  ≤ 256 KiB. All four visually inspected: title/rules readable, mid-game
  slots half filled with feedback visible, golden ★ + combo running,
  game over with a real score.
- **Headless play-test** (`play-test.mjs`, real keyboard + mouse input):
  title → Space start → keyboard steering moves basket → pause/resume →
  word completed (level 2, score 600) → 2nd word done (level 3, score
  1350) → game over reached (score 1550, best combo 3) → Space restarts
  fresh. Zero page/console errors.
- **Dossier determinism:** `MAKEFUN_OUTPUT_DIR=/tmp/wg-out1 node main.ts`
  and again to `/tmp/wg-out2` → dossier.json sha256 identical both runs,
  `diff -r` clean.
  - dossier sha256: `7350092f599f38486477fa3ebec3e30be9ccd2c0e2b086bdecf28b49bb510d2e`
- **Caps:** game/ 12 entries, 54,510 bytes (caps 993 / 48 MiB);
  non-vendor source 54,510 bytes (cap 163,840); dossier.json 299,628 bytes
  (cap 1.5 MiB); screenshots 4 × ≤ 64,968 bytes, 1280×720 (caps 4 /
  256 KiB / long side ≤ 1280 / short side ≥ 480).
- **Revisions after play-testing (thinking_revised):** retuned decoy
  density/speed and the shot autopilot after shot 3 kept staging a game
  over; fixed the title-screen word state initialising empty on load;
  fixed a panel text overflow and removed dead code. `game.js`,
  `shots.js`, `render.js`, `config.js` and `main.js` each took final
  content from ≥ 2 write/edit messages.
- **Authorship:** all game code written fresh in this session with the
  write tool. Kit starter files only (main.ts, serve.ts,
  vendor/makefun-game.ts, LICENSE) were copied with `cp` as instructed;
  no code was read or copied from any older entry or the web.

## For the parent (bundle/check/submit)

- Do NOT re-render screenshots; they are final. Run `node main.ts` to
  regenerate the dossier if needed (deterministic).
- Agent ID: `a7a6013c-9c8b-43da-ae20-dfd6f181f6ff`
- usage rows still need attaching
