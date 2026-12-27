import { describe, expect, test } from 'vitest';
import { autopilot } from './autopilot';
import { Clock, createGame, type Game, isHazard, MAX_HEARTS, MAX_SLICES, rollValue, step, STEP, type Steering, type Thing } from './sim';

const still: Steering = { axis: 0, target: null };

const idle = () => still;

/** Feeds frames of the given lengths to the clock and counts the steps. */
function play(game: Game, frames: number[], steer: (game: Game) => Steering) {
  const clock = new Clock();
  let steps = 0;
  for (const seconds of frames) {
    clock.advance(seconds, () => {
      step(game, steer(game));
      steps++;
    });
  }
  return steps;
}

const thing = (kind: Thing['kind'], at: number, x = 0): Thing => ({ id: 0, kind, at, x, sweep: 0, phase: 0, done: false, passed: false });

/** A belt with only the given things on it. */
function belt(...things: Thing[]) {
  const game = createGame(1);
  game.nextRow = Infinity;
  game.things = things;
  return game;
}

const run = (game: Game, seconds: number, steering = still) => {
  for (let i = 0; i < seconds / STEP; i++) step(game, steering);
};

const slices = (count: number, x = 0) => Array.from({ length: count }, () => ({ x, before: x, filling: 'salmon' as const }));

describe('time', () => {
  test('the same seed and steering give the same run at any frame rate', () => {
    const sixty = createGame(7);
    for (let i = 0; i < 1800; i++) step(sixty, autopilot(sixty));
    for (const fps of [24, 144, 240]) {
      const game = createGame(7);
      const clock = new Clock();
      let steps = 0;
      while (steps < 1800) {
        clock.advance(1 / fps, () => {
          if (steps++ < 1800) step(game, autopilot(game));
        });
      }
      expect(game).toEqual(sixty);
    }
    expect(sixty.score).toBeGreaterThan(0);
  });

  test('real time and game time agree', () => {
    for (const fps of [20, 60, 165]) {
      const steps = play(createGame(1), Array(fps * 10).fill(1 / fps), idle);
      expect(Math.abs(steps * STEP - 10)).toBeLessThan(0.05);
    }
  });

  test('a long pause does not make the game run away', () => {
    expect(play(createGame(1), [3600], idle) * STEP).toBeLessThanOrEqual(0.25);
    expect(play(createGame(1), [-5], idle)).toBe(0);
  });

  test('different seeds give different belts', () => {
    const [a, b] = [createGame(1), createGame(2)];
    step(a, still);
    step(b, still);
    expect(a.things).not.toEqual(b.things);
  });
});

describe('rules', () => {
  test('a filling adds a slice and points', () => {
    const game = belt(thing('tuna', 3));
    run(game, 1);
    expect(game.slices).toHaveLength(1);
    expect(game.slices[0].filling).toBe('tuna');
    expect(game.score).toBe(10);
  });

  test('a full roll stops growing and pays more', () => {
    const game = belt(thing('tuna', 3));
    game.slices = slices(MAX_SLICES);
    run(game, 1);
    expect(game.slices).toHaveLength(MAX_SLICES);
    expect(game.score).toBe(50);
  });

  test('a longer roll is worth more than the same slices served in two halves', () => {
    expect(rollValue(8)).toBeGreaterThan(2 * rollValue(4));
  });

  test('a plate serves the roll and raises the multiplier, up to 5', () => {
    const game = belt(thing('plate', 3));
    game.slices = slices(4);
    game.multiplier = 5;
    run(game, 1);
    expect(game.score).toBe(rollValue(4) * 5);
    expect(game.slices).toHaveLength(0);
    expect(game.multiplier).toBe(5);
  });

  test('an empty roll leaves the plate alone', () => {
    const game = belt(thing('plate', 3));
    run(game, 1);
    expect(game.score).toBe(0);
    expect(game.events).toEqual([]);
  });

  test('a hit costs one heart, half the roll and the multiplier, then protects for a moment', () => {
    const game = belt(thing('wasabi', 3), thing('bottle', 5));
    game.slices = slices(6);
    game.multiplier = 3;
    run(game, 1.2);
    expect(game.hearts).toBe(MAX_HEARTS - 1);
    expect(game.slices).toHaveLength(3);
    expect(game.multiplier).toBe(1);
  });

  test('a late dodge clips the tail but costs no heart', () => {
    const game = belt(thing('wasabi', 5));
    game.slices = slices(10);
    game.time = 75; // well into a run, so the belt is fast
    run(game, 0.2);
    run(game, 0.8, { axis: 1, target: null });
    expect(game.hearts).toBe(MAX_HEARTS);
    expect(game.slices.length).toBeLessThan(10);
    expect(game.events.some((event) => event.type === 'clip')).toBe(true);
  });

  test('an early dodge keeps the whole tail', () => {
    const game = belt(thing('wasabi', 14));
    game.slices = slices(10);
    run(game, 3, { axis: 1, target: null });
    expect(game.slices).toHaveLength(10);
  });

  test('three hits end the game and it stays ended', () => {
    const game = belt(thing('wasabi', 3), thing('wasabi', 25), thing('wasabi', 50));
    run(game, 12);
    expect(game.over).toBe(true);
    expect(game.events.at(-1)).toEqual({ type: 'over' });
    const { distance } = game;
    run(game, 1);
    expect(game.distance).toBe(distance);
  });
});

describe('the belt', () => {
  test('gets faster but every row can be passed', () => {
    for (let seed = 1; seed <= 8; seed++) {
      const game = createGame(seed);
      while (!game.over && game.time < 180) step(game, autopilot(game));
      expect(game.over).toBe(false);
      expect(game.speed).toBeGreaterThan(14);
      expect(game.things.length).toBeLessThan(60);
    }
  }, 30_000); // simulates 24 minutes, which is slow on a busy machine

  test('always leaves a gap wide enough for the head', () => {
    const game = createGame(3);
    const rows = new Map<number, Thing[]>();
    for (let i = 0; i < 60 * 120; i++) {
      game.safe = 1;
      step(game, still);
      for (const item of game.things) {
        if (isHazard(item.kind)) rows.set(item.at, [...(rows.get(item.at) ?? []).filter((other) => other.id !== item.id), item]);
      }
    }
    expect(rows.size).toBeGreaterThan(80);
    for (const row of rows.values()) {
      const open = [-2.2, -1.1, 0, 1.1, 2.2].some((x) => row.every((item) => Math.abs(item.x - x) - item.sweep > 0.75));
      expect(open).toBe(true);
    }
  });

  test('doing nothing ends the game', () => {
    for (let seed = 1; seed <= 10; seed++) {
      const game = createGame(seed);
      run(game, 120);
      expect(game.over).toBe(true);
    }
  });
});
