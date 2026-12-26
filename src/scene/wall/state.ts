import { create } from 'zustand';

interface WallState {
  /** The frame whose detail sheet is open. */
  open: string | null;
  /** The frame under the pointer or with keyboard focus. */
  lit: string | null;
  setOpen: (id: string | null) => void;
  setLit: (id: string | null) => void;
}

/** Shared by the 3D frames and the HTML list. */
export const useWall = create<WallState>()((set) => ({
  open: null,
  lit: null,
  setOpen: (open) => set({ open }),
  setLit: (lit) => set({ lit }),
}));
