import { afterEach, describe, expect, it, vi } from 'vitest';
import { load, presets, save, STORAGE_KEY, tracks, VOLUME_START } from './pattern';

afterEach(() => {
  vi.restoreAllMocks();
  localStorage.clear();
});

const store = (value: string) => localStorage.setItem(STORAGE_KEY, value);
const first = { grid: presets[0].grid, tempo: 100, volume: VOLUME_START };

describe('pattern storage', () => {
  it('has presets with 16 steps on every track', () => {
    for (const preset of presets) {
      expect(preset.grid).toHaveLength(tracks.length);
      preset.grid.forEach((row) => expect(row).toHaveLength(16));
    }
  });

  it('starts with the first preset', () => expect(load()).toEqual(first));

  it('gives back what was saved', () => {
    const beat = { grid: presets[2].grid, tempo: 76, volume: 0 };
    expect(save(beat)).toBe(true);
    expect(load()).toEqual(beat);
  });

  it.each(['{not json', 'null', '7', '"beat"', '[]'])('survives the corrupt value %s', (value) => {
    store(value);
    expect(load()).toEqual(first);
  });

  it('keeps the good parts of partial data', () => {
    store(JSON.stringify({ rows: { kick: 'x...x', snare: 5, unknown: 'xxxx' }, tempo: 9999, volume: 'loud' }));
    const { grid, tempo, volume } = load();
    expect(grid).toHaveLength(tracks.length);
    grid.forEach((row) => expect(row).toHaveLength(16));
    expect(grid[0].flatMap((on, i) => (on ? [i] : []))).toEqual([0, 4]);
    expect(grid.slice(1).flat()).not.toContain(true);
    expect(tempo).toBe(180);
    expect(volume).toBe(VOLUME_START);
  });

  it('works when storage is blocked', () => {
    const blocked = () => {
      throw new DOMException('blocked', 'SecurityError');
    };
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(blocked);
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(blocked);
    expect(load()).toEqual(first);
    expect(save(first)).toBe(false);
  });
});
