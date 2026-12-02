// The falling letters: one pool, allocated once at boot. A letter is a
// tile with a character and a kind — 'needed' (the next letter the word
// wants), 'decoy' (any other letter), 'bomb' (a dark bomb to dodge) or
// 'wild' (a golden star that fills any slot). Letters wobble as they fall;
// the game module decides what to spawn and what a catch means, this
// module only moves them and reports what happened to each one.

import { FIELD, LETTER } from './config.js';

export const KIND_NEEDED = 'needed';
export const KIND_DECOY = 'decoy';
export const KIND_BOMB = 'bomb';
export const KIND_WILD = 'wild';

/** How many falling letters can exist at once; the pool is allocated once, at boot. */
const POOL_SIZE = 48;

export function createLetters(random) {
  const letters = [];
  for (let index = 0; index < POOL_SIZE; index += 1) {
    letters.push({ active: false, kind: KIND_DECOY, char: 'A', x: 0, y: 0, vy: 0, phase: 0, wobble: 0 });
  }

  /** Spawn one letter of `kind` showing `char` at x (or a random x), just above the field. */
  function spawn(kind, char, x, speed) {
    for (let index = 0; index < letters.length; index += 1) {
      const letter = letters[index];
      if (letter.active) continue;
      letter.active = true;
      letter.kind = kind;
      letter.char = char;
      letter.x = x === undefined ? random.range(LETTER.size / 2 + 8, FIELD.width - LETTER.size / 2 - 8) : x;
      letter.y = -LETTER.size;
      letter.vy = speed;
      letter.phase = random.range(0, Math.PI * 2);
      letter.wobble = random.range(8, LETTER.wobble);
      return letter;
    }
    return null;
  }

  /** How many active letters of `kind` are falling right now. */
  function count(kind) {
    let total = 0;
    for (let index = 0; index < letters.length; index += 1) {
      const letter = letters[index];
      if (letter.active && letter.kind === kind) total += 1;
    }
    return total;
  }

  /**
   * Move every letter down one step. Returns the letters that reached the
   * floor this step (harmless — they just vanish) so the caller can forget them.
   */
  function update(dt, time) {
    const landed = [];
    for (let index = 0; index < letters.length; index += 1) {
      const letter = letters[index];
      if (!letter.active) continue;
      letter.y += letter.vy * dt;
      letter.x += Math.sin(time * 2.2 + letter.phase) * letter.wobble * dt;
      if (letter.y > FIELD.height + LETTER.size) {
        letter.active = false;
        landed.push(letter);
      }
    }
    return landed;
  }

  /** The letter overlapping the basket right now, or null. */
  function caughtBy(basketX, basketWidth, basketY, basketHeight) {
    for (let index = 0; index < letters.length; index += 1) {
      const letter = letters[index];
      if (!letter.active) continue;
      const half = LETTER.size / 2;
      const overlapsY = letter.y + half >= basketY && letter.y - half <= basketY + basketHeight;
      const overlapsX = letter.x + half * 0.8 > basketX && letter.x - half * 0.8 < basketX + basketWidth;
      if (overlapsY && overlapsX) return letter;
    }
    return null;
  }

  function clear() {
    for (let index = 0; index < letters.length; index += 1) letters[index].active = false;
  }

  return { letters, spawn, count, update, caughtBy, clear };
}
