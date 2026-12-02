// LETTERFALL — every tuning number and colour in one place.
// The playfield is a fixed 1280x720 logical area; the renderer scales it to
// the window, so no rule below depends on the screen size.

export const FIELD = { width: 1280, height: 720, groundY: 668 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

/** Hearts a player starts with; one wrong catch or one bomb costs one heart. */
export const HEARTS = 3;

export const BASKET = {
  width: 124,
  height: 26,
  y: 636,
  speed: 640,
};

export const LETTER = {
  size: 46,
  /** Base fall speed in px/s; grows with the level. */
  speed: 150,
  speedPerLevel: 18,
  speedJitter: 34,
  wobble: 26,
};

/** Spawn pacing, in seconds. */
export const SPAWN = {
  /** How often the next needed letter is guaranteed to rain down. */
  needed: 1.15,
  neededMin: 0.8,
  /** How often a decoy (wrong) letter rains down. */
  decoy: 0.85,
  decoyMin: 0.45,
  /** From level 2, how often a bomb letter appears. */
  bomb: 3.6,
  /** How often the rare golden wild letter appears. */
  wild: 19,
};

export const POINTS = {
  /** Points for catching the next letter the word needs. */
  correct: 100,
  /** Extra points when a word is completed, plus per-level bonus. */
  wordBonus: 250,
  wordBonusPerLevel: 50,
};

/** Combo multiplier grows one step per 4 correct catches in a row, capped here. */
export const COMBO = { perStep: 4, maxMultiplier: 4 };

/** Seconds the "WORD COMPLETE!" flash holds before the next word. */
export const WORD_FLASH = 1.4;

/** Seconds of grace after a wrong catch or a bomb, during which they cannot hurt again. */
export const GRACE = 1.0;

/** Word length by level: level 1 plays 4-letter words, growing to 8-letter words. */
export const LEVEL = { minLength: 4, maxLength: 8 };

export const PALETTE = {
  backdrop: '#0d1026',
  skyTop: '#141a3d',
  skyBottom: '#2a2350',
  ground: '#1c1433',
  groundLine: '#4a3a6b',
  basket: '#e8a34c',
  basketDark: '#b97a2e',
  basketRim: '#f7c873',
  tile: '#f4f1e6',
  tileEdge: '#c9c2a8',
  tileText: '#23203a',
  tileNeeded: '#ffe066',
  bomb: '#2b2b33',
  bombEdge: '#55555f',
  wild: '#ffd94d',
  wildEdge: '#b8860b',
  panel: '#1d2347',
  panelEdge: '#4d5aa8',
  text: '#f2f0ff',
  muted: '#a9a8c9',
  gold: '#ffd94d',
  red: '#ff5d5d',
  green: '#7be495',
  clue: '#cfe8ff',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best score is kept between visits (this browser only). */
export const BEST_KEY = 'letterfall.best';
