import { projects } from '@/shared/projects';
import { useSite } from '@/shared/store';
import { DishArt } from './art';

export function MenuPanel() {
  const viewed = useSite((s) => s.viewed);
  const { serve } = useSite.getState();

  return (
    <section className="menu-side panel" aria-labelledby="menu-heading">
      <header className="menu-side-head">
        <h2 id="menu-heading" tabIndex={-1} data-view-heading>
          Projects
        </h2>
        <span className="menu-small">Today's menu</span>
      </header>
      <ul className="menu-side-body menu-list">
        {projects.map((p) => (
          <li key={p.id} className="menu-item">
            <DishArt id={p.id} />
            <div>
              <h3>{p.title}</h3>
              <p className="menu-dish">
                {p.dish}
                {viewed.includes(p.id) && <span className="menu-tag">Served</span>}
              </p>
              <p className="menu-summary">{p.summary}</p>
            </div>
            <button type="button" className="button primary" aria-label={`Order ${p.title}`} onClick={() => serve(p.id)}>
              Order
            </button>
          </li>
        ))}
      </ul>
      <p className="menu-side-foot menu-note menu-small">Every dish is a real, working project.</p>
    </section>
  );
}
