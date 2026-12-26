import { beforeEach, describe, expect, it } from 'vitest';
import { chefLines, ticket } from '@/shared/copy';
import { useSite } from '@/shared/store';
import { extrasCue, siteCue } from './cues';
import { findErrors } from './order';
import { PATS_FOR_SECRET, useExtras } from './state';

const order = { name: 'Ana', email: 'ana@example.com', order: ticket.options[0], requests: '' };

describe('order ticket', () => {
  it('accepts a full order without special requests', () => {
    expect(findErrors(order)).toEqual({});
  });
  it('asks for every empty line, and counts spaces as empty', () => {
    expect(findErrors({ name: '  ', email: '', order: '', requests: '' })).toEqual({
      name: ticket.missing,
      email: ticket.missing,
      order: ticket.missing,
    });
  });
  it.each(['ana', 'ana@', 'ana@example', '@example.com', 'a b@example.com', 'ana@example.'])('questions the email %s', (email) => {
    expect(findErrors({ ...order, email })).toEqual({ email: ticket.badEmail });
  });
});

describe('bell and cat', () => {
  beforeEach(() => {
    useExtras.setState({ rings: 0, pats: 0 });
    useSite.setState({ shout: { text: '', count: 0 } });
  });
  it('gives each bell line its turn, then starts over', () => {
    const heard = [...chefLines.bell, null].map(() => {
      useExtras.getState().ring();
      return useSite.getState().shout.text;
    });
    expect(heard).toEqual([...chefLines.bell, chefLines.bell[0]]);
  });
  it('tells the secret only after enough pats', () => {
    for (let i = 1; i < PATS_FOR_SECRET; i++) useExtras.getState().pat();
    expect(useSite.getState().shout.count).toBe(0);
    useExtras.getState().pat();
    expect(useSite.getState().shout.text).toBe(chefLines.cat[0]);
  });
});

describe('sound cues', () => {
  const site = { sound: true, stage: 'counter', served: false, ingredient: null, panel: null, time: 'day', project: null } as const;
  const dish = { ...site, stage: 'dish', project: 'tasks', served: true } as const;
  it('matches the change', () => {
    expect(siteCue(site, { ...site, sound: false })).toBe('hello');
    expect(siteCue(site, { ...site, stage: 'street' })).toBe('enter');
    expect(siteCue(dish, { ...dish, served: false })).toBe('served');
    expect(siteCue({ ...dish, ingredient: 'rice' }, dish)).toBe('lift');
    expect(siteCue(dish, { ...dish, ingredient: 'rice' })).toBe('putBack');
    expect(siteCue({ ...site, panel: 'cv' }, site)).toBe('tap');
    expect(siteCue({ ...site }, site)).toBeNull();
  });
  it('knows a pat from the secret', () => {
    const none = { rings: 0, pats: PATS_FOR_SECRET - 2, tickets: 0 };
    expect(extrasCue({ ...none, pats: none.pats + 1 }, none)).toBe('cat');
    expect(extrasCue({ ...none, pats: PATS_FOR_SECRET }, none)).toBe('coins');
    expect(extrasCue({ ...none, rings: 1 }, none)).toBe('bell');
  });
});
