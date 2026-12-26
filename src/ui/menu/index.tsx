import { projects } from '@/shared/projects';
import { useSite } from '@/shared/store';

/** Placeholder: agent 9 replaces these plain controls. Keep the button names, tests use them. */
export function Interface() {
  const stage = useSite((s) => s.stage);
  const { enter, openMenu, lookAtWall, back, serve, toggleTime } = useSite.getState();
  return (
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
  );
}
