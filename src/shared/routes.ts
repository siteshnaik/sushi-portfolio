import { site, withName } from './copy';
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

const titles: Partial<Record<Stage | Panel, string>> = {
  counter: 'The counter',
  menu: 'Projects',
  wall: 'The wall',
  cv: 'CV',
  contact: 'Order ticket',
};

/** The browser tab and history name the view, so entries can be told apart. */
export function titleOf({ stage, project, panel, quick, name }: Place & { name: string }) {
  const view =
    (panel && titles[panel]) ||
    (quick ? 'Quick Menu' : (projects.find((p) => p.id === project)?.title ?? titles[stage]));
  const shop = withName(site.restaurant, name);
  return view ? `${view} · ${shop}` : `${shop}: ${site.tagline}`;
}

/** Where the Quick Menu keeps the content of a 3D view. */
const quickHeading = ({ stage, project }: Pick<Place, 'stage' | 'project'>) =>
  project ? `quick-${project}` : stage === 'wall' ? 'quick-wall' : stage === 'menu' ? 'quick-projects' : null;

/** On a fresh page React needs a few frames before the heading exists. */
function focusWhenDrawn(id: string, frames = 60) {
  requestAnimationFrame(() => {
    const heading = document.getElementById(id);
    if (heading) heading.focus();
    else if (frames > 0) focusWhenDrawn(id, frames - 1);
  });
}

/** Opens the view in the address. Call it before the first render, so no view changes on arrival. */
export function openAddress() {
  const place = placeOf(location.hash);
  if (!location.hash || !place) return;
  // Without 3D there is no such view, so stay in the Quick Menu. A phone that has not
  // asked for the 3D still gets the drawn views, except the wall, which has nothing to show.
  const { can3d, scene } = useSite.getState();
  const stay = 'stage' in place && (!can3d || (place.stage === 'wall' && !scene));
  // A sheet's address does not say which view it lies over; the history entry does.
  const under = place.panel && history.state?.under ? placeOf(history.state.under) : null;
  useSite.setState({ ...under, ...place, ...(stay && { quick: true }) });
  const heading = stay ? quickHeading(place) : null;
  if (heading) focusWhenDrawn(heading);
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

  const record = (before?: Panel | null) => {
    const now = location.hash || '#/';
    const state = useSite.getState();
    const address = addressOf(state);
    if (following || steppingBack || address === now) return;
    if (history.state?.from === address) {
      steppingBack = true;
      history.back();
    } else if (before && state.panel) {
      history.replaceState(history.state, '', address); // one sheet took the place of another
    } else history.pushState({ from: now, under: addressOf({ ...state, panel: null }) }, '', address);
  };

  const onPop = () => {
    if (!steppingBack) return follow();
    steppingBack = false;
    record(); // the visitor may have moved on in the meantime
  };

  replace();
  document.title = titleOf(useSite.getState());
  const stop = useSite.subscribe((state, before) => {
    document.title = titleOf(state);
    if (before.can3d && !state.can3d) {
      replace(); // or Back would lead to the broken view again
      const heading = quickHeading(state);
      if (heading) focusWhenDrawn(heading);
    } else record(before.panel);
  });
  window.addEventListener('popstate', onPop);
  return () => {
    stop();
    window.removeEventListener('popstate', onPop);
  };
}
