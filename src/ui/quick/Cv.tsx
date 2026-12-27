import { Sheet } from '@/shared/Sheet';
import { site, withName } from '@/shared/copy';
import { identity } from '@/shared/identity';
import { projects } from '@/shared/projects';
import { useSite } from '@/shared/store';
import './cv.css';

const mark = identity.sample ? ' (sample)' : '';

/** The one-page CV, shown while `panel` is 'cv'. Printing shows only this sheet. */
export function Cv() {
  const open = useSite((s) => s.panel === 'cv');
  const name = useSite((s) => s.name);
  if (!open) return null;

  return (
    <Sheet title="CV" className="cv" onClose={() => useSite.getState().setPanel(null)}>
      <button type="button" className="button primary cv-print" onClick={() => window.print()}>
        Print this page
      </button>
      <article className="cv-paper">
        <header>
          <h3>{name}</h3>
          <p className="cv-role">{identity.role}</p>
          {identity.sample && <p className="cv-stamp">Sample</p>}
        </header>
        <p>{withName(site.profile, name)}</p>
        <section>
          <h4>Projects</h4>
          <ul className="cv-projects">
            {projects.map((p) => {
              const url = new URL(p.href, document.baseURI).href;
              const { rice, fish, nori } = p.ingredients;
              return (
                <li key={p.id}>
                  <h5><a href={url}>{p.title}</a></h5>
                  <p>{p.summary} {p.decision}</p>
                  <p className="cv-tools">{[rice, fish, nori].map((part) => part.label).join(', ')}</p>
                  <p className="cv-url">{url}</p>
                </li>
              );
            })}
          </ul>
        </section>
        <section>
          <h4>Skills</h4>
          <p>{identity.skills.join(', ')}</p>
        </section>
        <section>
          <h4>Education</h4>
          <p><strong>{identity.degree.title}</strong></p>
          <p>{identity.degree.school}{mark}</p>
        </section>
        <section>
          <h4>Achievements</h4>
          <ul>
            {identity.achievements.map((a) => <li key={a.title}>{a.title}{mark}</li>)}
          </ul>
        </section>
        {identity.sample && <footer>{site.sampleNotice} {identity.wallNotice}</footer>}
      </article>
    </Sheet>
  );
}
