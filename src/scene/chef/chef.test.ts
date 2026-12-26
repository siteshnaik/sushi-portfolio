import { Mesh, PerspectiveCamera } from 'three';
import { beforeEach, expect, test, vi } from 'vitest';
import { useSite } from '@/shared/store';
import { type Action, createBrain, DURATION } from './brain';
import { createRig } from './rig';

const FRAME = 1 / 60;
let finished: ReturnType<typeof vi.fn<() => void>>;
let brain: ReturnType<typeof createBrain>;

/** Runs frames for a while and returns what he was seen doing. */
function run(seconds: number, reduced = false, dt = FRAME) {
  const seen = new Set<string>();
  for (let t = 0; t < seconds; t += dt) {
    brain.update(dt, useSite.getState(), reduced);
    seen.add(brain.action);
  }
  return seen;
}

beforeEach(() => {
  useSite.setState(useSite.getInitialState(), true);
  const real = useSite.getState().finishServing;
  finished = vi.fn(real);
  useSite.setState({ finishServing: finished });
  brain = createBrain();
});

test('an order is sliced, then served exactly once in under 1.4 s', () => {
  expect(DURATION.slice).toBeLessThan(1.4);
  useSite.getState().openMenu();
  run(0.5);
  useSite.getState().serve('tasks');
  expect(run(1)).toEqual(new Set(['slice']));
  expect(useSite.getState().served).toBe(false);
  expect(run(0.4)).toContain('proud');
  expect(useSite.getState().served).toBe(true);
  run(5);
  expect(finished).toHaveBeenCalledTimes(1);
});

test('leaving mid-order never serves it', () => {
  useSite.getState().serve('tasks');
  run(0.8);
  useSite.getState().back();
  run(5);
  expect(finished).not.toHaveBeenCalled();
});

test('changing the order starts slicing again', () => {
  useSite.getState().serve('tasks');
  run(1);
  useSite.getState().serve('game');
  run(1);
  expect(finished).not.toHaveBeenCalled();
  run(0.4);
  expect(finished).toHaveBeenCalledTimes(1);
});

test('skip and reduced motion serve right away', () => {
  useSite.getState().serve('tasks');
  run(0.3);
  useSite.getState().skip();
  run(FRAME);
  expect(finished).toHaveBeenCalledTimes(1);

  useSite.getState().serve('beats');
  run(FRAME, true);
  expect(finished).toHaveBeenCalledTimes(2);
});

test('a dish opened from a link does not replay slicing', () => {
  useSite.setState({ stage: 'dish', project: 'game', served: true });
  expect(run(3)).toEqual(new Set(['proud']));
  expect(finished).not.toHaveBeenCalled();
});

test('he waves when you come in, and only then', () => {
  run(0.2);
  useSite.getState().enter();
  expect(run(1)).toEqual(new Set(['wave']));
  run(3);
  expect(brain.action).toBe('idle');
  useSite.getState().openMenu();
  run(1);
  useSite.getState().back();
  expect(run(3)).toEqual(new Set(['wink', 'idle']));
});

test('poses blend the same at any frame rate and stay finite', () => {
  const camera = new PerspectiveCamera();
  camera.position.set(0, 1.85, -0.7);
  camera.updateMatrixWorld();
  const pose = (dt: number) => {
    const rig = createRig();
    for (let i = 0; i < Math.round(0.4 / dt); i++) {
      rig.update({ dt, action: 'wall', t: 0, project: null, reduced: false, camera, pointer: { x: 0.5, y: 0.2 } });
    }
    rig.object.updateMatrixWorld(true);
    const numbers: number[] = [];
    rig.object.traverse((o) => numbers.push(...o.matrixWorld.elements));
    return numbers;
  };
  const fast = pose(1 / 100);
  const slow = pose(1 / 20);
  expect(fast.every(Number.isFinite)).toBe(true);
  expect(Math.max(...fast.map((n, i) => Math.abs(n - slow[i])))).toBeLessThan(0.05);
});

test('he stays within the drawing budget in every action', () => {
  const camera = new PerspectiveCamera();
  for (const action of Object.keys(DURATION) as Action[]) {
    const rig = createRig();
    for (let i = 0; i < 30; i++) {
      rig.update({ dt: FRAME, action, t: i * FRAME, project: 'tasks', reduced: false, camera, pointer: null });
    }
    let calls = 0;
    let triangles = 0;
    rig.object.traverseVisible((o) => {
      if (!(o instanceof Mesh)) return;
      calls++;
      triangles += (o.geometry.index ?? o.geometry.getAttribute('position')).count / 3;
    });
    expect(calls, action).toBeLessThanOrEqual(40);
    expect(triangles, action).toBeLessThanOrEqual(25_000);
  }
});