import { type ReactNode, useEffect } from 'react';
import { identity } from '@/shared/identity';
import { useSite } from '@/shared/store';
import './extras.css';
import { startSound } from './sound';
import { PATS_FOR_SECRET, useExtras } from './state';
import { Ticket } from './Ticket';

const icon = (paths: ReactNode) => (
  <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true">
    {paths}
  </svg>
);
const speaker = <path className="solid" d="M3 9.5h3.5L12 5v14l-5.5-4.5H3z" />;
const soundOn = icon(<>{speaker}<path d="M15.5 9a4.2 4.2 0 0 1 0 6M18.2 6.5a8 8 0 0 1 0 11" /></>);
const soundOff = icon(<>{speaker}<path d="m16 9.5 5 5m0-5-5 5" /></>);
const bell = icon(<><path className="solid" d="M4 16a8 8 0 0 1 16 0z" /><path d="M3 19.5h18M12 8V5m-2 0h4" /></>);
const cat = icon(
  <><path className="solid" d="M4.5 4.5 9 7.2a9 9 0 0 1 6 0l4.5-2.7v8.3c0 4-3.4 6.7-7.5 6.7s-7.5-2.7-7.5-6.7z" /><path d="M9 12v1m6-1v1m-4.5 2.5q1.5 1 3 0" /></>,
);
const pause = icon(<path d="M9 6v12m6-12v12" />);
const play = icon(<path className="solid" d="M8 5.5 18.5 12 8 18.5z" />);

const purrs = ['The cat blinks slowly.', 'The cat purrs.', 'The cat leans in for more.', 'The cat is up to something.'];
const secret = 'Gold coins fly everywhere, and the cat puts on sunglasses.';
const describe = (pats: number) => (pats === 0 ? '' : pats % PATS_FOR_SECRET === 0 ? secret : purrs[(pats % PATS_FOR_SECRET) - 1]);

function CounterButtons() {
  const pats = useExtras((s) => s.pats);
  const { ring, pat } = useExtras.getState();
  return (
    <>
      <button type="button" className="button" title="Ring the bell" onClick={ring}>
        {bell}
        <span>Ring the bell</span>
      </button>
      <button type="button" className="button" title="Pet the lucky cat" onClick={pat}>
        {cat}
        <span>Pet the lucky cat</span>
      </button>
      <p className="visually-hidden" role="status">
        {describe(pats)}
      </p>
    </>
  );
}

function BeltControls() {
  const moving = useExtras((s) => s.beltMoving);
  const label = moving ? 'Stop the skill belt' : 'Start the skill belt';
  return (
    <>
      <section className="visually-hidden" aria-label="Skills on the conveyor belt">
        <ul>
          {identity.skills.map((skill) => (
            <li key={skill}>{skill}</li>
          ))}
        </ul>
      </section>
      <button type="button" className="button" title={label} onClick={useExtras.getState().toggleBelt}>
        {moving ? pause : play}
        <span>{label}</span>
      </button>
    </>
  );
}

/** The HTML side of the extras. Must not import three. */
export function ExtrasPanel() {
  const stage = useSite((s) => s.stage);
  const showing3d = useSite((s) => s.scene && !s.quick);
  const sound = useSite((s) => s.sound);
  const ticketOpen = useSite((s) => s.panel === 'contact');

  useEffect(startSound, []);

  return (
    <>
      {showing3d && (
        <div className="extras" data-stage={stage} role="group" aria-label="Little extras">
          {(stage === 'counter' || stage === 'menu') && <CounterButtons />}
          {stage === 'wall' && <BeltControls />}
          <button type="button" className="button extras-sound" title="Sound" aria-pressed={sound} onClick={useSite.getState().toggleSound}>
            {sound ? soundOn : soundOff}
            <span>Sound</span>
          </button>
        </div>
      )}
      {ticketOpen && <Ticket />}
    </>
  );
}
