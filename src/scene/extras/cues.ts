import type { useSite } from '@/shared/store';
import { PATS_FOR_SECRET, type useExtras } from './state';

export type Cue = 'hello' | 'bell' | 'enter' | 'served' | 'lift' | 'putBack' | 'cat' | 'coins' | 'tap';

type Site = Pick<ReturnType<typeof useSite.getState>, 'sound' | 'stage' | 'served' | 'ingredient' | 'panel' | 'time' | 'project'>;
type Extras = Pick<ReturnType<typeof useExtras.getState>, 'rings' | 'pats' | 'tickets'>;

/** The sound that belongs to a change in the site, most telling change first. */
export function siteCue(now: Site, before: Site): Cue | null {
  if (now.sound && !before.sound) return 'hello';
  if (now.panel !== before.panel) return 'tap';
  if (before.stage === 'street' && now.stage !== 'street') return 'enter';
  if (now.stage === 'dish' && now.served && !(before.served && before.project === now.project)) return 'served';
  if (now.ingredient && now.ingredient !== before.ingredient) return 'lift';
  if (now.stage !== before.stage || now.time !== before.time || now.project !== before.project) return 'tap';
  if (before.ingredient && !now.ingredient) return 'putBack';
  return null;
}

export function extrasCue(now: Extras, before: Extras): Cue | null {
  if (now.rings !== before.rings || now.tickets !== before.tickets) return 'bell';
  if (now.pats !== before.pats) return now.pats % PATS_FOR_SECRET === 0 ? 'coins' : 'cat';
  return null;
}
