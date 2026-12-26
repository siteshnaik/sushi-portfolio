import { create } from 'zustand';
import { chefLines } from '@/shared/copy';
import { prefersReducedMotion } from '@/shared/motion';
import { useSite } from '@/shared/store';

/** Every this many pats the lucky cat shows its secret. */
export const PATS_FOR_SECRET = 5;

interface Extras {
  rings: number;
  pats: number;
  /** Finished order tickets. */
  tickets: number;
  beltMoving: boolean;
  ring: () => void;
  pat: () => void;
  finishTicket: () => void;
  toggleBelt: () => void;
}

/** Shared by the 3D, the buttons and the sound, so all three react to the same event. */
export const useExtras = create<Extras>()((set, get) => ({
  rings: 0,
  pats: 0,
  tickets: 0,
  beltMoving: !prefersReducedMotion(),
  ring: () => {
    useSite.getState().say(chefLines.bell[get().rings % chefLines.bell.length]);
    set((s) => ({ rings: s.rings + 1 }));
  },
  pat: () => {
    set((s) => ({ pats: s.pats + 1 }));
    if (get().pats % PATS_FOR_SECRET === 0) useSite.getState().say(chefLines.cat[0]);
  },
  finishTicket: () => set((s) => ({ tickets: s.tickets + 1 })),
  toggleBelt: () => set((s) => ({ beltMoving: !s.beltMoving })),
}));
