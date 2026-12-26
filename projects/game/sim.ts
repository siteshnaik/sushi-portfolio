// The rules. No drawing, no clock, no DOM: the same seed and the same steering always give the same run.
// Lengths are metres along the belt. The dragon's head stays at z = 0 and the belt moves towards +z.

export const STEP = 1 / 60;
export const SPACING = 0.5; // between two slices
export const MAX_SLICES = 14;
export const MAX_HEARTS = 3;
export const MAX_MULTIPLIER = 5;
export const EDGE = 2.4; // how far the head can go to each side
export const AHEAD = 48; // how far ahead the belt is filled
export const LEVEL_LENGTH = 170;

const LANE = 1.1;
const LANES = [-2, -1, 0, 1, 2];
const TOP_SPEED = 8.5; // sideways
const FOLLOW = 9; // how eagerly a slice follows the one in front, lower means a wider swing
const BEHIND = 9; // things this far past the head are forgotten

export const FILLINGS = ['salmon', 'tuna', 'tamago'] as const;
export type Filling = (typeof FILLINGS)[number];
export type Hazard = 'wasabi' | 'bottle' | 'chopsticks';

export interface Thing {
  id: number;
  kind: Filling | Hazard | 'plate';
  at: number;
  x: number;
  /** Chopsticks swing this far to each side of x. */
  sweep: number;
  phase: number;
  /** Eaten, served or already hit: it no longer touches anything. */
  done: boolean;
  passed: boolean;
}

export interface Slice {
  x: number;
  before: number;
  filling: Filling;
}

export type GameEvent =
  | { type: 'collect'; x: number; points: number; filling: Filling; thing: number }
  | { type: 'serve'; x: number; points: number; slices: Slice[]; multiplier: number }
  | { type: 'clip'; x: number; index: number; slices: Slice[] }
  | { type: 'hurt'; x: number; slices: Slice[]; hearts: number }
  | { type: 'close'; x: number; points: number }
  | { type: 'level'; level: number }
  | { type: 'over' };

/** Keys set `axis`. A mouse or finger sets `target`, the place to fly to. */
export interface Steering {
  axis: number;
  target: number | null;
}

export interface Game {
  seed: number;
  time: number;
  distance: number;
  distanceBefore: number;
  speed: number;
  x: number;
  xBefore: number;
  drift: number;
  slices: Slice[];
  hearts: number;
  /** Seconds left in which nothing can hurt the dragon. */
  safe: number;
  score: number;
  multiplier: number;
  level: number;
  over: boolean;
  things: Thing[];
  row: number;
  nextRow: number;
  freeLane: number;
  nextId: number;
  /** What happened since the drawing side last emptied this list. */
  events: GameEvent[];
}

export const createGame = (seed: number): Game => ({
  seed: seed >>> 0,
  time: 0,
  distance: 0,
  distanceBefore: 0,
  speed: 7,
  x: 0,
  xBefore: 0,
  drift: 0,
  slices: [],
  hearts: MAX_HEARTS,
  safe: 0,
  score: 0,
  multiplier: 1,
  level: 1,
  over: false,
  things: [],
  row: 0,
  nextRow: 16,
  freeLane: 0,
  nextId: 1,
  events: [],
});

/** Serving 1, 2, 3, 4 slices is worth 10, 30, 60, 100, so one long roll beats many short ones. */
export const rollValue = (slices: number) => 5 * slices * (slices + 1);

export const thingX = (thing: Thing, distance: number) =>
  thing.sweep === 0 ? thing.x : thing.x + thing.sweep * Math.sin((thing.at - distance) * 0.3 + thing.phase);

export const isHazard = (kind: Thing['kind']): kind is Hazard =>
  kind === 'wasabi' || kind === 'bottle' || kind === 'chopsticks';

/** mulberry32: small, and the whole state is one number. */
function random(game: Game) {
  game.seed = (game.seed + 0x6d2b79f5) >>> 0;
  let t = game.seed;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

const pick = <T>(game: Game, list: readonly T[]) => list[Math.floor(random(game) * list.length)];

function put(game: Game, kind: Thing['kind'], at: number, x: number, sweep = 0) {
  const phase = sweep ? random(game) * Math.PI * 2 : 0;
  game.things.push({ id: game.nextId++, kind, at, x, sweep, phase, done: false, passed: false });
}

/** One row of the belt. Every row leaves `freeLane` open, at most two lanes from the last one. */
function addRow(game: Game) {
  const at = game.nextRow;
  const row = game.row++;
  const gap = 5.6 + game.level * 0.35;
  game.nextRow += gap;

  const from = game.freeLane;
  game.freeLane = pick(game, LANES.filter((lane) => Math.abs(lane - from) <= 2));
  const free = game.freeLane;

  if (random(game) < 0.55) put(game, pick(game, FILLINGS), at - gap / 2, ((from + free) / 2) * LANE);

  if (row % 9 === 5) {
    put(game, 'plate', at, pick(game, [-1.5, 1.5]) * LANE);
    return;
  }
  if (row < 3 || random(game) < 0.5) put(game, pick(game, FILLINGS), at, free * LANE);
  if (row < 3) return;

  const others = LANES.filter((lane) => lane !== free);
  let wanted = Math.min(4, 1 + Math.floor(random(game) * Math.min(4, 1 + row / 9)));

  // Two free lanes next to each other leave room for chopsticks to swing.
  const pairs = others.filter((lane) => others.includes(lane + 1));
  if (row > 9 && random(game) < 0.35) {
    const lane = pick(game, pairs);
    put(game, 'chopsticks', at, (lane + 0.5) * LANE, LANE / 2);
    others.splice(others.indexOf(lane), 2);
    wanted -= 2;
  }
  for (; wanted > 0 && others.length > 0; wanted--) {
    const [lane] = others.splice(Math.floor(random(game) * others.length), 1);
    put(game, random(game) < 0.6 ? 'wasabi' : 'bottle', at, lane * LANE);
    // Bait: a filling right behind the danger, for players who trust their tail.
    if (random(game) < 0.18) put(game, pick(game, FILLINGS), at + 1.8, lane * LANE);
  }
}

function hurt(game: Game, x: number) {
  game.hearts--;
  game.safe = 1.8;
  game.multiplier = 1;
  game.events.push({ type: 'hurt', x, hearts: game.hearts, slices: game.slices.splice(Math.floor(game.slices.length / 2)) });
  if (game.hearts === 0) {
    game.over = true;
    game.events.push({ type: 'over' });
  }
}

function touch(game: Game, thing: Thing) {
  const x = thingX(thing, game.distance);
  const z = game.distance - thing.at;
  const aside = Math.abs(x - game.x);
  const { kind } = thing;

  if (kind === 'plate') {
    if (Math.abs(z) < 0.8 && aside < 1.05 && game.slices.length > 0) {
      thing.done = true;
      const slices = game.slices.splice(0);
      const points = rollValue(slices.length) * game.multiplier;
      game.score += points;
      if (slices.length >= 4) game.multiplier = Math.min(MAX_MULTIPLIER, game.multiplier + 1);
      game.events.push({ type: 'serve', x, points, slices, multiplier: game.multiplier });
    }
    return;
  }

  if (!isHazard(kind)) {
    if (Math.abs(z) < 0.6 && aside < 0.85) {
      thing.done = true;
      const full = game.slices.length >= MAX_SLICES;
      const points = (full ? 50 : 10) * game.multiplier;
      game.score += points;
      if (!full) {
        const end = game.slices.at(-1)?.x ?? game.x;
        game.slices.push({ x: end, before: end, filling: kind });
      }
      game.events.push({ type: 'collect', x, points, filling: kind, thing: thing.id });
    }
    return;
  }

  if (game.safe === 0) {
    if (Math.abs(z) < 0.5 && aside < 0.72) {
      thing.done = true;
      hurt(game, x);
      return;
    }
    const index = game.slices.findIndex(
      (slice, i) => Math.abs(z - (i + 1) * SPACING) < 0.4 && Math.abs(x - slice.x) < 0.62,
    );
    if (index >= 0) {
      thing.done = true;
      game.events.push({ type: 'clip', x, index, slices: game.slices.splice(index) });
      return;
    }
  }
  if (!thing.passed && z >= 0.5) {
    thing.passed = true;
    if (aside < 1.02 && game.safe === 0) {
      const points = 25 * game.multiplier;
      game.score += points;
      game.events.push({ type: 'close', x: (x + game.x) / 2, points });
    }
  }
}

/** Moves the game forward by exactly one STEP. */
export function step(game: Game, steering: Steering) {
  if (game.over) return;
  game.time += STEP;
  game.safe = Math.max(0, game.safe - STEP);

  game.speed = 7 + 10 * (1 - Math.exp(-game.time / 90));
  game.distanceBefore = game.distance;
  game.distance += game.speed * STEP * (1 - Math.min(0.4, game.safe * 0.3)); // a short breather after a hit

  const level = 1 + Math.floor(game.distance / LEVEL_LENGTH);
  if (level !== game.level) {
    game.level = level;
    game.events.push({ type: 'level', level });
  }

  const wish = steering.target === null ? steering.axis * TOP_SPEED : (steering.target - game.x) * 16;
  game.drift += (Math.max(-TOP_SPEED, Math.min(TOP_SPEED, wish)) - game.drift) * 0.3;
  game.xBefore = game.x;
  game.x = Math.max(-EDGE, Math.min(EDGE, game.x + game.drift * STEP));

  let ahead = game.x;
  for (const slice of game.slices) {
    slice.before = slice.x;
    slice.x += (ahead - slice.x) * FOLLOW * STEP;
    ahead = slice.x;
  }

  while (game.nextRow < game.distance + AHEAD) addRow(game);
  for (const thing of game.things) {
    if (!thing.done && !game.over && thing.at - game.distance < 1) touch(game, thing);
  }
  game.things = game.things.filter((thing) => thing.at > game.distance - BEHIND);
}

/** Turns uneven frames into equal steps. A long pause counts as a quarter of a second at most. */
export class Clock {
  private left = 0;

  /** Returns how far we are between the last step and the next one, from 0 to 1. */
  advance(seconds: number, run: () => void) {
    this.left += Math.min(Math.max(seconds, 0), 0.25);
    while (this.left >= STEP) {
      this.left -= STEP;
      run();
    }
    return this.left / STEP;
  }
}
