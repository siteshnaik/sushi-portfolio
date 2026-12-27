import { beforeEach, describe, expect, it } from 'vitest';
import { identity } from './identity';
import { placeOf } from './routes';
import { cleanName, NAME_MAX, startFrom, timeFromHour, useSite, wants3d } from './store';

const initial = useSite.getInitialState();
beforeEach(() => {
  localStorage.clear();
  sessionStorage.clear();
  useSite.setState(initial, true);
});

describe('moving through the restaurant', () => {
  it('walks back out one step at a time', () => {
    const s = useSite.getState();
    s.enter();
    s.openMenu();
    s.serve('tasks');
    s.lift('rice');
    const seen = [];
    for (let i = 0; i < 5; i++) {
      s.back();
      seen.push(useSite.getState().stage);
    }
    expect(seen).toEqual(['dish', 'menu', 'counter', 'street', 'street']);
    expect(useSite.getState().project).toBeNull();
  });

  it('clears the dish when looking at the wall', () => {
    useSite.getState().serve('game');
    useSite.getState().lookAtWall();
    expect(useSite.getState()).toMatchObject({ stage: 'wall', project: null, ingredient: null });
  });
});

it('marks a dish as served only while it is on the counter', () => {
  const s = useSite.getState();
  s.serve('beats');
  expect(useSite.getState().served).toBe(false);
  s.finishServing();
  expect(useSite.getState()).toMatchObject({ served: true, viewed: ['beats'] });
  s.serve('game');
  s.back();
  s.finishServing();
  expect(useSite.getState().served).toBe(false);
});

it('opens a view from the address and ignores bad values', () => {
  expect(startFrom('?stage=dish&project=game&time=night')).toEqual({ stage: 'dish', project: 'game', served: true, time: 'night' });
  expect(startFrom('?stage=dish&project=nope')).toMatchObject({ stage: 'street', project: null });
  expect(startFrom('?stage=toString').stage).toBe('street');
});

describe('name', () => {
  it('trims, limits and falls back to the default', () => {
    expect(cleanName('  Souta-kun  ')).toBe('Souta-kun');
    expect(cleanName('   ')).toBe(identity.name);
    expect(Array.from(cleanName('🍣'.repeat(40)))).toHaveLength(NAME_MAX);
  });

  it('is remembered', () => {
    useSite.getState().setName('Souta-kun');
    expect(useSite.getState().name).toBe('Souta-kun');
    expect(localStorage.getItem('sushi.name')).toBe('Souta-kun');
    useSite.getState().setName('');
    expect(localStorage.getItem('sushi.name')).toBeNull(); // follows the default again
  });
});

it('loads the 3D by itself only on large screens', () => {
  expect([[1280, 720], [844, 390], [390, 844]].map(([w, h]) => wants3d(w, h, ''))).toEqual([true, false, false]);
  expect(wants3d(390, 844, '?fps')).toBe(true);
});

it('follows the clock', () => {
  expect([5, 6, 17, 18].map(timeFromHour)).toEqual(['night', 'day', 'day', 'night']);
});

it('counts a dish opened by its own link as viewed', () => {
  useSite.setState(placeOf('#/project/game')!);
  useSite.getState().back();
  expect(useSite.getState().viewed).toEqual(['game']);
});
