import { STEPS } from './scheduler';

export const tracks = [
  { id: 'kick', name: 'Kick' },
  { id: 'snare', name: 'Snare' },
  { id: 'hat', name: 'Hat' },
  { id: 'clap', name: 'Clap' },
  // C major pentatonic, high to low, so any mix of notes sounds good
  { id: 'a', name: 'Melody A', note: 880 },
  { id: 'g', name: 'Melody G', note: 783.99 },
  { id: 'e', name: 'Melody E', note: 659.25 },
  { id: 'd', name: 'Melody D', note: 587.33 },
  { id: 'c', name: 'Melody C', note: 523.25 },
] as const;

export type TrackId = (typeof tracks)[number]['id'];

/** One row of 16 switches per track, in the order of `tracks`. */
export type Grid = boolean[][];

export const TEMPO = { min: 60, max: 180, start: 100 };
export const VOLUME_START = 70;
export const STORAGE_KEY = 'sushi-beats';

export interface Beat {
  grid: Grid;
  tempo: number;
}

const row = (marks = '') => Array.from({ length: STEPS }, (_, i) => marks[i] === 'x');
const beat = (tempo: number, marks: Partial<Record<TrackId, string>>): Beat => ({
  tempo,
  grid: tracks.map((t) => row(marks[t.id]?.replaceAll(' ', ''))),
});

export const emptyGrid = (): Grid => tracks.map(() => row());

export const presets: (Beat & { name: string })[] = [
  {
    name: 'Tamago groove',
    ...beat(100, {
      kick: 'x... .... x.x. ....',
      snare: '.... x... .... x...',
      hat: 'x.x. x.x. x.x. x.xx',
      a: '.... .... ...x ....',
      g: '.... ..x. x... ....',
      e: '...x .... .... x...',
      c: 'x... .... .... ..x.',
    }),
  },
  {
    name: 'Harbour house',
    ...beat(122, {
      kick: 'x... x... x... x...',
      hat: '..x. ..x. ..x. ..x.',
      clap: '.... x... .... x...',
      a: '.... ..x. .... ....',
      e: '..x. .... ..x. ..x.',
      c: 'x... .... x... ....',
    }),
  },
  {
    name: 'Lantern lo-fi',
    ...beat(76, {
      kick: 'x... ...x ..x. ....',
      snare: '.... x... .... x...',
      hat: 'x.x. x.x. x.x. x.x.',
      g: '.... .... x... ....',
      e: '..x. .... .... .x..',
      d: '.... ..x. .... ....',
      c: 'x... .... .... ...x',
    }),
  },
  {
    name: 'Counter break',
    ...beat(138, {
      kick: 'x.x. .... ..xx ....',
      snare: '.... x..x .x.. x..x',
      hat: 'x.x. x.x. x.x. x.x.',
      clap: '.... .... .... x...',
      a: '...x .... .... ..x.',
      d: '.... ..x. ...x ....',
    }),
  },
];

export interface Saved extends Beat {
  volume: number;
}

const within = (value: unknown, min: number, max: number, otherwise: number) =>
  typeof value === 'number' && Number.isFinite(value)
    ? Math.min(max, Math.max(min, Math.round(value)))
    : otherwise;

/** Whatever is missing or broken in storage is replaced; it never throws. */
export function load(): Saved {
  const fresh: Saved = { grid: presets[0].grid, tempo: TEMPO.start, volume: VOLUME_START };
  try {
    const data = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? 'null');
    if (typeof data !== 'object' || data === null) return fresh;
    const rows = typeof data.rows === 'object' && data.rows !== null ? data.rows : null;
    return {
      grid: rows
        ? tracks.map((t) => {
            const marks: unknown = rows[t.id];
            return row(typeof marks === 'string' ? marks : '');
          })
        : fresh.grid,
      tempo: within(data.tempo, TEMPO.min, TEMPO.max, fresh.tempo),
      volume: within(data.volume, 0, 100, fresh.volume),
    };
  } catch {
    return fresh;
  }
}

/** False when the browser refuses to store anything. */
export function save({ grid, tempo, volume }: Saved): boolean {
  const rows = Object.fromEntries(
    tracks.map((t, i) => [t.id, grid[i].map((on) => (on ? 'x' : '.')).join('')]),
  );
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ rows, tempo, volume }));
    return true;
  } catch {
    return false;
  }
}
