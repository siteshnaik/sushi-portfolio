import { describe, expect, it } from 'vitest';
import { anchors, room } from '@/shared/layout';
import { frames } from './frames';

const edges = ({ at: [x, y], size: [w, h] }: (typeof frames)[number]) => ({
  left: x - w / 2,
  right: x + w / 2,
  low: y - h / 2,
  high: y + h / 2,
});

describe('hanging plan', () => {
  it('has the degree, five achievements and one frame that is not a sample', () => {
    expect(new Set(frames.map((f) => f.id)).size).toBe(7);
    expect(frames.filter((f) => !f.sample).map((f) => f.id)).toEqual(['blueprint']);
  });

  it('makes the degree the largest', () => {
    const area = frames.map(({ size: [w, h] }) => w * h);
    expect(area.indexOf(Math.max(...area))).toBe(0);
  });

  it('keeps every frame in view, above the belt and below the rail', () => {
    for (const { left, right, low, high } of frames.map(edges)) {
      expect(Math.max(-left, right)).toBeLessThanOrEqual(152);
      expect(low).toBeGreaterThanOrEqual(125);
      expect(high).toBeLessThanOrEqual(285);
    }
  });

  it('leaves space between any two frames', () => {
    frames.map(edges).forEach((a, i, all) => {
      for (const b of all.slice(i + 1)) {
        const gap = Math.max(a.left - b.right, b.left - a.right, a.low - b.high, b.low - a.high);
        expect(gap).toBeGreaterThanOrEqual(5);
      }
    });
  });

  it('leaves at least 40% of the wall above the belt empty', () => {
    const wall = room.depth * 100 * (room.height - anchors.belt[1]) * 100;
    const covered = frames.reduce((sum, { size: [w, h] }) => sum + w * h, 0);
    expect(covered / wall).toBeLessThan(0.6);
  });
});
