// The word bank: 60 original riddle clues, written for this game —
// common English words, 4 to 8 letters, grouped by length so the words grow
// with the level. Each clue is a short riddle; the first letter is revealed
// on screen and the player catches the rest, in order.

export const WORDS = [
  // ---- 4 letters ----
  { word: 'SNOW', clue: 'It falls from the sky in winter, white and cold' },
  { word: 'RAIN', clue: 'It falls from clouds and makes puddles' },
  { word: 'MOON', clue: 'It lights the night and changes shape' },
  { word: 'STAR', clue: 'It twinkles in the night sky' },
  { word: 'FISH', clue: 'It swims, has fins, and never blinks' },
  { word: 'BIRD', clue: 'It sings at dawn and flies with feathers' },
  { word: 'CAKE', clue: 'Sweet, baked, and candles sit on top of it' },
  { word: 'BOOK', clue: 'It holds a story between two covers' },
  { word: 'DOOR', clue: 'You knock on it before you walk through' },
  { word: 'FIRE', clue: 'It warms you, lights the dark, and must be watched' },
  { word: 'WIND', clue: 'You cannot see it, but it bends the trees' },
  { word: 'LEAF', clue: 'It grows on a branch and turns gold in autumn' },
  // ---- 5 letters ----
  { word: 'APPLE', clue: 'Red or green, it keeps the doctor away' },
  { word: 'BEACH', clue: 'Sand, waves, and a place to build castles' },
  { word: 'CLOUD', clue: 'A white ship that sails across the sky' },
  { word: 'DREAM', clue: 'A movie your mind plays while you sleep' },
  { word: 'EAGLE', clue: 'A sharp-eyed hunter that rules the sky' },
  { word: 'FLAME', clue: 'The dancing tongue of a candle' },
  { word: 'GRAPE', clue: 'A tiny fruit that grows in bunches on a vine' },
  { word: 'HEART', clue: 'It beats in your chest and loves without rest' },
  { word: 'LIGHT', clue: 'It chases the dark away at the flick of a switch' },
  { word: 'MUSIC', clue: 'It has a beat you can hum but cannot hold' },
  { word: 'OCEAN', clue: 'A salty giant that covers most of the world' },
  { word: 'PIANO', clue: 'Black and white keys that sing when touched' },
  // ---- 6 letters ----
  { word: 'BANANA', clue: 'Yellow, curved, and monkeys love it' },
  { word: 'CAMERA', clue: 'It catches a moment and keeps it forever' },
  { word: 'CASTLE', clue: 'A stone home for kings, with towers and a moat' },
  { word: 'DRAGON', clue: 'A fire-breathing beast of old tales' },
  { word: 'FLOWER', clue: 'It blooms in spring and bees cannot resist it' },
  { word: 'GUITAR', clue: 'Six strings and a song in its wooden belly' },
  { word: 'ISLAND', clue: 'Land with water all around it' },
  { word: 'JUNGLE', clue: 'A wild green maze where monkeys swing' },
  { word: 'BRIDGE', clue: 'It lets you walk over water' },
  { word: 'MARKET', clue: 'Stalls, shouting sellers, and fresh bread' },
  { word: 'ORANGE', clue: 'A fruit and a colour, both the same name' },
  { word: 'ROCKET', clue: 'It blasts off with fire and reaches the stars' },
  // ---- 7 letters ----
  { word: 'BALLOON', clue: 'It floats up if you let go of the string' },
  { word: 'CAPTAIN', clue: 'The one who steers the ship' },
  { word: 'DIAMOND', clue: 'The hardest gem, born under pressure' },
  { word: 'PENGUIN', clue: 'A bird in a tuxedo that cannot fly, but swims' },
  { word: 'FREEDOM', clue: 'The right to choose your own road' },
  { word: 'GIRAFFE', clue: 'The tallest animal, with a neck like a tower' },
  { word: 'HORIZON', clue: 'The line where the sky meets the sea' },
  { word: 'ICEBERG', clue: 'A frozen mountain that hides most of itself' },
  { word: 'JOURNEY', clue: 'A long trip from here to somewhere new' },
  { word: 'KITCHEN', clue: 'The room where dinner is born' },
  { word: 'LIBRARY', clue: 'A quiet house full of borrowed stories' },
  { word: 'MYSTERY', clue: 'A puzzle with the answer hidden inside' },
  // ---- 8 letters ----
  { word: 'MOUNTAIN', clue: 'It touches the clouds and wears a snowy hat' },
  { word: 'SUNSHINE', clue: 'Warm light that makes flowers turn their heads' },
  { word: 'FOOTBALL', clue: 'A game of goals, kicked around a field' },
  { word: 'BIRTHDAY', clue: 'Once a year, cake and candles celebrate you' },
  { word: 'TREASURE', clue: 'Gold and jewels buried where X marks the spot' },
  { word: 'ELEPHANT', clue: 'The biggest land animal, with a trunk for a nose' },
  { word: 'BACKPACK', clue: 'It carries your books on your shoulders' },
  { word: 'FIREWORK', clue: 'It bursts in the night sky in sparks of colour' },
  { word: 'STARFISH', clue: 'A five-armed creature that lives on the sea floor' },
  { word: 'KEYBOARD', clue: 'Rows of keys that turn taps into words' },
  { word: 'SANDWICH', clue: 'Bread on both sides, something tasty between' },
  { word: 'SEAHORSE', clue: 'A tiny horse that swims upright in the sea' },
];

/** Words of exactly `length` letters, in bank order. */
export function wordsOfLength(length) {
  return WORDS.filter((entry) => entry.word.length === length);
}

/**
 * Pick a word of `length` letters that is not in `used` (a Set of words).
 * Falls back to any word of that length once all have been used.
 */
export function pickWord(random, length, used) {
  const pool = wordsOfLength(length);
  const fresh = pool.filter((entry) => !used.has(entry.word));
  const choice = random.pick(fresh.length > 0 ? fresh : pool);
  return { word: choice.word, clue: choice.clue };
}
