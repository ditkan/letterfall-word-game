// Drawing only: the game's state and the current screen in, pixels out.
// The 1280x720 playfield is scaled to fit the window and centred, the
// margin filled with the backdrop colour. Flat shapes, gradients and canvas
// text for the HUD, the clue and the word slots, and the panels.

import { BASKET, FIELD, FONT, HEARTS, LETTER, PALETTE } from './config.js';
import { KIND_BOMB, KIND_WILD } from './letters.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

const SLOT = { size: 56, gap: 10, y: 118 };
const PANEL = { width: 680, top: 120, line: 32, bottom: 64 };

function roundRect(context, x, y, width, height, radius) {
  context.beginPath();
  context.moveTo(x + radius, y);
  context.arcTo(x + width, y, x + width, y + height, radius);
  context.arcTo(x + width, y + height, x, y + height, radius);
  context.arcTo(x, y + height, x, y, radius);
  context.arcTo(x, y, x + width, y, radius);
  context.closePath();
}

export function createRenderer(canvas) {
  const context = canvas.getContext('2d');
  const view = { scale: 1, x: 0, y: 0 };
  const fonts = new Map();
  // Fixed stars for the night sky, placed once so the backdrop never flickers.
  const stars = [];
  let starSeed = 1234567;
  for (let index = 0; index < 90; index += 1) {
    starSeed = (Math.imul(starSeed, 1103515245) + 12345) & 0x7fffffff;
    stars.push({
      x: (starSeed / 0x7fffffff) * FIELD.width,
      y: ((starSeed >> 7) % 1000) / 1000 * 420,
      size: 1 + ((starSeed >> 13) % 3) * 0.7,
      twinkle: (starSeed >> 17) % 5,
    });
  }

  function resize() {
    const ratio = window.devicePixelRatio || 1;
    const width = Math.round(window.innerWidth * ratio);
    const height = Math.round(window.innerHeight * ratio);
    canvas.width = width;
    canvas.height = height;
    view.scale = Math.min(width / FIELD.width, height / FIELD.height);
    view.x = (width - FIELD.width * view.scale) / 2;
    view.y = (height - FIELD.height * view.scale) / 2;
  }

  function text(value, x, y, size, color, align, weight) {
    const key = `${weight || ''}${size}`;
    if (!fonts.has(key)) fonts.set(key, `${weight || ''}${size}px ${FONT}`);
    context.font = fonts.get(key);
    context.fillStyle = color;
    context.textAlign = align || 'left';
    context.textBaseline = 'alphabetic';
    context.fillText(value, x, y);
  }

  function drawSky(state) {
    const gradient = context.createLinearGradient(0, 0, 0, FIELD.height);
    gradient.addColorStop(0, PALETTE.skyTop);
    gradient.addColorStop(1, PALETTE.skyBottom);
    context.fillStyle = gradient;
    context.fillRect(0, 0, FIELD.width, FIELD.height);
    context.fillStyle = '#ffffff';
    for (let index = 0; index < stars.length; index += 1) {
      const star = stars[index];
      context.globalAlpha = 0.35 + 0.45 * Math.abs(Math.sin(state.time * 0.7 + star.twinkle));
      context.fillRect(star.x, star.y, star.size, star.size);
    }
    context.globalAlpha = 1;
    context.fillStyle = PALETTE.ground;
    context.fillRect(0, FIELD.groundY, FIELD.width, FIELD.height - FIELD.groundY);
    context.fillStyle = PALETTE.groundLine;
    context.fillRect(0, FIELD.groundY, FIELD.width, 3);
  }

  function drawLetterTile(letter) {
    const half = LETTER.size / 2;
    const x = letter.x - half;
    const y = letter.y - half;
    if (letter.kind === KIND_BOMB) {
      // A dark bomb with a sparking fuse — dodge it, never catch it.
      context.fillStyle = PALETTE.bomb;
      context.beginPath();
      context.arc(letter.x, letter.y, half - 2, 0, Math.PI * 2);
      context.fill();
      context.strokeStyle = PALETTE.bombEdge;
      context.lineWidth = 3;
      context.stroke();
      context.strokeStyle = '#c9a86a';
      context.lineWidth = 3;
      context.beginPath();
      context.moveTo(letter.x + 10, letter.y - half + 6);
      context.quadraticCurveTo(letter.x + 22, letter.y - half - 6, letter.x + 30, letter.y - half - 2);
      context.stroke();
      context.fillStyle = '#ffb347';
      context.beginPath();
      context.arc(letter.x + 30, letter.y - half - 2, 5, 0, Math.PI * 2);
      context.fill();
      context.fillStyle = '#ffffff';
      context.beginPath();
      context.arc(letter.x - 8, letter.y - 8, 5, 0, Math.PI * 2);
      context.fill();
      return;
    }
    const wild = letter.kind === KIND_WILD;
    context.fillStyle = wild ? PALETTE.wild : PALETTE.tile;
    roundRect(context, x, y, LETTER.size, LETTER.size, 10);
    context.fill();
    context.strokeStyle = wild ? PALETTE.wildEdge : PALETTE.tileEdge;
    context.lineWidth = wild ? 4 : 2;
    context.stroke();
    text(letter.char, letter.x, letter.y + 13, wild ? 30 : 30, wild ? '#7a5200' : PALETTE.tileText, 'center', 'bold ');
  }

  function drawBasket(state) {
    const x = state.basketX;
    const y = BASKET.y;
    // Blink while in grace after a hit.
    if (state.grace > 0 && Math.floor(state.grace * 10) % 2 === 0) return;
    context.fillStyle = PALETTE.basketDark;
    roundRect(context, x, y, BASKET.width, BASKET.height, 8);
    context.fill();
    context.fillStyle = PALETTE.basket;
    for (let stripe = 0; stripe < 5; stripe += 1) {
      const stripeX = x + 8 + stripe * 23;
      context.fillRect(stripeX, y + 4, 11, BASKET.height - 8);
    }
    context.fillStyle = PALETTE.basketRim;
    roundRect(context, x - 4, y - 4, BASKET.width + 8, 10, 5);
    context.fill();
  }

  function drawParticles(state) {
    for (let index = 0; index < state.particles.length; index += 1) {
      const particle = state.particles[index];
      context.globalAlpha = Math.max(0, particle.life / particle.maxLife);
      context.fillStyle = particle.color;
      context.fillRect(particle.x - particle.size / 2, particle.y - particle.size / 2, particle.size, particle.size);
    }
    context.globalAlpha = 1;
  }

  function drawFloaters(state) {
    for (let index = 0; index < state.floaters.length; index += 1) {
      const floater = state.floaters[index];
      context.globalAlpha = Math.max(0, Math.min(1, floater.life));
      text(floater.text, floater.x, floater.y, floater.size, floater.color, 'center', 'bold ');
    }
    context.globalAlpha = 1;
  }

  function drawSlots(state) {
    const count = state.word.length;
    const total = count * SLOT.size + (count - 1) * SLOT.gap;
    let x = (FIELD.width - total) / 2;
    for (let index = 0; index < count; index += 1) {
      const filled = index < state.filled;
      context.fillStyle = filled ? PALETTE.tileNeeded : 'rgba(255,255,255,0.10)';
      roundRect(context, x, SLOT.y, SLOT.size, SLOT.size, 10);
      context.fill();
      context.strokeStyle = filled ? '#d9b23a' : 'rgba(255,255,255,0.35)';
      context.lineWidth = 2;
      context.stroke();
      if (filled) text(state.word[index], x + SLOT.size / 2, SLOT.y + 40, 34, PALETTE.tileText, 'center', 'bold ');
      else text('_', x + SLOT.size / 2, SLOT.y + 44, 34, 'rgba(255,255,255,0.5)', 'center', 'bold ');
      x += SLOT.size + SLOT.gap;
    }
    const next = state.filled < state.word.length ? state.word[state.filled] : '';
    if (next) text(`Catch the next letter: ${next}`, FIELD.width / 2, SLOT.y + SLOT.size + 34, 22, PALETTE.gold, 'center', 'bold ');
  }

  function drawHud(state, best) {
    text(`SCORE  ${state.score}`, 24, 38, 28, PALETTE.text, 'left', 'bold ');
    text(`LEVEL ${state.level}`, 250, 38, 24, PALETTE.muted, 'left', 'bold ');
    text(`BEST  ${Math.max(best, state.score)}`, 420, 38, 24, PALETTE.muted, 'left', 'bold ');
    let hearts = '';
    for (let index = 0; index < HEARTS; index += 1) hearts += index < state.hearts ? '♥ ' : '♡ ';
    text(hearts.trim(), FIELD.width - 24, 40, 30, PALETTE.red, 'right', 'bold ');
    if (state.combo >= 2) {
      const multiplier = Math.min(1 + Math.floor(state.combo / 4), 4);
      text(`COMBO x${multiplier}  (${state.combo} in a row)`, 24, 72, 22, PALETTE.gold, 'left', 'bold ');
    }
  }

  function drawClue(state) {
    text('RIDDLE', FIELD.width / 2, 66, 16, PALETTE.muted, 'center', 'bold ');
    text(state.clue, FIELD.width / 2, 96, 26, PALETTE.clue, 'center');
  }

  function drawPanel(title, lines, prompt) {
    const height = PANEL.top + lines.length * PANEL.line + PANEL.bottom;
    const x = (FIELD.width - PANEL.width) / 2;
    const y = (FIELD.height - height) / 2;
    context.fillStyle = 'rgba(10, 12, 30, 0.72)';
    context.fillRect(0, 0, FIELD.width, FIELD.height);
    context.fillStyle = PALETTE.panel;
    roundRect(context, x, y, PANEL.width, height, 18);
    context.fill();
    context.strokeStyle = PALETTE.panelEdge;
    context.lineWidth = 3;
    context.stroke();
    text(title, FIELD.width / 2, y + 76, 52, PALETTE.text, 'center', 'bold ');
    for (let index = 0; index < lines.length; index += 1) {
      const line = lines[index];
      if (line === '') continue;
      const color = line.startsWith('★') || line.startsWith('TWIST') ? PALETTE.gold : PALETTE.muted;
      const size = line.startsWith('★') || line.startsWith('TWIST') ? 24 : 21;
      text(line, FIELD.width / 2, y + PANEL.top + index * PANEL.line, size, color, 'center', line.startsWith('★') || line.startsWith('TWIST') ? 'bold ' : '');
    }
    text(prompt, FIELD.width / 2, y + height - 36, 24, PALETTE.gold, 'center', 'bold ');
  }

  const TITLE_LINES = [
    'TWIST: catch the letters in order — the word is a riddle!',
    '',
    'Read the riddle. Its first letter is already shown.',
    'Steer the basket and catch the NEXT letter the word needs.',
    'Wrong letter or bomb = lose a heart. You have 3 hearts.',
    '★ Golden star fills any slot — combos multiply points.',
    'Finish the word for a bonus — next word is longer and faster.',
    '',
    'Move:  ←  →  or  A / D  —  or steer with the mouse.',
    'Pause: P      Start / again: Space or click.',
  ];
  const OVER_LINES = ['', '', '', '', ''];

  /** Paint one frame: the field, then the HUD or a panel for the screen the game is on. */
  function draw(game, screen, best) {
    const state = game.state;
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.fillStyle = PALETTE.backdrop;
    context.fillRect(0, 0, canvas.width, canvas.height);
    const shakeX = state.shake > 0 ? (Math.random() * 2 - 1) * state.shake : 0;
    const shakeY = state.shake > 0 ? (Math.random() * 2 - 1) * state.shake : 0;
    context.setTransform(view.scale, 0, 0, view.scale, view.x + shakeX * view.scale, view.y + shakeY * view.scale);
    drawSky(state);
    const letters = game.letters.letters;
    for (let index = 0; index < letters.length; index += 1) {
      if (letters[index].active) drawLetterTile(letters[index]);
    }
    if (screen === SCREEN_TITLE) {
      drawBasket(state);
      drawPanel('LETTERFALL', TITLE_LINES, 'Press Space or click to play');
      return;
    }
    drawBasket(state);
    drawParticles(state);
    drawFloaters(state);
    if (screen === SCREEN_PLAY) {
      drawHud(state, best);
      drawClue(state);
      drawSlots(state);
      if (state.flash > 0) {
        context.fillStyle = 'rgba(10, 12, 30, 0.45)';
        context.fillRect(0, 0, FIELD.width, FIELD.height);
        text(state.flashText, FIELD.width / 2, FIELD.height / 2 - 10, 54, PALETTE.gold, 'center', 'bold ');
        text('Get ready for the next word…', FIELD.width / 2, FIELD.height / 2 + 40, 24, PALETTE.text, 'center');
      } else if (state.messageTime > 0) {
        context.globalAlpha = Math.min(1, state.messageTime);
        text(state.message, FIELD.width / 2, 400, 46, state.messageColor || PALETTE.red, 'center', 'bold ');
        context.globalAlpha = 1;
      }
      return;
    }
    drawHud(state, best);
    if (screen === SCREEN_PAUSED) {
      drawPanel('Paused', ['The letters will wait for you.'], 'Press P to keep playing');
      return;
    }
    if (screen === SCREEN_OVER) {
      OVER_LINES[0] = `Final score: ${state.score}`;
      OVER_LINES[1] = `Words completed: ${state.wordsDone}`;
      OVER_LINES[2] = `Best combo: ${state.bestCombo} in a row`;
      OVER_LINES[3] = `Best score: ${Math.max(best, state.score)}`;
      OVER_LINES[4] = state.score >= Math.max(best, state.score) && state.score > 0 ? '★ New best score! ★' : '';
      drawPanel('GAME OVER', OVER_LINES, 'Press Space or click to play again');
    }
  }

  resize();
  window.addEventListener('resize', resize);
  return { draw };
}
