import { create } from 'zustand';
import { identity } from './identity';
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
const VIEWED_KEY = 'sushi.viewed';

/** Kept for the visit, because opening a project leaves the page. */
function readViewed(): ProjectId[] {
  try {
    const ids: unknown = JSON.parse(sessionStorage.getItem(VIEWED_KEY) ?? '[]');
    return Array.isArray(ids) ? projects.map((p) => p.id).filter((id) => ids.includes(id)) : [];
  } catch {
    return []; // storage blocked or damaged
  }
}

/** Remembers for this visit that a phone visitor asked for the 3D. */
const keepAsked = () => {
  try {
    sessionStorage.setItem(ASKED_3D_KEY, 'yes');
  } catch {
    // storage blocked: they will be asked again
  }
};
const asked3d = () => {
  try {
    return sessionStorage.getItem(ASKED_3D_KEY) === 'yes';
  } catch {
    return false;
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
  const time = query.get('time');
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
  can3d,
  quick: !can3d,
  panel: null,
  scene: wants3d(window.innerWidth, window.innerHeight, location.search) || asked3d(),
  sceneReady: false,
  viewed: readViewed(),
  name: readName(),
  shout: { text: '', count: 0 },
  enter: () => {
    keepAsked();
    set({ stage: 'counter', scene: true, quick: false });
  },
  openMenu: () => set({ stage: 'menu', project: null, ingredient: null }),
  // Without the 3D there is no chef to wait for.
  serve: (project) => set((s) => ({ stage: 'dish', project, ingredient: null, served: !s.scene })),
  finishServing: () =>
    set((s) => (s.stage === 'dish' && s.project ? { served: true } : {})),
  skip: () => set((s) => ({ skips: s.skips + 1 })),
  lift: (ingredient) => set({ ingredient }),
  lookAtWall: () => set({ stage: 'wall', project: null, ingredient: null }),
  // Back closes a lifted ingredient first, then steps out one stage.
  back: () =>
    set((s) => (s.ingredient ? { ingredient: null } : { stage: previous[s.stage], project: null })),
  toggleTime: () => set((s) => ({ time: s.time === 'day' ? 'night' : 'day' })),
  setQuality: (quality) => set({ quality }),
  toggleSound: () => set((s) => ({ sound: !s.sound })),
  setQuick: (quick) => {
    if (!quick) keepAsked();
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
  try {
    sessionStorage.setItem(VIEWED_KEY, JSON.stringify(all));
  } catch {
    // storage blocked: it still counts until the page closes
  }
  useSite.setState({ viewed: all });
};
remember(useSite.getState());
useSite.subscribe(remember);
