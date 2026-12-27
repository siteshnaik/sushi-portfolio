import { useEffect, useRef } from 'react';
import { buildFacts, site, ticket, withName } from '@/shared/copy';
import { identity } from '@/shared/identity';
import { prefersReducedMotion } from '@/shared/motion';
import { type IngredientId, ingredientMeaning, type Project, projects } from '@/shared/projects';
import { useSite } from '@/shared/store';
import { DishDrawing } from './DishDrawing';
import './quick.css';

export { Cv } from './Cv';

const ingredientIds = Object.keys(ingredientMeaning) as IngredientId[];

/** Hash links would collide with the site's own addresses, so jumps are buttons. */
function jumpTo(id: string) {
  const heading = document.getElementById(id)!;
  heading.scrollIntoView({ behavior: prefersReducedMotion() ? 'auto' : 'smooth' });
  heading.focus({ preventScroll: true });
}

function Bar() {
  const time = useSite((s) => s.time);
  const { setPanel, toggleTime } = useSite.getState();
  const other = time === 'day' ? 'Night' : 'Day';
  return (
    <nav className="quick-bar" aria-label="Quick Menu">
      <button type="button" onClick={() => jumpTo('quick-projects')}>Projects</button>
      <button type="button" onClick={() => jumpTo('quick-wall')}>Wall</button>
      <button type="button" onClick={() => setPanel('cv')}>CV</button>
      <button type="button" onClick={() => setPanel('contact')}>Contact</button>
      <button type="button" className="quick-time" onClick={toggleTime} aria-label={`Switch to ${other}`}>
        <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
          {time === 'day' ? (
            <path d="M19.5 14.6A8.4 8.4 0 0 1 9.4 4.5a8.4 8.4 0 1 0 10.1 10.1Z" fill="currentColor" />
          ) : (
            <g stroke="currentColor" strokeWidth="2.4" strokeLinecap="round">
              <circle cx="12" cy="12" r="4.2" fill="currentColor" />
              <path d="M12 2v2.4M12 19.6V22M2 12h2.4M19.6 12H22M5 5l1.6 1.6M17.4 17.4 19 19M19 5l-1.6 1.6M6.6 17.4 5 19" />
            </g>
          )}
        </svg>
        <span>{other}</span>
      </button>
    </nav>
  );
}

const Lantern = () => (
  <svg className="quick-lantern" viewBox="0 0 104 200" aria-hidden="true" stroke="#17323a" strokeWidth="4">
    <path d="M52 0V40" />
    <path d="M30 52C-4 74-4 138 30 160H74C108 138 108 74 74 52Z" fill="#ffb52e" />
    <path d="M12 80H92M5 106H99M12 132H92" stroke="#d98e2b" strokeWidth="3" />
    <path d="M36 66C22 84 22 118 34 142" fill="none" stroke="#ffe9a8" strokeWidth="7" strokeLinecap="round" />
    <path d="M28 40H76V54H28ZM28 158H76V172H28Z" fill="#7a4a35" />
    <path d="M52 172V198" stroke="#e8703a" strokeWidth="8" />
  </svg>
);

const SampleMark = () => identity.sample && <span className="quick-sample">Sample</span>;

function See3d() {
  if (!useSite((s) => s.can3d)) return null;
  return (
    <button type="button" className="button" onClick={() => useSite.getState().setQuick(false)}>
      See the 3D restaurant
    </button>
  );
}

function Dish({ project }: { project: Project }) {
  const heading = `quick-${project.id}`;
  return (
    <article className="quick-dish" aria-labelledby={heading}>
      <div className={`quick-plate ${project.id}`}>
        <DishDrawing id={project.id} label={`Drawing of ${project.dish.toLowerCase()} with its five parts numbered`} />
      </div>
      <div className="quick-order">
        <h3 id={heading} tabIndex={-1}>{project.title}</h3>
        <p className="quick-dish-name">{project.dish}</p>
        <p className="quick-summary">{project.summary}</p>
        <dl>
          <dt>Problem</dt>
          <dd>{project.problem}</dd>
          <dt>Decision</dt>
          <dd>{project.decision}</dd>
        </dl>
        <a className="button primary" href={project.href}>
          Open live project<span className="visually-hidden">: {project.title}</span>
        </a>
      </div>
      <ol className="quick-parts" aria-label={`Built with: ${project.title}`}>
        {ingredientIds.map((id, i) => (
          <li key={id}>
            <span className="quick-number" aria-hidden="true">{i + 1}</span>
            <p className="quick-meaning">{ingredientMeaning[id]}</p>
            <p className="quick-tool">{project.ingredients[id].label}</p>
            <p>{project.ingredients[id].note}</p>
          </li>
        ))}
      </ol>
    </article>
  );
}

/** Opened from another view, not by its own address: arriving on the site must not move the focus. */
let opened = false;
useSite.subscribe((s, before) => {
  if (s.quick !== before.quick) opened = document.getElementById('root')!.hasChildNodes();
});

/** The 2D version of the whole site, shown while `quick` is true. */
export function QuickMenu() {
  const name = useSite((s) => s.name);
  const time = useSite((s) => s.time);
  const { setPanel } = useSite.getState();
  const heading = useRef<HTMLHeadingElement>(null);

  // Start reading at the top. A jump to a section moves on to its own heading right after.
  useEffect(() => {
    if (opened) heading.current!.focus({ preventScroll: true });
  }, []);

  return (
    <div className="quick" data-time={time}>
      <Bar />
      <header className="quick-noren">
        <div className="quick-cloth">
          <Lantern />
          <Lantern />
          <h1 ref={heading} tabIndex={-1} data-view-heading>{withName(site.restaurant, name)}</h1>
          <p>{identity.role}</p>
        </div>
        <div className="quick-flaps" aria-hidden="true">
          <i /><i /><i /><i /><i />
        </div>
      </header>

      <div className="quick-page">
        <section className="quick-intro" aria-label="Introduction">
          <div>
            <p className="quick-tagline">{site.tagline}</p>
            <p>{withName(site.bio, name)}</p>
            <div className="quick-actions">
              <button type="button" className="button primary" onClick={() => setPanel('cv')}>Read the CV</button>
              <See3d />
              {identity.codeUrl && <a className="button" href={identity.codeUrl}>View the code</a>}
              <button type="button" className="button" onClick={() => setPanel('name')}>Change the name</button>
            </div>
            {identity.sample && <p className="quick-small">{site.sampleNotice}</p>}
          </div>
          <div className="quick-board">
            <p className="quick-board-title">
              Menu <span lang="ja">おしながき</span>
            </p>
            <ul>
              {projects.map((p) => (
                <li key={p.id}>
                  <button type="button" onClick={() => jumpTo(`quick-${p.id}`)}>
                    <b>{p.title}</b> <span>{p.dish}</span>
                  </button>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section className="quick-skills" aria-labelledby="quick-skills">
          <h2 id="quick-skills">Skills</h2>
          <ul>
            {identity.skills.map((skill) => <li key={skill}>{skill}</li>)}
          </ul>
        </section>

        <section aria-labelledby="quick-projects">
          <h2 id="quick-projects" tabIndex={-1}>Projects</h2>
          {projects.map((p) => <Dish key={p.id} project={p} />)}
        </section>

        <section aria-labelledby="quick-wall">
          <h2 id="quick-wall" tabIndex={-1}>On the wall</h2>
          {identity.sample && <p>{identity.wallNotice}</p>}
          <div className="quick-wall">
            <article className="quick-degree">
              <SampleMark />
              <h3>{identity.degree.title}</h3>
              <p>{withName(identity.degree.awardedTo, name)}</p>
              <p>{identity.degree.school}</p>
            </article>
            <ul>
              {identity.achievements.map((a) => (
                <li key={a.title}>
                  <h3>{a.title}</h3>
                  <SampleMark />
                  <p>{a.note}</p>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section aria-labelledby="quick-built">
          <h2 id="quick-built">How this shop was built</h2>
          <dl className="quick-built">
            {buildFacts.map(({ term, text }) => (
              <div key={term}>
                <dt>{term}</dt>
                <dd>{text}</dd>
              </div>
            ))}
          </dl>
        </section>

        <section className="quick-leave" aria-labelledby="quick-leave">
          <div>
            <h2 id="quick-leave">Before you leave</h2>
            <p>The CV fits on one printed page. The contact form is an order ticket. {ticket.notice}</p>
          </div>
          <div className="quick-actions">
            <button type="button" className="button primary" onClick={() => setPanel('cv')}>Open the CV</button>
            <button type="button" className="button" onClick={() => setPanel('contact')}>Fill in a ticket</button>
            <See3d />
          </div>
        </section>
      </div>
    </div>
  );
}
