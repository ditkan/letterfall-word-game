// The screenshot scenes behind ?shot=1..4. Each one plays the real rules
// forward from a fresh game for a fixed number of steps, steered by a simple
// autopilot (chase the lowest needed letter, dodge low bombs), so the frame
// is what a short game really looks like and the same seed always gives the
// same frame.
//
//   1 — the how-to-play screen
//   2 — mid-game, slots half filled, letters raining
//   3 — a golden wild letter falling while a combo is running
//   4 — game over, after a reckless run that keeps catching the wrong letters

import { BASKET, FIELD, STEP } from './config.js';
import { KIND_BOMB, KIND_DECOY, KIND_NEEDED, KIND_WILD } from './letters.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const TITLE_SECONDS = 4;
const PLAY_SECONDS = 20;
const END_LIMIT_SECONDS = 600;

/** Steer toward `targetX` (a field x), or hold still when already there. */
function steerToward(state, targetX) {
  const centre = state.basketX + BASKET.width / 2;
  if (targetX > centre + 10) return 1;
  if (targetX < centre - 10) return -1;
  return 0;
}

/** The lowest falling letter of `kind`, or null when none is falling. */
function lowestLetter(game, kind) {
  let found = null;
  const letters = game.letters.letters;
  for (let index = 0; index < letters.length; index += 1) {
    const letter = letters[index];
    if (!letter.active || letter.kind !== kind) continue;
    if (found === null || letter.y > found.y) found = letter;
  }
  return found;
}

/**
 * The careful pilot: chase the lowest needed letter, and step aside when a
 * wrong letter or a bomb is about to land on the basket — unless the needed
 * letter is landing at the same moment, in which case it stays to catch it.
 * While the needed letter is still high, it waits in the nearest safe spot
 * instead of sitting under the letter, so decoys rarely rain onto it.
 */
function carefulPilot(game) {
  const state = game.state;
  const centre = state.basketX + BASKET.width / 2;
  const needed = lowestLetter(game, KIND_NEEDED);
  const neededTime = needed ? (BASKET.y - needed.y) / Math.max(1, needed.vy) : Infinity;
  const threat = imminentThreat(game, centre, 0.7);
  if (threat && neededTime > 0.5) return threat.x > centre ? -1 : 1;
  if (needed && neededTime <= 1.6) return steerToward(state, needed.x);
  if (needed) {
    const safeX = nearestSafeX(game, centre);
    if (safeX !== null) return steerToward(state, safeX);
    return 0;
  }
  return steerToward(state, FIELD.width / 2);
}

/** The harmful letter about to land on `centre` within `horizon` seconds, or null. */
function imminentThreat(game, centre, horizon) {
  let threat = null;
  let threatTime = Infinity;
  const letters = game.letters.letters;
  for (let index = 0; index < letters.length; index += 1) {
    const letter = letters[index];
    if (!letter.active || (letter.kind !== KIND_DECOY && letter.kind !== KIND_BOMB)) continue;
    if (Math.abs(letter.x - centre) > BASKET.width / 2 + 20) continue;
    const time = (BASKET.y - letter.y) / Math.max(1, letter.vy);
    if (time > 0 && time < threatTime) {
      threatTime = time;
      threat = letter;
    }
  }
  return threatTime < horizon ? threat : null;
}

/** The nearest field x where no harmful letter will land within 1.2 s, or null. */
function nearestSafeX(game, centre) {
  const letters = game.letters.letters;
  let best = null;
  let bestDistance = Infinity;
  for (let x = 70; x <= FIELD.width - 70; x += 70) {
    let safe = true;
    for (let index = 0; index < letters.length; index += 1) {
      const letter = letters[index];
      if (!letter.active || (letter.kind !== KIND_DECOY && letter.kind !== KIND_BOMB)) continue;
      const time = (BASKET.y - letter.y) / Math.max(1, letter.vy);
      if (time > 0 && time < 1.2 && Math.abs(letter.x - x) < BASKET.width / 2 + 30) {
        safe = false;
        break;
      }
    }
    if (safe) {
      const distance = Math.abs(x - centre);
      if (distance < bestDistance) {
        bestDistance = distance;
        best = x;
      }
    }
  }
  return best;
}

/** The reckless pilot: chase the nearest wrong letter or bomb, never the right one. */
function recklessPilot(game) {
  const state = game.state;
  const centre = state.basketX + BASKET.width / 2;
  let target = null;
  let targetY = -Infinity;
  const letters = game.letters.letters;
  for (let index = 0; index < letters.length; index += 1) {
    const letter = letters[index];
    if (!letter.active || (letter.kind !== KIND_DECOY && letter.kind !== KIND_BOMB)) continue;
    if (letter.y > targetY) {
      targetY = letter.y;
      target = letter;
    }
  }
  if (target) return steerToward(state, target.x);
  return 0;
}

function inputFor(pilot, game) {
  return {
    direction() {
      return pilot(game);
    },
    targetX() {
      return null;
    },
  };
}

function runSteps(game, seconds, pilot) {
  const input = inputFor(pilot, game);
  const steps = Math.floor(seconds / STEP);
  for (let index = 0; index < steps; index += 1) {
    const events = game.step(STEP, input);
    if (game.state.screen === 'over') return true;
    void events;
  }
  return game.state.screen === 'over';
}

/**
 * Set `game` to the named scene ('1', '2', '3' or '4'; any other name is '1')
 * and return the screen to draw over it and the best score to show.
 */
export function stageShot(name, game) {
  game.reset();
  if (name !== '2' && name !== '3' && name !== '4') {
    runSteps(game, TITLE_SECONDS, () => 0);
    return { screen: SCREEN_TITLE, best: 0 };
  }
  if (name === '2') {
    game.startGame();
    runSteps(game, PLAY_SECONDS, carefulPilot);
    const over = game.state.screen === 'over';
    return { screen: over ? SCREEN_OVER : SCREEN_PLAY, best: game.state.score };
  }
  if (name === '3') {
    game.startGame();
    // Play carefully until a combo is running (two correct catches in a
    // row), then drop a golden wild letter right above the basket and let
    // it fall into view. A run that ends early is restarted once.
    for (let attempt = 0; attempt < 2 && game.state.combo < 2; attempt += 1) {
      if (attempt > 0) {
        game.reset();
        game.startGame();
      }
      const input = inputFor(carefulPilot, game);
      let waited = 0;
      while (game.state.combo < 2 && waited < 45 && game.state.screen === 'play') {
        game.step(STEP, input);
        waited += STEP;
      }
    }
    const input = inputFor(carefulPilot, game);
    const centre = game.state.basketX + BASKET.width / 2;
    game.spawnAt(KIND_WILD, '★', centre, 180);
    for (let index = 0; index < Math.floor(0.55 / STEP); index += 1) game.step(STEP, input);
    const over = game.state.screen === 'over';
    return { screen: over ? SCREEN_OVER : SCREEN_PLAY, best: game.state.score };
  }
  // name === '4': play well for a while first, so the game over shows a
  // real score, then turn reckless until the hearts run out.
  game.startGame();
  runSteps(game, 12, carefulPilot);
  const reckless = inputFor(recklessPilot, game);
  let elapsed = 0;
  while (game.state.screen === 'play' && elapsed < END_LIMIT_SECONDS) {
    game.step(STEP, reckless);
    elapsed += STEP;
  }
  return { screen: SCREEN_OVER, best: game.state.score };
}
