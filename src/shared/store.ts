import { create } from 'zustand';
import { identity } from './identity';
import { motion } from './motion';
import { type IngredientId, type ProjectId, projects } from './projects';

export type Stage = 'street' | 'counter' | 'menu' | 'dish' | 'wall';
export type TimeOfDay = 'day' | 'night';
export type Quality = 'high' | 'low';
/** HTML sheets that open over any view. */
export type Panel = 'cv' | 'contact' | 'name';

export const NAME_MAX = 24;
const NAME_KEY = 'sushi.name';

export const timeFromHour = (hour: number): TimeOfDay => (hour >= 6 && hour < 18 ? 'day' : 'night');

export const cleanName = (raw: string) =>
  Array.from(raw.replace(/\s+/g, ' ').trim()).slice(0, NAME_MAX).join('').trim() || identity.name;

const ASKED_3D_KEY = 'sushi.3d';
const TIME_KEY = 'sushi.time';
const VIEWED_KEY = 'sushi.viewed';

// Choices kept for this visit, because opening a project leaves the page.
const keep = (key: string, value: string) => {
  try {
    sessionStorage.setItem(key, value);
  } catch {
    // storage blocked: the choice lasts until the page closes
  }
};
const kept = (key: string) => {
  try {
    return sessionStorage.getItem(key);
  } catch {
    return null;
  }
};

function readName() {
  try {
    return cleanName(localStorage.getItem(NAME_KEY) ?? '');
  } catch {
    return identity.name; // storage blocked
  }
}

const previous: Record<Stage, Stage> = {
  street: 'street',
  counter: 'street',
  menu: 'counter',
  dish: 'menu',
  wall: 'counter',
};

/** Opens a view directly, for tests: ?stage=dish&project=game&time=night */
export function startFrom(search: string) {
  const query = new URLSearchParams(search);
  const time = query.get('time') ?? kept(TIME_KEY);
  const project = projects.find((p) => p.id === query.get('project'))?.id ?? null;
  const asked = query.get('stage') ?? '';
  const known = Object.hasOwn(previous, asked) && (asked !== 'dish' || project);
  const stage: Stage = known ? (asked as Stage) : 'street';
  return {
    stage,
    project: stage === 'dish' ? project : null,
    served: stage === 'dish',
    time: time === 'day' || time === 'night' ? time : timeFromHour(new Date().getHours()),
  };
}

function hasWebGL() {
  try {
    return !!document.createElement('canvas').getContext('webgl2');
  } catch {
    return false;
  }
}

/** Phones, also held sideways, load the 3D only once the visitor asks for it. Test links always do. */
export const wants3d = (width: number, height: number, search: string) =>
  (width >= 768 && height >= 480) || ['stage', 'fps'].some((key) => new URLSearchParams(search).has(key));

interface State {
  stage: Stage;
  project: ProjectId | null;
  ingredient: IngredientId | null;
  /** False while the chef prepares an order, true once the plate is out. */
  served: boolean;
  /** Goes up on every skip request. Running animations jump to their end when it changes. */
  skips: number;
  time: TimeOfDay;
  quality: Quality;
  sound: boolean;
  /** The visitor paused all movement. `prefersReducedMotion()` follows it. */
  still: boolean;
  /** False without WebGL, or once the 3D scene has failed to load. */
  can3d: boolean;
  /** The 2D version is showing and the 3D scene is not mounted. */
  quick: boolean;
  panel: Panel | null;
  /** Whether the 3D scene should be loaded at all. */
  scene: boolean;
  /** True once the 3D scene has drawn its first frame. */
  sceneReady: boolean;
  /** Projects already served, in order. */
  viewed: ProjectId[];
  name: string;
  /** What the chef calls out right now, outside his usual lines. `count` lets him repeat himself. */
  shout: { text: string; count: number };
  enter: () => void;
  openMenu: () => void;
  serve: (project: ProjectId) => void;
  finishServing: () => void;
  skip: () => void;
  lift: (ingredient: IngredientId | null) => void;
  lookAtWall: () => void;
  back: () => void;
  toggleTime: () => void;
  setQuality: (quality: Quality) => void;
  toggleSound: () => void;
  toggleStill: () => void;
  setQuick: (quick: boolean) => void;
  setPanel: (panel: Panel | null) => void;
  setSceneReady: (ready: boolean) => void;
  giveUp3d: () => void;
  setName: (name: string) => void;
  say: (text: string) => void;
}

const can3d = hasWebGL();

export const useSite = create<State>()((set) => ({
  ...startFrom(location.search),
  ingredient: null,
  skips: 0,
  quality: 'high',
  sound: false,
  still: false,
  can3d,
  quick: !can3d,
  panel: null,
  scene: wants3d(window.innerWidth, window.innerHeight, location.search) || kept(ASKED_3D_KEY) === 'yes',
  sceneReady: false,
  viewed: (kept(VIEWED_KEY) ?? '').split(',').filter((id): id is ProjectId => projects.some((p) => p.id === id)),
  name: readName(),
  shout: { text: '', count: 0 },
  enter: () => {
    keep(ASKED_3D_KEY, 'yes'); // phones only load it when asked
    set({ stage: 'counter', scene: true, quick: false });
  },
  openMenu: () => set({ stage: 'menu', project: null, ingredient: null }),
  // Without the 3D there is no chef to wait for.
  serve: (project) => set((s) => ({ stage: 'dish', project, ingredient: null, served: !s.scene })),
  finishServing: () =>
    set((s) => (s.stage === 'dish' && s.project ? { served: true } : {})),
  skip: () => set((s) => ({ skips: s.skips + 1 })),
  lift: (ingredient) => set({ ingredient }),
  // Without the 3D the frames are listed in the Quick Menu.
  lookAtWall: () => set((s) => (s.scene ? { stage: 'wall', project: null, ingredient: null } : { quick: true })),
  // Back closes a lifted ingredient first, then steps out one stage.
  back: () =>
    set((s) => (s.ingredient ? { ingredient: null } : { stage: previous[s.stage], project: null })),
  toggleTime: () =>
    set((s) => {
      const time = s.time === 'day' ? 'night' : 'day';
      keep(TIME_KEY, time);
      return { time };
    }),
  setQuality: (quality) => set({ quality }),
  toggleSound: () => set((s) => ({ sound: !s.sound })),
  toggleStill: () => {
    motion.still = !motion.still;
    // Moves under way finish at once, as when the visitor skips them.
    set((s) => ({ still: motion.still, skips: s.skips + (motion.still ? 1 : 0) }));
  },
  setQuick: (quick) => {
    if (!quick) keep(ASKED_3D_KEY, 'yes');
    set(quick ? { quick } : { quick, scene: true });
  },
  setPanel: (panel) => set({ panel }),
  setSceneReady: (sceneReady) => set({ sceneReady }),
  giveUp3d: () => set({ can3d: false, quick: true }),
  setName: (raw) => {
    const name = cleanName(raw);
    try {
      if (name === identity.name) localStorage.removeItem(NAME_KEY);
      else localStorage.setItem(NAME_KEY, name);
    } catch {
      // storage blocked: the name still applies for this visit
    }
    set({ name });
  },
  say: (text) => set((s) => ({ shout: { text, count: s.shout.count + 1 } })),
}));

/** Every served dish counts as viewed, also one opened by its own link. */
const remember = ({ served, project, viewed }: State) => {
  if (!served || !project || viewed.includes(project)) return;
  const all = [...viewed, project];
  keep(VIEWED_KEY, all.join());
  useSite.setState({ viewed: all });
};
remember(useSite.getState());
useSite.subscribe(remember);
