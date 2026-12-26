import type { Action } from './brain';
import type { Expression, Hand } from './parts';

/** Everything that blends smoothly. Hands are wrist positions in chef space; r is his right (-x). */
const base = {
  step: 0, // metres towards the counter
  sink: 0,
  sway: 0,
  lean: 0,
  twist: 0,
  tilt: 0,
  headX: 0,
  headY: 0,
  headZ: 0,
  look: 1, // how much he follows the visitor
  eyesDown: 0,
  rx: -0.34, ry: 0.75, rz: 0.06, rrx: Math.PI, rry: 0.6, rrz: 0,
  lx: 0.31, ly: 0.82, lz: 0.09, lrx: 0.3, lry: 0, lrz: 1.9,
  elbowsOut: 0.6,
  browUp: 0,
  browTilt: 0, // positive looks determined
  board: 0,
  cutting: 0,
};
export type Pose = typeof base;
export const poseKeys = Object.keys(base) as (keyof Pose)[];
export const newPose = (): Pose => ({ ...base });

// One hand on his hip, the other on his apron strap.
const idle: Partial<Pose> = {
  headZ: 0.05, browUp: 0.003, twist: 0.06, elbowsOut: 1,
  rx: -0.15, ry: 0.985, rz: 0.235, rrx: 0.1, rry: 0.2, rrz: -0.35,
};
const wave: Partial<Pose> = {
  tilt: 0.05, headZ: -0.1, twist: 0.08, browUp: 0.016,
  rx: -0.4, ry: 1.42, rz: 0.14, rrx: 0, rry: 0, rrz: 0.1, elbowsOut: 0.9,
};
const menu: Partial<Pose> = {
  headZ: 0.07, headY: 0.12, browUp: 0.008, twist: -0.05, elbowsOut: 0.7,
  lx: 0.47, ly: 1.0, lz: 0.22, lrx: 0.1, lry: 0, lrz: 0, board: 1,
  rx: 0.0, ry: 0.99, rz: 0.29, rrx: 0.2, rry: 0.2, rrz: -1,
};
const slice: Partial<Pose> = {
  step: 0.5, sink: 0.03, lean: 0.24, headX: 0.04, headZ: 0.06, look: 0.35, eyesDown: 1, browTilt: 0.3, browUp: -0.008,
  rx: -0.1, ry: 1.14, rz: 0.32, rrx: 1.4, rry: 0, rrz: -0.1, elbowsOut: 1,
  lx: 0.17, ly: 1.16, lz: 0.36, lrx: 1.7, lry: 0, lrz: 0.5, cutting: 1,
};
const push: Partial<Pose> = {
  ...slice, headX: 0, look: 0.9, eyesDown: 0, browTilt: 0, browUp: 0.01, cutting: 0,
  rx: -0.13, ry: 1.14, rz: 0.46, rrx: 1.75, rry: 0, rrz: 0, lx: 0.13, ly: 1.14, lz: 0.46, lrx: 1.75, lrz: 0,
};
const proud: Partial<Pose> = {
  step: 0.5, sink: 0.07, lean: 0.24, headZ: -0.06, browUp: 0.012, elbowsOut: 1,
  rx: -0.31, ry: 1.12, rz: 0.36, rrx: 1.55, rry: 0, rrz: -0.3, lx: 0.31, ly: 1.12, lz: 0.36, lrx: 1.55, lry: 0, lrz: 0.3,
};
const wall: Partial<Pose> = {
  twist: -0.45, headY: -0.45, look: 0, tilt: 0.04, browUp: 0.014,
  rx: -0.56, ry: 1.2, rz: 0.2, rrx: 0, rry: 0.5, rrz: 1.2, elbowsOut: 0.3,
};

export interface Look {
  face: Expression;
  right: Hand;
  left: Hand;
}

const CUT = 0.3; // seconds per cut
export const CUTS = 3;
export const cutAt = (i: number) => (i + 0.5) * CUT;

/** Writes the wanted pose for this moment into `out` and `look`. */
export function poseFor(action: Action, t: number, out: Pose, look: Look) {
  Object.assign(out, base);
  look.right = 'open';
  look.left = 'fist';
  switch (action) {
    case 'idle':
      Object.assign(out, idle);
      look.right = 'fist';
      look.face = 'smile';
      break;
    case 'wave':
      Object.assign(out, wave);
      if (t < 0.3) {
        out.headX = 0.3; // looks up from his work
        out.ry = 1.05;
      }
      out.rx += Math.sin(t * 11) * 0.07;
      out.rrz += Math.sin(t * 11) * 0.35;
      out.sink = -0.015 + Math.abs(Math.sin(t * 5.5)) * -0.015;
      look.face = t < 0.2 || t > 2.6 ? 'smile' : 'shout';
      break;
    case 'wink':
      Object.assign(out, idle);
      look.right = 'fist';
      out.headZ = 0.12;
      out.browUp = 0.01;
      look.face = 'wink';
      break;
    case 'menu':
      Object.assign(out, menu);
      look.face = t > 0.35 && t < 1.4 ? 'wink' : 'smile';
      break;
    case 'slice': {
      if (t >= CUT * CUTS) {
        Object.assign(out, push);
        look.left = 'open';
        look.face = 'smile';
        break;
      }
      Object.assign(out, slice);
      const beat = t / CUT;
      out.rx += Math.floor(beat) * 0.046;
      out.ry += 0.08 * Math.abs(Math.cos(Math.PI * beat)) - 0.03;
      look.right = 'fist';
      look.face = 'focus';
      break;
    }
    case 'proud':
      Object.assign(out, proud);
      if (t < 1.8) out.headX = 0.1 * Math.sin(t * 7) * (1 - t / 1.8);
      look.left = 'open';
      look.face = t < 1.8 ? 'proud' : 'smile';
      break;
    case 'wall':
      Object.assign(out, wall);
      look.face = 'smile';
  }
}
