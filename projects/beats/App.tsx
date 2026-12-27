import { type PointerEvent, useCallback, useEffect, useRef, useState } from 'react';
import { Board } from './Board';
import { type Beat, emptyGrid, load, presets, save, TEMPO } from './pattern';
import { usePlayer } from './usePlayer';

export function App() {
  const [saved] = useState(load);
  const [beat, setBeat] = useState<Beat>(saved);
  const [volume, setVolume] = useState(saved.volume);
  const [undo, setUndo] = useState<Beat | null>(null);
  const [message, setMessage] = useState('');
  const [blocked, setBlocked] = useState(false);
  const live = useRef(beat);
  const board = useRef<HTMLElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const player = usePlayer({ beat: live, volume, board, canvas, onMessage: setMessage });
  const { audition } = player;
  const swipedFrom = useRef(0);

  /** A swipe that scrolls the page from a slider moves it first, so put the value back. */
  const keepOnScroll = (set: (value: number) => void) => ({
    onPointerDown: (e: PointerEvent<HTMLInputElement>) => {
      swipedFrom.current = e.currentTarget.valueAsNumber;
    },
    onPointerCancel: () => set(swipedFrom.current),
  });

  useEffect(() => {
    live.current = beat;
    setBlocked(!save({ ...beat, volume }));
  }, [beat, volume]);

  const toggle = useCallback(
    (track: number, step: number) => {
      const { grid, tempo } = live.current;
      const on = !grid[track][step];
      const next = grid.map((row, t) => (t === track ? row.with(step, on) : row));
      live.current = { grid: next, tempo };
      setBeat(live.current);
      setUndo(null); // undoing now would throw this edit away
      setMessage('');
      if (on) void audition(track);
    },
    [audition],
  );

  const replace = (next: Beat, said: string) => {
    if (beat.grid.some((row) => row.includes(true))) setUndo(beat);
    setBeat({ grid: next.grid, tempo: next.tempo });
    setMessage(said);
  };

  const bringBack = () => {
    if (!undo) return;
    setBeat(undo);
    setUndo(null);
    setMessage('Your pattern is back.');
  };

  const notice =
    message ||
    player.message ||
    (blocked ? "Your browser is blocking storage, so this pattern won't be kept." : '');

  return (
    <main data-playing={player.playing}>
      <header>
        <a className="button back" href="../../index.html#/project/beats">
          <span aria-hidden="true">←&nbsp;</span>Back to restaurant
        </a>
        <div className="title">
          <svg viewBox="0 0 64 48" aria-hidden="true">
            <rect x="8" y="24" width="48" height="19" rx="9" fill="#fbfaef" />
            <rect x="4" y="10" width="56" height="22" rx="7" fill="#ffd04a" />
            <path d="M12 18h11M41 18h11M12 25h9M43 25h9" stroke="#d98e2b" />
            <path d="M25 10h14v33H25z" fill="#1f4238" />
          </svg>
          <div>
            <h1>Beat Maker</h1>
            <p>Tamago counter: tap the tray, then press Play.</p>
          </div>
        </div>
        <canvas ref={canvas} role="img" aria-label="Sound visualizer" />
      </header>

      <div className="controls">
        <div className="dock">
          <div className="playbar">
            <button
              type="button"
              className="button primary play"
              disabled={player.broken}
              onClick={() => {
                setMessage('');
                if (player.playing) player.stop();
                else void player.start();
              }}
            >
              <span aria-hidden="true">{player.playing ? '■' : '▶'}&nbsp;</span>
              {player.playing ? 'Stop' : 'Play'}
            </button>
            <button
              type="button"
              className="button"
              onClick={() => replace({ grid: emptyGrid(), tempo: beat.tempo }, 'Pattern cleared.')}
            >
              Clear
            </button>
            <button type="button" className="button" aria-disabled={!undo} onClick={bringBack}>
              Undo
            </button>
          </div>
          <p className="notice" role="status">
            {notice}
          </p>
        </div>
        <div className="sliders">
          <label>
            <span>
              Tempo <output aria-hidden="true">{beat.tempo} BPM</output>
            </span>
            <input
              type="range"
              aria-label="Tempo"
              aria-valuetext={`${beat.tempo} beats per minute`}
              min={TEMPO.min}
              max={TEMPO.max}
              value={beat.tempo}
              onChange={(e) => setBeat({ grid: beat.grid, tempo: e.target.valueAsNumber })}
              {...keepOnScroll((tempo) => setBeat(({ grid }) => ({ grid, tempo })))}
            />
          </label>
          <label>
            <span>
              Volume <output aria-hidden="true">{volume}%</output>
            </span>
            <input
              type="range"
              aria-label="Volume"
              aria-valuetext={`${volume} percent`}
              min={0}
              max={100}
              value={volume}
              onChange={(e) => setVolume(e.target.valueAsNumber)}
              {...keepOnScroll(setVolume)}
            />
          </label>
        </div>
        <div className="presets" role="group" aria-label="Presets">
          <span aria-hidden="true">Presets</span>
          {presets.map((preset) => (
            <button
              key={preset.name}
              type="button"
              className="button"
              onClick={() => replace(preset, `Loaded ${preset.name}.`)}
            >
              {preset.name}
            </button>
          ))}
        </div>
      </div>

      <section className="tray" ref={board} aria-labelledby="pattern-title">
        <h2 id="pattern-title" className="visually-hidden">
          Pattern, 16 steps
        </h2>
        <p className="visually-hidden">Arrow keys move around the grid. Space switches a step on or off.</p>
        <Board grid={beat.grid} onToggle={toggle} />
      </section>
    </main>
  );
}
