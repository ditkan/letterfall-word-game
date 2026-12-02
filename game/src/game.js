// LETTERFALL — the rules, the score and the state. A riddle clue names a
// word; only its first letter is shown. Letters rain from the sky and the
// player steers a basket to catch the NEXT letter the word needs, in order.
// The right letter fills a slot and scores; a wrong letter or a bomb costs
// a heart; a golden wild letter fills any slot. Finish the word for a bonus,
// then the next word falls faster and grows longer. Three hearts, then over.

import { BASKET, COMBO, FIELD, GRACE, HEARTS, LETTER, LEVEL, POINTS, SPAWN, WORD_FLASH } from './config.js';
import { createLetters, KIND_BOMB, KIND_DECOY, KIND_NEEDED, KIND_WILD } from './letters.js';
import { pickWord } from './words.js';

export const EVENT_OVER = 1;
export const EVENT_WORD = 2;

const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';

export function createGame(random, audio) {
  const letterPool = createLetters(random);

  const state = {
    screen: 'title',
    score: 0,
    hearts: HEARTS,
    level: 1,
    combo: 0,
    bestCombo: 0,
    wordsDone: 0,
    word: '',
    clue: '',
    /** Slots filled so far; slot 0 (the first letter) starts filled. */
    filled: 1,
    usedWords: new Set(),
    basketX: (FIELD.width - BASKET.width) / 2,
    time: 0,
    neededTimer: 0.4,
    decoyTimer: 0.8,
    bombTimer: 2.5,
    wildTimer: 10,
    ambientTimer: 0.5,
    flash: 0,
    flashText: '',
    grace: 0,
    shake: 0,
    particles: [],
    floaters: [],
    message: '',
    messageTime: 0,
  };

  /** Word length for the current level: 4 letters at level 1, up to 8. */
  function wordLength() {
    return Math.min(LEVEL.minLength + state.level - 1, LEVEL.maxLength);
  }

  /** Fall speed for a fresh letter: the one you need falls a little faster
   *  (less waiting under it), decoys a little slower (fairer to dodge). */
  function fallSpeed(needed) {
    const base = LETTER.speed + LETTER.speedPerLevel * (state.level - 1);
    const speed = base + random.range(-LETTER.speedJitter, LETTER.speedJitter);
    return needed ? speed * 1.12 : speed * 0.9;
  }

  function burst(x, y, color, count, power) {
    for (let index = 0; index < count; index += 1) {
      const angle = random.range(0, Math.PI * 2);
      const speed = random.range(power * 0.3, power);
      state.particles.push({
        x, y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 60,
        life: random.range(0.35, 0.7),
        maxLife: 0.7,
        color,
        size: random.range(3, 7),
      });
    }
  }

  function floater(x, y, text, color, size) {
    state.floaters.push({ x, y, text, color, size: size || 26, life: 1.0 });
  }

  function bigMessage(text, color) {
    state.message = text;
    state.messageTime = 1.0;
    state.messageColor = color;
  }

  /** The letter the word needs next, or '' once the word is complete. */
  function nextLetter() {
    return state.filled < state.word.length ? state.word[state.filled] : '';
  }

  function startWord() {
    const picked = pickWord(random, wordLength(), state.usedWords);
    state.word = picked.word;
    state.clue = picked.clue;
    state.usedWords.add(picked.word);
    state.filled = 1;
    state.neededTimer = 0.4;
    state.decoyTimer = 0.9;
    state.bombTimer = 2.5;
    state.wildTimer = 10;
  }

  function reset() {
    state.screen = 'title';
    state.score = 0;
    state.hearts = HEARTS;
    state.level = 1;
    state.combo = 0;
    state.bestCombo = 0;
    state.wordsDone = 0;
    state.basketX = (FIELD.width - BASKET.width) / 2;
    state.neededTimer = 0.4;
    state.decoyTimer = 0.8;
    state.bombTimer = 2.5;
    state.wildTimer = 10;
    state.ambientTimer = 0.5;
    state.flash = 0;
    state.flashText = '';
    state.grace = 0;
    state.shake = 0;
    state.particles.length = 0;
    state.floaters.length = 0;
    state.message = '';
    state.messageTime = 0;
    state.usedWords.clear();
    letterPool.clear();
    startWord();
  }

  function startGame() {
    reset();
    state.screen = 'play';
  }

  function endGame() {
    state.screen = 'over';
    state.shake = 0;
    audio.play('over');
  }

  function loseHeart(kind) {
    state.hearts -= 1;
    state.combo = 0;
    state.grace = GRACE;
    state.shake = kind === KIND_BOMB ? 14 : 7;
    if (state.hearts <= 0) endGame();
  }

  function catchNeeded(letter, wild) {
    const multiplier = Math.min(1 + Math.floor(state.combo / COMBO.perStep), COMBO.maxMultiplier);
    state.combo += 1;
    if (state.combo > state.bestCombo) state.bestCombo = state.combo;
    const gained = POINTS.correct * multiplier;
    state.score += gained;
    state.filled += 1;
    const x = letter.x;
    const y = BASKET.y - 10;
    burst(x, y, wild ? '#ffd94d' : '#7be495', wild ? 22 : 14, 260);
    floater(x, y - 20, `+${gained}`, wild ? '#ffd94d' : '#7be495', multiplier > 1 ? 32 : 26);
    if (multiplier > 1 && state.combo % COMBO.perStep === 0) {
      floater(FIELD.width / 2, 300, `COMBO x${multiplier}!`, '#ffd94d', 40);
    }
    audio.play(wild ? 'wild' : 'correct');
    if (state.filled >= state.word.length) completeWord();
  }

  function completeWord() {
    const bonus = POINTS.wordBonus + POINTS.wordBonusPerLevel * state.level;
    state.score += bonus;
    state.wordsDone += 1;
    state.level = state.wordsDone + 1;
    state.flash = WORD_FLASH;
    state.flashText = `WORD COMPLETE!  +${bonus}`;
    state.combo = 0;
    burst(FIELD.width / 2, 320, '#ffd94d', 40, 420);
    audio.play('complete');
    letterPool.clear();
  }

  function catchWrong(letter) {
    burst(letter.x, BASKET.y - 10, '#ff5d5d', 12, 200);
    floater(letter.x, BASKET.y - 40, 'Wrong letter!', '#ff5d5d', 26);
    bigMessage('Wrong letter!', '#ff5d5d');
    audio.play('wrong');
    loseHeart(KIND_DECOY);
  }

  function catchBomb(letter) {
    burst(letter.x, BASKET.y - 10, '#ff8c42', 26, 340);
    floater(letter.x, BASKET.y - 40, 'BOMB!', '#ff8c42', 30);
    bigMessage('BOMB!', '#ff8c42');
    audio.play('bomb');
    loseHeart(KIND_BOMB);
  }

  function spawnNeeded() {
    if (letterPool.count(KIND_NEEDED) >= 2) return;
    letterPool.spawn(KIND_NEEDED, nextLetter(), undefined, fallSpeed(true));
  }

  function spawnDecoy() {
    let active = 0;
    for (let index = 0; index < letterPool.letters.length; index += 1) {
      if (letterPool.letters[index].active) active += 1;
    }
    if (active >= 10) return;
    const wanted = nextLetter();
    let char;
    if (random.next() < 0.45) {
      // A tempting decoy: another letter of the word, but not the next one.
      const others = [];
      for (let index = 0; index < state.word.length; index += 1) {
        if (index !== state.filled && state.word[index] !== wanted) others.push(state.word[index]);
      }
      char = others.length > 0 ? random.pick(others) : random.pick(ALPHABET);
    } else {
      do {
        char = random.pick(ALPHABET);
      } while (char === wanted);
    }
    letterPool.spawn(KIND_DECOY, char, undefined, fallSpeed(false));
  }

  function spawnBomb() {
    if (state.level < 2) return;
    letterPool.spawn(KIND_BOMB, '', undefined, fallSpeed(false) * 1.05);
  }

  function spawnWild() {
    letterPool.spawn(KIND_WILD, '★', undefined, fallSpeed(false) * 0.9);
  }

  function moveBasket(dt, input) {
    const target = input ? input.targetX() : null;
    if (target !== null && target !== undefined) {
      const centre = state.basketX + BASKET.width / 2;
      const delta = target - centre;
      const maxMove = BASKET.speed * 1.5 * dt;
      state.basketX += Math.max(-maxMove, Math.min(maxMove, delta));
    } else if (input) {
      state.basketX += input.direction() * BASKET.speed * dt;
    }
    state.basketX = Math.max(0, Math.min(FIELD.width - BASKET.width, state.basketX));
  }

  function updateFx(dt) {
    for (let index = state.particles.length - 1; index >= 0; index -= 1) {
      const particle = state.particles[index];
      particle.x += particle.vx * dt;
      particle.y += particle.vy * dt;
      particle.vy += 520 * dt;
      particle.life -= dt;
      if (particle.life <= 0) state.particles.splice(index, 1);
    }
    for (let index = state.floaters.length - 1; index >= 0; index -= 1) {
      const floaterItem = state.floaters[index];
      floaterItem.y -= 46 * dt;
      floaterItem.life -= dt * 0.9;
      if (floaterItem.life <= 0) state.floaters.splice(index, 1);
    }
    if (state.messageTime > 0) state.messageTime -= dt;
    if (state.grace > 0) state.grace -= dt;
    if (state.shake > 0) state.shake = Math.max(0, state.shake - 34 * dt);
  }

  function stepPlay(dt, input) {
    moveBasket(dt, input);
    if (state.flash > 0) {
      state.flash -= dt;
      letterPool.update(dt, state.time);
      updateFx(dt);
      if (state.flash <= 0) startWord();
      return 0;
    }
    state.neededTimer -= dt;
    state.decoyTimer -= dt;
    state.bombTimer -= dt;
    state.wildTimer -= dt;
    if (state.neededTimer <= 0) {
      spawnNeeded();
      state.neededTimer = Math.max(SPAWN.needed - 0.03 * state.level, SPAWN.neededMin) * random.range(0.85, 1.15);
    }
    if (state.decoyTimer <= 0) {
      spawnDecoy();
      state.decoyTimer = Math.max(SPAWN.decoy - 0.02 * state.level, SPAWN.decoyMin) * random.range(0.8, 1.2);
    }
    if (state.bombTimer <= 0) {
      spawnBomb();
      state.bombTimer = SPAWN.bomb * random.range(0.8, 1.3);
    }
    if (state.wildTimer <= 0) {
      spawnWild();
      state.wildTimer = SPAWN.wild * random.range(0.9, 1.2);
    }
    letterPool.update(dt, state.time);
    const caught = letterPool.caughtBy(state.basketX, BASKET.width, BASKET.y, BASKET.height);
    if (caught) {
      caught.active = false;
      const wasWord = state.filled >= state.word.length;
      if (caught.kind === KIND_NEEDED) catchNeeded(caught, false);
      else if (caught.kind === KIND_WILD) catchNeeded(caught, true);
      else if (state.grace > 0) {
        // Grace after a hit: a wrong letter or bomb just bounces off, no penalty.
        burst(caught.x, BASKET.y - 10, '#8b93a3', 6, 120);
      } else if (caught.kind === KIND_BOMB) catchBomb(caught);
      else catchWrong(caught);
      if (!wasWord && state.filled >= state.word.length) return EVENT_WORD;
    }
    updateFx(dt);
    return state.screen === 'over' ? EVENT_OVER : 0;
  }

  /**
   * Advance the game one fixed step. `input` is the input device (null on
   * the title screen's ambient fall). Returns EVENT_* flags for the loop.
   */
  function step(dt, input) {
    state.time += dt;
    if (state.screen === 'title') {
      state.ambientTimer -= dt;
      if (state.ambientTimer <= 0) {
        letterPool.spawn(KIND_DECOY, random.pick(ALPHABET), undefined, fallSpeed(false) * 0.7);
        state.ambientTimer = 0.9;
      }
      letterPool.update(dt, state.time);
      updateFx(dt);
      return 0;
    }
    if (state.screen === 'play') return stepPlay(dt, input);
    updateFx(dt);
    return 0;
  }

  return {
    state,
    letters: letterPool,
    reset,
    startGame,
    startWord,
    step,
    nextLetter,
    /** Spawn a letter of `kind` at an explicit spot (screenshot staging). */
    spawnAt(kind, char, x, y) {
      const letter = letterPool.spawn(kind, char, x, fallSpeed(false));
      if (letter) letter.y = y;
      return letter;
    },
  };
}
