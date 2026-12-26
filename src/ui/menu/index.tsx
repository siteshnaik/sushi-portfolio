import { useEffect } from 'react';
import { identity } from '@/shared/identity';
import { projects } from '@/shared/projects';
import { useSite, wants3d } from '@/shared/store';
import { Backdrop } from './Backdrop';
import { Bar } from './Bar';
import { Landing } from './Landing';
import { MenuPanel } from './MenuPanel';
import { NameDialog } from './NameDialog';
import { ProjectCard } from './ProjectCard';
import './menu.css';

/** The view the visitor saw last. It outlives this component, which leaves while the Quick Menu shows. */
let shown: string | null = null;
useSite.subscribe((s, before) => {
  if (before.quick && !s.quick) shown = 'quick';
});

/** Moves focus to the heading of a new view, but never on the first load. */
function useViewFocus(view: string) {
  useEffect(() => {
    if (shown !== null && shown !== view) {
      document.querySelector<HTMLElement>('[data-view-heading]')?.focus({ preventScroll: true });
    }
    shown = view;
  }, [view]);
}

export function Interface() {
  const stage = useSite((s) => s.stage);
  const project = useSite((s) => projects.find((p) => p.id === s.project));
  const name = useSite((s) => s.name);
  const panel = useSite((s) => s.panel);
  const loading = useSite((s) => s.scene && !s.sceneReady);
  const { openMenu, lookAtWall } = useSite.getState();
  useViewFocus(project ? project.id : stage);

  // On small screens the 3D is an extra, so it always starts light.
  useEffect(() => {
    if (!wants3d(window.innerWidth, location.search)) useSite.getState().setQuality('low');
  }, []);

  return (
    <>
      <Backdrop />
      <Bar />
      {stage !== 'street' && (
        <h1 className="visually-hidden">
          {name}, {identity.role}
        </h1>
      )}
      {stage === 'street' && <Landing />}
      {stage === 'counter' && (
        <section className="counter-choices" aria-labelledby="counter-heading">
          <h2 id="counter-heading" className="visually-hidden" tabIndex={-1} data-view-heading>
            At the counter
          </h2>
          <button type="button" className="button primary" onClick={openMenu}>
            See the menu
          </button>
          <button type="button" className="button" onClick={lookAtWall}>
            Look at the wall
          </button>
        </section>
      )}
      {stage === 'menu' && <MenuPanel />}
      {project && <ProjectCard key={project.id} project={project} />}
      {stage === 'wall' && (
        <h2 className="visually-hidden" tabIndex={-1} data-view-heading>
          The achievements wall
        </h2>
      )}
      <p className="menu-loading" role="status">
        {loading && (
          <span>
            <i aria-hidden="true" />
            Setting up the 3D restaurant
          </span>
        )}
      </p>
      {panel === 'name' && <NameDialog />}
    </>
  );
}
