import { expect, it } from 'vitest';
import { addressOf, placeOf, titleOf } from './routes';

const street = { stage: 'street', project: null, panel: null, quick: false } as const;

it('gives every view an address that leads back to it', () => {
  for (const view of [
    street,
    { ...street, stage: 'menu' as const },
    { ...street, stage: 'wall' as const },
    { ...street, stage: 'dish' as const, project: 'game' },
    { ...street, quick: true },
  ]) {
    const { stage, project, quick } = view;
    expect(placeOf(addressOf(view))).toMatchObject(quick ? { quick } : { stage, project, quick });
  }
  expect(placeOf(addressOf({ ...street, panel: 'cv' }))).toEqual({ panel: 'cv' });
});

it('names every view', () => {
  const at = { ...street, name: 'Souta-kun' };
  expect(titleOf(at)).toMatch(/^Sushi Souta-kun: /);
  expect(titleOf({ ...at, stage: 'dish', project: 'game' })).toBe('Arcade Game · Sushi Souta-kun');
  expect(titleOf({ ...at, quick: true, panel: 'cv' })).toBe('CV · Sushi Souta-kun');
});

it('ignores unknown addresses', () => {
  expect(placeOf('#/project/nope')).toBeNull();
  expect(placeOf('#/toString')).toBeNull();
});
