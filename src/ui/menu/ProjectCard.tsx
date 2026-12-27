import { useEffect, useRef, useState } from 'react';
import { identity } from '@/shared/identity';
import { food } from '@/shared/palette';
import { type IngredientId, ingredientMeaning, type Project, type ProjectId } from '@/shared/projects';
import { addressOf } from '@/shared/routes';
import { useSite } from '@/shared/store';
import { DishArt } from './art';

const topping: Record<ProjectId, { name: string; color: string }> = {
  tasks: { name: 'Fish', color: food.salmon },
  game: { name: 'Fish', color: food.salmon },
  weather: { name: 'Fish', color: food.tuna },
  beats: { name: 'Egg', color: food.tamago },
};

const ingredients = Object.keys(ingredientMeaning) as IngredientId[];

function CopyLink({ project }: { project: Project }) {
  const [result, setResult] = useState<'copied' | 'refused' | null>(null);
  const link =
    location.origin + location.pathname + addressOf({ stage: 'dish', project: project.id, panel: null, quick: false });

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(link);
      setResult('copied');
    } catch {
      setResult('refused'); // no permission, or not a secure page
    }
  };

  return (
    <>
      <button type="button" className="button" onClick={copy}>
        Copy link
      </button>
      <div className="menu-copy-result menu-small" role="status" data-shown={result !== null}>
        {result === 'copied' && 'Link copied.'}
        {result === 'refused' && (
          <label>
            Your browser blocked copying. Here is the link:
            <input readOnly value={link} onFocus={(e) => e.target.select()} />
          </label>
        )}
      </div>
    </>
  );
}

export function ProjectCard({ project }: { project: Project }) {
  const served = useSite((s) => s.served);
  const lifted = useSite((s) => s.ingredient);
  const scene = useSite((s) => s.scene);
  const { lift } = useSite.getState();
  const [folded, setFolded] = useState(false); // phones only, see menu.css
  const list = useRef<HTMLUListElement>(null);

  // The visitor may have lifted it from the plate, so bring its note into view.
  useEffect(() => {
    list.current?.querySelector('[data-lifted=true]')?.scrollIntoView({ block: 'nearest' });
  }, [lifted]);

  const about = {
    rice: { name: 'Rice', color: food.rice },
    fish: topping[project.id],
    nori: { name: 'Nori', color: food.nori },
    soy: { name: 'Soy sauce', color: food.soy },
    wasabi: { name: 'Wasabi', color: food.wasabi },
  };

  return (
    <section className="menu-side menu-card panel" aria-labelledby="card-heading" data-folded={folded}>
      <header className="menu-side-head">
        <DishArt id={project.id} />
        <div>
          <h2 id="card-heading" tabIndex={-1} data-view-heading>
            {project.title}
          </h2>
          <p className="menu-dish" role="status">
            {project.dish}
            {!served && <span className="menu-tag">On its way</span>}
          </p>
        </div>
        <button type="button" className="button menu-card-fold" aria-expanded={!folded} onClick={() => setFolded(!folded)}>
          {folded ? 'More' : 'Less'}
          <span className="visually-hidden"> about {project.title}</span>
        </button>
      </header>
      {folded && lifted && (
        <p className="menu-card-peek">
          <strong>{project.ingredients[lifted].label}:</strong> {project.ingredients[lifted].note}
        </p>
      )}
      <div className="menu-side-body">
        <p>{project.summary}</p>
        {identity.codeUrl && (
          <a className="menu-code" href={identity.codeUrl}>
            View the code
          </a>
        )}
        <h3>The problem</h3>
        <p>{project.problem}</p>
        <h3>Key decision</h3>
        <p>{project.decision}</p>
        <h3>Built with</h3>
        {scene && <p className="menu-small">Pick one to lift it off the plate.</p>}
        <ul ref={list} className="menu-ingredients">
          {ingredients.map((id) => {
            const { label, note } = project.ingredients[id];
            const open = lifted === id;
            return (
              <li key={id} data-lifted={open}>
                <button type="button" aria-pressed={open} onClick={() => lift(open ? null : id)}>
                  <i aria-hidden="true" style={{ background: about[id].color }} />
                  <span>
                    <span className="menu-small">{ingredientMeaning[id]}</span>
                    <strong>{label}</strong>
                  </span>
                  <span className="menu-small">{about[id].name}</span>
                </button>
                {/* The hardest part is what recruiters look for, so its note never hides. */}
                <p aria-live="polite">{(open || id === 'wasabi') && note}</p>
              </li>
            );
          })}
        </ul>
      </div>
      <footer className="menu-side-foot">
        <a className="button primary" href={project.href}>
          Open live project
        </a>
        <CopyLink project={project} />
      </footer>
    </section>
  );
}
