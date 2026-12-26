import { Component, lazy, type ReactNode, Suspense, useEffect } from 'react';
import { ExtrasPanel } from './scene/extras/Panel';
import { WallPanel } from './scene/wall/Panel';
import { startRouting } from './shared/routes';
import { useSite } from './shared/store';
import { Interface, NameDialog } from './ui/menu';
import { Cv, QuickMenu } from './ui/quick';

const Scene = lazy(() => import('./scene/Scene'));

/** If the 3D fails to load or crashes, the visitor gets the Quick Menu instead of a blank page. */
class SceneGuard extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch() {
    useSite.getState().setQuick(true);
  }
  render() {
    return this.state.failed ? null : this.props.children;
  }
}

export function App() {
  const stage = useSite((s) => s.stage);
  const quick = useSite((s) => s.quick);
  const scene = useSite((s) => s.scene);

  useEffect(startRouting, []);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && useSite.getState().skip();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  return (
    <main data-stage={stage}>
      {quick ? (
        <QuickMenu />
      ) : (
        <>
          <div className="stage">
            {scene && (
              <SceneGuard>
                <Suspense fallback={null}>
                  <Scene />
                </Suspense>
              </SceneGuard>
            )}
          </div>
          <Interface />
          <WallPanel />
        </>
      )}
      <ExtrasPanel />
      <Cv />
      <NameDialog />
    </main>
  );
}
