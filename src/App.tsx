import { lazy, Suspense } from 'react';
import { useSite } from './shared/store';

const Scene = lazy(() => import('./scene/Scene'));

export function App() {
  const stage = useSite((s) => s.stage);
  const { enter, openMenu, lookAtWall, back } = useSite.getState();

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
        {stage !== 'street' && <button onClick={back}>Back</button>}
      </nav>
    </main>
  );
}
