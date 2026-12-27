import { site } from '@/shared/copy';
import { identity } from '@/shared/identity';
import { useSite } from '@/shared/store';

export function Landing() {
  const name = useSite((s) => s.name);
  const scene = useSite((s) => s.scene);
  const { enter, setQuick } = useSite.getState();

  const buttons = [
    <button key="enter" type="button" className={`button ${scene ? 'primary' : ''}`} onClick={enter}>
      Enter restaurant
    </button>,
    <button key="quick" type="button" className={`button ${scene ? '' : 'primary'}`} onClick={() => setQuick(true)}>
      Quick Menu
    </button>,
  ];

  return (
    <section className="menu-landing panel" aria-labelledby="landing-name">
      <div className="menu-landing-text">
        <h1 id="landing-name" tabIndex={-1} data-view-heading>
          {name}
        </h1>
        <p className="menu-landing-role">{identity.role}</p>
        <p>{site.tagline}</p>
      </div>
      <div className="menu-landing-actions">
        <div className="menu-landing-buttons">{scene ? buttons : buttons.toReversed()}</div>
        <p className="menu-small">
          {scene
            ? 'Step inside in 3D, or see it all on one page.'
            : 'Quick Menu is fastest here. The 3D restaurant loads only if you enter.'}
        </p>
      </div>
      {identity.sample && <p className="menu-landing-notice menu-small">{site.sampleNotice}</p>}
    </section>
  );
}
