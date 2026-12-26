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

/** Keeps the address bar and the store in step, so links and the Back button work. */
export function startRouting() {
  const follow = () => {
    const place = placeOf(location.hash);
    if (!place) return;
    // Without WebGL there is no 3D view to go to, so stay in the Quick Menu.
    const stay = !canShow3d && 'quick' in place;
    useSite.setState(stay ? { ...place, quick: true } : place);
  };
  const canShow3d = !useSite.getState().quick;
  if (location.hash) follow();
  history.replaceState(null, '', addressOf(useSite.getState()));
  const stop = useSite.subscribe((state) => {
    const address = addressOf(state);
    if (address !== (location.hash || '#/')) history.pushState(null, '', address);
  });
  window.addEventListener('popstate', follow);
  return () => {
    stop();
    window.removeEventListener('popstate', follow);
  };
}
