import type { useSite } from '@/shared/store';

type Site = ReturnType<typeof useSite.getState>;
type Watched = Pick<Site, 'stage' | 'project' | 'served' | 'skips' | 'finishServing'>;

export type Action = 'idle' | 'wave' | 'wink' | 'menu' | 'slice' | 'proud' | 'wall';

/** Seconds each action takes. `slice` ends by handing over the plate. */
export const DURATION: Record<Action, number> = {
  idle: 0,
  wave: 3,
  wink: 1.1,
  menu: 1.4,
  slice: 1.25,
  proud: 1.8,
  wall: 0.6,
};

/**
 * Decides what the chef is doing. It compares the store once per frame instead of
 * using effects or timers, so an abandoned order simply stops existing: nothing is
 * left running that could call finishServing() later.
 */
export function createBrain() {
  let last: Watched | null = null;
  let delivered = false;

  const brain = {
    action: 'idle' as Action,
    /** Seconds since the action started. */
    t: 0,
    update(dt: number, site: Watched, reduced: boolean) {
      const skipped = last !== null && last.skips !== site.skips;
      const changed =
        last?.stage !== site.stage ||
        (site.stage === 'dish' && (last.project !== site.project || last.served !== site.served));

      if (changed) {
        brain.action = choose(last?.stage, site);
        brain.t = 0;
        delivered = false;
      } else {
        // A long stall while loading must not swallow the wave, but may never delay an order.
        brain.t += brain.action === 'slice' ? dt : Math.min(dt, 0.25);
      }
      last = site;

      if (skipped || reduced) brain.t = Math.max(brain.t, DURATION[brain.action]);
      if (brain.t < DURATION[brain.action]) return;

      if (brain.action === 'slice' && !delivered) {
        delivered = true;
        site.finishServing();
      } else if (brain.action === 'wave' || brain.action === 'wink') {
        brain.action = 'idle';
      }
    },
  };
  return brain;
}

function choose(from: Site['stage'] | undefined, site: Watched): Action {
  switch (site.stage) {
    case 'counter':
      return from === undefined || from === 'street' ? 'wave' : 'wink';
    case 'menu':
      return 'menu';
    case 'dish':
      return site.served ? 'proud' : 'slice';
    case 'wall':
      return 'wall';
    default:
      return 'idle';
  }
}
