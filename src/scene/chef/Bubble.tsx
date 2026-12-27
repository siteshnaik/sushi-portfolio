import { Html } from '@react-three/drei';
import { useFrame, useThree } from '@react-three/fiber';
import { useEffect, useMemo, useRef, useState } from 'react';
import { type Camera, type Object3D, Vector3 } from 'three';
import { anchors, type Vec3 } from '@/shared/layout';
import { chefLines, japanese, serveLines, withName } from '@/shared/copy';
import { type Stage, useSite } from '@/shared/store';
import './chef.css';

const VISIBLE_SECONDS = 5;
const EDGE = 12; // px kept free at the sides
const TOP = 68; // px kept free for the bar
const PANEL = 452; // px on the right under the menu or project card, on wide screens
const WIDE = 700; // from this width the serving line goes beside his face, see chef.css

type Topic = keyof typeof chefLines;
const said: Partial<Record<Topic, number>> = {};
/** Takes turns through the lines, so a repeat visit hears something new. */
function next(topic: Topic) {
  const lines = chefLines[topic];
  const i = said[topic] ?? 0;
  said[topic] = i + 1;
  return lines[i % lines.length];
}

/** Returns the line to say now, or null to stay with the current one. */
function useLine() {
  const stage = useSite((s) => s.stage);
  const time = useSite((s) => s.time);
  const project = useSite((s) => s.project);
  const served = useSite((s) => s.served);
  const [line, setLine] = useState({ text: '', count: 0 });
  const before = useRef<{ stage: Stage; time: string } | null>(null);

  useEffect(() => {
    const from = before.current;
    before.current = { stage, time };
    // StrictMode runs this twice with nothing changed; keep the first line.
    if (from?.stage === stage && from.time === time && stage !== 'dish') return;

    let text = '';
    if (stage === 'dish') {
      if (from?.stage === 'dish' && from.time !== time) return;
      if (served && project) text = serveLines[project];
    } else if (stage === 'counter') {
      text = next(!from || from.stage === 'street' ? 'greet' : time);
    } else if (stage === 'menu' || stage === 'wall') {
      if (from?.stage === stage) return; // only the light changed
      text = next(stage);
    }
    setLine((old) => ({ text, count: old.count + 1 }));
  }, [stage, time, project, served]);

  const shout = useSite((s) => s.shout);
  const heard = useRef(shout.count);
  useEffect(() => {
    if (heard.current === shout.count) return;
    heard.current = shout.count;
    setLine((old) => ({ text: shout.text, count: old.count + 1 }));
  }, [shout]);

  return { ...line, stage };
}

const places: Record<Stage, Vec3> = {
  street: [0, 1.85, anchors.chef[2]],
  counter: [0, 1.76, anchors.chef[2]],
  menu: [0, 1.76, anchors.chef[2]],
  dish: [-0.2, 1.32, -3.5], // he leans over the counter here
  wall: [anchors.wall[0], 0.78, anchors.wall[2]],
};

/** Phones: below the frames and the belt, and above his cap instead of beside his face. */
const narrowPlaces: Partial<Record<Stage, Vec3>> = {
  dish: [0, 1.62, -3.5],
  wall: [anchors.wall[0], 0.2, anchors.wall[2]],
};

export function Bubble() {
  const { text, count, stage } = useLine();
  const name = useSite((s) => s.name);
  const narrow = useThree((s) => s.size.width < WIDE);
  const [open, setOpen] = useState(false);
  // Split at odd positions into Japanese words. The name is filled in last, so it is never split.
  const spoken = text.split(japanese).map((part, i) =>
    i % 2 ? (
      <span key={i} lang="ja-Latn">
        {part}
      </span>
    ) : (
      withName(part, name)
    ),
  );
  const left = useRef(0);
  const box = useRef<HTMLDivElement>(null);
  // Html loses its content if its parent element changes, so give it a fixed one.
  const canvas = useThree((s) => s.gl.domElement);
  const portal = useMemo(() => ({ current: canvas.parentElement! }), [canvas]);

  useEffect(() => {
    setOpen(text !== '');
    left.current = VISIBLE_SECONDS;
  }, [text, count]);

  // Counts drawn frames, not wall time, so a slow first load cannot hide an unread line.
  useFrame((_, dt) => {
    if (left.current <= 0) return;
    left.current -= Math.min(dt, 0.25);
    if (left.current <= 0) setOpen(false);
  });

  // Keeps the whole bubble on screen, whatever the camera is doing.
  const place = useMemo(() => {
    const p = new Vector3();
    return (at: Object3D, camera: Camera, size: { width: number; height: number }) => {
      const w = (box.current?.offsetWidth ?? 260) / 2 + EDGE;
      const h = box.current?.offsetHeight ?? 100;
      p.setFromMatrixPosition(at.matrixWorld).project(camera);
      const right = size.width - (box.current?.dataset.stage === 'menu' && size.width >= WIDE ? PANEL : 0);
      // Unless there is room for a column, the wall's notice and buttons run along the bottom, see wall.css.
      const column = size.width >= 1200 && size.width / size.height >= 1.6;
      const bottom = box.current?.dataset.stage === 'wall' && !column ? 124 : 90;
      const beside = box.current?.dataset.stage === 'dish' && size.width >= WIDE;
      const x = ((p.x + 1) / 2) * size.width - (beside ? w : 0);
      const y = ((1 - p.y) / 2) * size.height + (beside ? h / 2 : 0);
      return [Math.max(w, Math.min(right - w, x)), Math.min(size.height - bottom, Math.max(h + TOP, y))];
    };
  }, []);

  return (
    <Html portal={portal} position={(narrow && narrowPlaces[stage]) || places[stage]} calculatePosition={place} zIndexRange={[1, 0]} pointerEvents="none" style={{ pointerEvents: 'none' }}>
      {/* Read from a part that is never hidden: screen readers skip text that arrives in a hidden one. */}
      <p className="visually-hidden" role="status">
        {spoken}
      </p>
      <div ref={box} className="chef-bubble" data-open={open} data-stage={stage} aria-hidden="true">
        {withName(text, name)}
      </div>
    </Html>
  );
}
