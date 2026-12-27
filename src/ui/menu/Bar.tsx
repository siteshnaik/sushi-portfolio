import { useEffect, useRef, useState } from 'react';
import { site, withName } from '@/shared/copy';
import { useSite } from '@/shared/store';
import { Icon } from './art';

export function Bar() {
  const { stage, time, name, scene, still } = useSite();
  const { back, openMenu, lookAtWall, setPanel, toggleTime, toggleStill, setQuick } = useSite.getState();
  const [open, setOpen] = useState(false);
  const nav = useRef<HTMLElement>(null);
  const more = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const onPress = (e: PointerEvent) => !nav.current?.contains(e.target as Node) && setOpen(false);
    document.addEventListener('pointerdown', onPress);
    return () => document.removeEventListener('pointerdown', onPress);
  }, [open]);

  /** Closes the small-screen list first, so a sheet returns focus to a button that still shows. */
  const pick = (action: () => void) => () => {
    if (open) more.current?.focus();
    setOpen(false);
    action();
  };
  // These views need the 3D. Without it, go to the same part of the Quick Menu.
  const visit = (action: () => void, heading: string) =>
    pick(() => {
      if (scene) return action();
      setQuick(true);
      requestAnimationFrame(() => document.getElementById(heading)?.focus());
    });
  const motion = still ? 'Resume motion' : 'Pause motion';
  const next = time === 'day' ? 'night' : 'day';

  return (
    <header className="bar">
      {stage !== 'street' && (
        <button type="button" className="button bar-back" onClick={back}>
          <Icon name="back" />
          Back
        </button>
      )}
      <button type="button" className="bar-sign" onClick={() => setPanel('name')} title="Change the name">
        <span>{withName(site.restaurant, name)}</span>
        <Icon name="pencil" />
        <span className="visually-hidden">, change the name</span>
      </button>
      <nav
        ref={nav}
        aria-label="Main"
        onBlur={(e) => e.relatedTarget && !e.currentTarget.contains(e.relatedTarget) && setOpen(false)}
        onKeyDown={(e) => {
          if (e.key !== 'Escape' || !open) return;
          e.stopPropagation(); // not also a "skip"
          more.current?.focus();
          setOpen(false);
        }}
      >
        <button
          ref={more}
          type="button"
          className="flap bar-more"
          aria-expanded={open}
          aria-controls="bar-list"
          onClick={() => setOpen(!open)}
        >
          <Icon name="more" />
          More
        </button>
        <ul id="bar-list" className="bar-list" data-open={open}>
          <li>
            <button
              type="button"
              className="flap"
              aria-current={stage === 'menu' || stage === 'dish' ? 'true' : undefined}
              onClick={visit(openMenu, 'quick-projects')}
            >
              Projects
            </button>
          </li>
          <li>
            <button
              type="button"
              className="flap"
              aria-current={stage === 'wall' ? 'true' : undefined}
              onClick={visit(lookAtWall, 'quick-wall')}
            >
              Wall
            </button>
          </li>
          <li>
            <button type="button" className="flap" onClick={pick(() => setPanel('cv'))}>
              CV
            </button>
          </li>
          <li>
            <button type="button" className="flap" onClick={pick(() => setPanel('contact'))}>
              Contact
            </button>
          </li>
          <li>
            <button type="button" className="flap" aria-label={`Switch to ${next}`} onClick={toggleTime}>
              <Icon name={next} />
              {next === 'night' ? 'Night' : 'Day'}
            </button>
          </li>
          {scene && (
            <li>
              <button type="button" className="flap flap-motion" aria-label={motion} title={motion} onClick={toggleStill}>
                <Icon name={still ? 'play' : 'pause'} />
                <span>{motion}</span>
              </button>
            </li>
          )}
          {/* On the street the landing panel already has this button. */}
          {stage !== 'street' && (
            <li>
              <button type="button" className="flap flap-quick" onClick={pick(() => setQuick(true))}>
                Quick Menu
              </button>
            </li>
          )}
        </ul>
      </nav>
    </header>
  );
}
