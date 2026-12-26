import { Raycaster, Vector3, Mesh } from 'three';
import { describe, expect, it } from 'vitest';
import { projects } from '@/shared/projects';
import type { Model } from './kit';
import { ARRIVED, ingredientIds, liftAt, pulse, slid, stretch } from './motion';
import { dishFor, stackOf } from './recipes';

const triangles = ({ body, ink }: Model) =>
  body.getAttribute('position').count / 3 + (ink.index?.count ?? ink.getAttribute('position').count) / 3;

describe.each(projects.map((p) => p.id))('%s dish', (id) => {
  const dish = dishFor(id);

  it('is well formed, stands on the counter and stays within its depth', () => {
    for (const { body, ink } of [dish.plate, ...ingredientIds.map((i) => dish.parts[i].whole)]) {
      for (const geometry of [body, ink]) expect(Array.from(geometry.getAttribute('position').array).every(Number.isFinite)).toBe(true);
    }
    dish.plate.body.computeBoundingBox();
    const { min, max } = dish.plate.body.boundingBox!;
    expect(min.y).toBeGreaterThanOrEqual(-0.001);
    expect(max.z).toBeLessThan(0.25);
  });

  it('stays light', () => {
    const total = triangles(dish.plate) + ingredientIds.reduce((sum, i) => sum + triangles(dish.parts[i].whole), 0);
    expect(total).toBeLessThan(50_000);
  });

  it('splits into a picked piece and the rest without losing anything', () => {
    for (const { whole, picked, rest } of Object.values(dish.parts))
      expect(triangles(picked) + (rest ? triangles(rest) : 0)).toBe(triangles(whole));
  });

  it('puts the pick-up point inside its click area', () => {
    for (const i of ingredientIds) {
      const { hit, pivot } = dish.parts[i];
      const eye = new Vector3(0, 0.85, 1.25).sub(pivot);
      const ray = new Raycaster(eye, eye.clone().negate().normalize());
      expect(ray.intersectObject(new Mesh(hit)).length).toBeGreaterThan(0);
    }
  });
});

it('stacks one plate per viewed project', () => {
  expect(triangles(stackOf(['tasks', 'game']))).toBe(2 * triangles(stackOf(['tasks'])));
});

it('ends every movement exactly in place', () => {
  expect(slid(0)).toBe(0);
  expect(slid(ARRIVED)).toBe(1);
  expect(stretch(ARRIVED)).toBeCloseTo(0);
  ingredientIds.forEach((_, i) => expect(pulse(ARRIVED, i)).toBeCloseTo(0));
  expect(liftAt(0)).toEqual({ sticks: 0, forward: 0, up: 0 });
  expect(liftAt(1).up).toBeCloseTo(1);
});
