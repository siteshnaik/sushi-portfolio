import { lazy, Suspense, useEffect } from 'react';
import { projects } from './shared/projects';
import { useSite } from './shared/store';

const Scene = lazy(() => import('./scene/Scene'));

export function App() {
  const stage = useSite((s) => s.stage);
  const { enter, openMenu, lookAtWall, back, serve, toggleTime } = useSite.getState();

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && useSite.getState().skip();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  return (
    <main data-stage={stage}>
      <div className="stage">
        <Suspense fallback={null}>
          <Scene />
        </Suspense>
      </div>
      {/* Temporary controls, replaced by ui/menu in Step 3. */}
      <nav className="skeleton-controls" aria-label="Restaurant">
        {stage === 'street' && <button onClick={enter}>Enter restaurant</button>}
        {stage === 'counter' && <button onClick={openMenu}>See the menu</button>}
        {stage === 'counter' && <button onClick={lookAtWall}>Look at the wall</button>}
        {stage === 'menu' &&
          projects.map((p) => (
            <button key={p.id} onClick={() => serve(p.id)}>
              Order {p.title}
            </button>
          ))}
        {stage !== 'street' && <button onClick={back}>Back</button>}
        <button onClick={toggleTime}>Day / night</button>
      </nav>
    </main>
  );
}
