import { useEffect, useRef } from 'react';
import { buildFacts, withName } from '@/shared/copy';
import { identity } from '@/shared/identity';
import { Sheet } from '@/shared/Sheet';
import { useSite } from '@/shared/store';
import { type Frame, frames, pictureSize } from './frames';
import { loadFonts, paintPicture } from './paint';
import { useWall } from './state';
import './wall.css';

export function WallPanel() {
  const atWall = useSite((s) => s.stage === 'wall');
  return atWall ? <FrameList /> : null;
}

function FrameList() {
  const { open, setOpen, setLit } = useWall();
  const shown = frames.find((f) => f.id === open);

  // Leaving the wall, also with the browser's Back button, puts everything down.
  useEffect(() => () => useWall.setState({ open: null, lit: null }), []);

  return (
    <section className="wall-panel" aria-label="Achievements wall">
      {identity.sample && <p className="wall-notice">{identity.wallNotice}</p>}
      <ul className="wall-list">
        {frames.map((frame) => (
          <li key={frame.id}>
            <button
              type="button"
              data-own={frame.look === 'paper' || undefined}
              onClick={() => setOpen(frame.id)}
              onPointerEnter={(e) => e.pointerType === 'mouse' && setLit(frame.id)}
              onPointerLeave={() => setLit(null)}
              onFocus={() => setLit(frame.id)}
              onBlur={() => setLit(null)}
            >
              {frame.label}
            </button>
          </li>
        ))}
      </ul>
      {shown && <Detail frame={shown} onClose={() => setOpen(null)} />}
    </section>
  );
}

function Detail({ frame, onClose }: { frame: Frame; onClose: () => void }) {
  const name = useSite((s) => s.name);
  return (
    <Sheet title={frame.title} onClose={onClose} className="wall-sheet">
      <div className="wall-detail">
        <Picture frame={frame} name={name} />
        {frame.look !== 'paper' ? (
          <div>
            {frame.sample && <p className="wall-sample">Sample</p>}
            {frame.lines.map((line) => (
              <p key={line}>{withName(line, name)}</p>
            ))}
          </div>
        ) : (
          <dl>
            {buildFacts.map(({ term, text }) => (
              <div key={term}>
                <dt>{term}</dt>
                <dd>{text}</dd>
              </div>
            ))}
          </dl>
        )}
      </div>
    </Sheet>
  );
}

/** The same drawing as on the wall. Everything it says is also in the text beside it. */
function Picture({ frame, name }: { frame: Frame; name: string }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [width, height] = pictureSize(frame).map((cm) => Math.round(cm * 10));

  useEffect(() => {
    let cancelled = false;
    void loadFonts(name).then(() => {
      const ctx = canvas.current?.getContext('2d');
      if (!cancelled && ctx) paintPicture(ctx, frame, name, 10);
    });
    return () => {
      cancelled = true;
    };
  }, [frame, name]);

  return (
    <canvas
      ref={canvas}
      className="wall-picture"
      data-look={frame.look}
      style={{ borderColor: frame.color }}
      width={width}
      height={height}
      aria-hidden="true"
    />
  );
}
