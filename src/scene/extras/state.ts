import { create } from 'zustand';
import { chefLines } from '@/shared/copy';
import { useSite } from '@/shared/store';

/** Every this many pats the lucky cat shows its secret. */
export const PATS_FOR_SECRET = 5;

interface Extras {
  rings: number;
  pats: number;
  /** Finished order tickets. */
  tickets: number;
  ring: () => void;
  pat: () => void;
  finishTicket: () => void;
}

/** Shared by the 3D, the buttons and the sound, so all three react to the same event. */
export const useExtras = create<Extras>()((set, get) => ({
  rings: 0,
  pats: 0,
  tickets: 0,
  ring: () => {
    useSite.getState().say(chefLines.bell[get().rings % chefLines.bell.length]);
    set((s) => ({ rings: s.rings + 1 }));
  },
  pat: () => {
    set((s) => ({ pats: s.pats + 1 }));
    if (get().pats % PATS_FOR_SECRET === 0) useSite.getState().say(chefLines.cat[0]);
  },
  finishTicket: () => set((s) => ({ tickets: s.tickets + 1 })),
}));
