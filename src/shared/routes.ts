import { projects } from './projects';
import { type Panel, type Stage, useSite } from './store';

type Place = { stage: Stage; project: string | null; panel: Panel | null; quick: boolean };

const stages: Record<string, Stage> = { '': 'street', counter: 'counter', menu: 'menu', wall: 'wall' };

/** The address of a view, such as #/project/tasks. Panels and Quick Menu have their own. */
export function addressOf({ stage, project, panel, quick }: Place) {
  if (panel === 'cv' || panel === 'contact') return `#/${panel}`;
  if (quick) return '#/quick';
  if (stage === 'dish') return `#/project/${project}`;
  return stage === 'street' ? '#/' : `#/${stage}`;
}

/** The view for an address, or null if there is none. It never loads the 3D: on phones that is the visitor's choice. */
export function placeOf(hash: string) {
  const [first = '', id] = hash.replace(/^#?\/?/, '').split('/');
  const closed = { panel: null, quick: false, ingredient: null };
  if (first === 'cv' || first === 'contact') return { panel: first } as const;
  if (first === 'quick') return { ...closed, quick: true };
  if (first === 'project') {
    const project = projects.find((p) => p.id === id)?.id;
    return project ? { ...closed, stage: 'dish' as const, project, served: true } : null;
  }
  if (!Object.hasOwn(stages, first)) return null;
  const stage = stages[first];
  return { ...closed, stage, project: null };
}

/** Where the Quick Menu keeps the content of a 3D view. */
const quickHeading = ({ stage, project }: Pick<Place, 'stage' | 'project'>) =>
  project ? `quick-${project}` : stage === 'wall' ? 'quick-wall' : stage === 'menu' ? 'quick-projects' : null;

/** Opens the view in the address. Call it before the first render, so no view changes on arrival. */
export function openAddress() {
  const place = placeOf(location.hash);
  if (!location.hash || !place) return;
  // Without 3D there is no such view, so stay in the Quick Menu.
  const stay = !useSite.getState().can3d && 'stage' in place;
  useSite.setState(stay ? { ...place, quick: true } : place);
  const heading = stay ? quickHeading(place) : null;
  if (heading) requestAnimationFrame(() => document.getElementById(heading)?.focus());
}

/**
 * Keeps the address bar and the store in step, so links and the Back button work.
 * Every entry remembers the address before it. Returning there steps back in the
 * history instead of adding to it, so the browser's Back never reopens a closed sheet.
 */
export function startRouting() {
  let following = false;
  let steppingBack = false;

  const replace = () => history.replaceState(history.state, '', addressOf(useSite.getState()));

  const follow = () => {
    following = true;
    openAddress();
    following = false;
    replace();
  };

  const record = () => {
    const now = location.hash || '#/';
    const address = addressOf(useSite.getState());
    if (following || steppingBack || address === now) return;
    if (history.state?.from === address) {
      steppingBack = true;
      history.back();
    } else history.pushState({ from: now }, '', address);
  };

  const onPop = () => {
    if (!steppingBack) return follow();
    steppingBack = false;
    record(); // the visitor may have moved on in the meantime
  };

  replace();
  const stop = useSite.subscribe((state, before) => {
    if (before.can3d && !state.can3d) replace(); // or Back would lead to the broken view again
    else record();
  });
  window.addEventListener('popstate', onPop);
  return () => {
    stop();
    window.removeEventListener('popstate', onPop);
  };
}
