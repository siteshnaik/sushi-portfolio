import { describe, expect, it } from 'vitest';
import { createScheduler, LOOK_AHEAD, stepDuration } from './scheduler';

function setup(tempo = 120) {
  const clock = { time: 0, tempo };
  const notes: { step: number; time: number }[] = [];
  const tick = createScheduler({
    now: () => clock.time,
    tempo: () => clock.tempo,
    onStep: (step, time) => notes.push({ step, time }),
  });
  const run = (until: number) => {
    while (clock.time < until) {
      tick();
      clock.time += 0.025;
    }
  };
  return { clock, notes, tick, run };
}

const gaps = (notes: { time: number }[]) => notes.slice(1).map((n, i) => n.time - notes[i].time);

describe('scheduler', () => {
  it('places sixteenth notes at the tempo and wraps after 16 steps', () => {
    const { notes, run } = setup(120);
    run(4);
    expect(stepDuration(120)).toBe(0.125);
    gaps(notes).forEach((gap) => expect(gap).toBeCloseTo(0.125, 9));
    expect(notes.slice(0, 18).map((n) => n.step)).toEqual([...Array(16).keys(), 0, 1]);
  });

  it('books only a short way ahead', () => {
    const { clock, notes, tick } = setup(120);
    tick();
    expect(notes).toHaveLength(1);
    expect(notes[0].time).toBeGreaterThan(clock.time);
    expect(notes[0].time).toBeLessThan(clock.time + LOOK_AHEAD);
  });

  it('follows a tempo change while playing', () => {
    const { clock, notes, run } = setup(120);
    run(1);
    const before = notes.length;
    clock.tempo = 60;
    run(3);
    gaps(notes.slice(before)).forEach((gap) => expect(gap).toBeCloseTo(0.25, 9));
    // no hole and no overlap where the tempo changed
    gaps(notes).forEach((gap) => expect([0.125, 0.25]).toContain(Math.round(gap * 1000) / 1000));
    expect(notes.map((n) => n.step).slice(0, 16)).toEqual([...Array(16).keys()]);
  });

  it('skips missed steps after sleeping instead of playing them all at once', () => {
    const { clock, notes, tick, run } = setup(120);
    run(1);
    const before = notes.length;
    clock.time = 61;
    tick();
    const burst = notes.slice(before);
    expect(burst.length).toBeLessThanOrEqual(1);
    run(62);
    const after = notes.slice(before);
    after.forEach((n) => expect(n.time).toBeGreaterThanOrEqual(61));
    // still on the same grid, with the step number that belongs to that time
    const first = notes[0].time;
    after.forEach((n) => expect(n.step).toBe(Math.round((n.time - first) / 0.125) % 16));
  });

  it('plays a step that is only slightly late', () => {
    const { clock, notes, tick } = setup(120);
    tick();
    clock.time = notes[0].time + 0.125 + 0.05;
    tick();
    expect(notes[1].step).toBe(1);
  });
});
