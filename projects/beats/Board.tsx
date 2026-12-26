import { type KeyboardEvent, memo, useRef, useState } from 'react';
import { type Grid, tracks } from './pattern';
import { STEPS } from './scheduler';

const moves: Record<string, [track: number, step: number]> = {
  ArrowLeft: [0, -1],
  ArrowRight: [0, 1],
  ArrowUp: [-1, 0],
  ArrowDown: [1, 0],
};

interface Props {
  grid: Grid;
  onToggle: (track: number, step: number) => void;
}

/** The grid is one tab stop; arrow keys move inside it. */
export const Board = memo(function Board({ grid, onToggle }: Props) {
  const [at, setAt] = useState<[number, number]>([0, 0]);
  const buttons = useRef<(HTMLButtonElement | null)[]>([]);

  const onKeyDown = (e: KeyboardEvent) => {
    let [track, step] = at;
    if (e.ctrlKey || e.altKey || e.metaKey) return;
    if (e.key === 'Home') step = 0;
    else if (e.key === 'End') step = STEPS - 1;
    else if (moves[e.key]) {
      track = Math.min(tracks.length - 1, Math.max(0, track + moves[e.key][0]));
      step = (step + moves[e.key][1] + STEPS) % STEPS;
    } else return;
    e.preventDefault();
    buttons.current[track * STEPS + step]?.focus();
  };

  return (
    <div className="tracks" onKeyDown={onKeyDown}>
      {tracks.map((t, track) => (
        <div key={t.id} role="group" aria-label={t.name} className={'note' in t ? 'track melody' : 'track'}>
          <span className="track-name" aria-hidden="true">
            {t.name}
          </span>
          {[0, 4, 8, 12].map((first) => (
            <div key={first} className="beat">
              {grid[track].slice(first, first + 4).map((on, i) => {
                const step = first + i;
                return (
                  <button
                    key={step}
                    ref={(el) => {
                      buttons.current[track * STEPS + step] = el;
                    }}
                    type="button"
                    className="cell"
                    data-step={step}
                    aria-label={`${t.name}, step ${step + 1}`}
                    aria-pressed={on}
                    tabIndex={at[0] === track && at[1] === step ? 0 : -1}
                    onFocus={() => setAt([track, step])}
                    onClick={() => onToggle(track, step)}
                  />
                );
              })}
            </div>
          ))}
        </div>
      ))}
    </div>
  );
});
