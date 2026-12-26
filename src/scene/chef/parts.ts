import { chefColors as c, food, outline, theme } from '@/shared/palette';
import { ball, oval, part, patch, type Piece, pill, put, ribbon, slab, strand, type Surface, turned } from './geometry';

// Sizes in metres. Torso parts are measured from the hips, head parts from the
// middle of the head, limbs hang down from their own joint.
export const HIP_Y = 0.72;
export const NECK_Y = 0.49;
export const HEAD_UP = 0.175; // middle of the head above the neck
export const SHOULDER = { x: 0.235, y: 0.355 };
export const UPPER_ARM = 0.21;
export const FOREARM = 0.2;

// Head: an egg with full cheeks.
const HX = 0.215;
const HY = 0.205;
const HZ = 0.2;
const cheeks = (v: number) => 1 - 0.3 * v * (1 - Math.abs(v));
const face: Surface = (x, y) => {
  const v = Math.max(-1, Math.min(1, y / HY));
  const k = cheeks(v);
  return HZ * k * Math.sqrt(Math.max(0, 1 - v * v - (x / (HX * k)) ** 2));
};

function skull() {
  const geo = ball([0, 0, 0], [1, 1, 1], undefined, 32);
  const p = geo.getAttribute('position');
  const n = geo.getAttribute('normal');
  for (let i = 0; i < p.count; i++) {
    const [u, v, w] = [p.getX(i), p.getY(i), p.getZ(i)];
    const k = cheeks(v);
    p.setXYZ(i, u * HX * k, v * HY, w * HZ * k);
    const [a, b, d] = [u / HX, v / HY, w / HZ];
    const length = Math.hypot(a, b, d);
    n.setXYZ(i, a / length, b / length, d / length);
  }
  return geo;
}

// Torso: a pear, flattened front to back.
const DEPTH = 0.76;
const pear: [number, number][] = [
  [0, -0.16],
  [0.2, -0.155],
  [0.246, -0.1],
  [0.258, 0],
  [0.256, 0.1],
  [0.248, 0.2],
  [0.236, 0.28],
  [0.216, 0.35],
  [0.176, 0.41],
  [0.115, 0.45],
  [0, 0.47],
];
const chest: Surface = (x, y) => {
  const i = Math.max(1, pear.findIndex(([, h]) => h >= y));
  const [r0, y0] = pear[i - 1];
  const [r1, y1] = pear[i];
  const r = r0 + ((r1 - r0) * (y - y0)) / (y1 - y0);
  return DEPTH * Math.sqrt(Math.max(0, r * r - x * x));
};

export const torso = part([
  { geo: put(turned(pear, 28), [0, 0, 0], [0, 0, 0], [1, 1, DEPTH]), color: c.jacket },
  // apron: dark edge first, then the cloth on top
  { geo: patch(chest, -0.158, 0.158, () => -0.15, (x) => 0.25 - 84 * x ** 4, 0.008), color: outline, ink: 0 },
  { geo: patch(chest, -0.147, 0.147, () => -0.15, (x) => 0.239 - 84 * x ** 4, 0.013), color: c.apron, ink: 0 },
  ...[-1, 1].flatMap<Piece>((s) => [
    { geo: ribbon(chest, [[s * 0.12, 0.226], [s * 0.15, 0.3], [s * 0.15, 0.39]], 0.05, 0.007, true), color: outline, ink: 0 },
    { geo: ribbon(chest, [[s * 0.12, 0.222], [s * 0.15, 0.3], [s * 0.15, 0.39]], 0.032, 0.014, true), color: c.apron, ink: 0 },
  ]),
  { geo: patch(chest, -0.072, 0.072, (x) => 0.285 + Math.abs(x) * 1.75, () => 0.466, 0.005, 20, 12), color: c.skin, ink: 0 },
  // wrap collar, his left side over his right
  ...collar(-1, 0.011),
  ...collar(1, 0.017),
  // fish badge on the bib
  { geo: oval(chest, -0.008, 0.178, 0.036, 0.021, 0.018), color: c.collar, ink: 0 },
  { geo: patch(chest, 0.02, 0.05, (x) => 0.178 - (x - 0.015) * 0.6, (x) => 0.178 + (x - 0.015) * 0.6, 0.018, 4, 2), color: c.collar, ink: 0 },
  { geo: oval(chest, -0.026, 0.183, 0.005, 0.005, 0.022), color: outline, ink: 0 },
]);

function collar(side: 1 | -1, lift: number): Piece[] {
  const path: [number, number][] = [[side * 0.098, 0.445], [side * 0.075, 0.37], [side * -0.012, 0.262]];
  return [
    { geo: ribbon(chest, path, 0.074, lift, true), color: outline, ink: 0 },
    { geo: ribbon(chest, path, 0.054, lift + 0.004, true), color: c.collar, ink: 0 },
  ];
}

export const legs = part([
  ...[-0.11, 0.11].flatMap<Piece>((x) => [
    { geo: pill(0.1, 0.42, [x, 0.36, 0]), color: theme.woodDark[0], ink: 0 },
    { geo: ball([x, 0.06, 0.05], [0.1, 0.06, 0.15], undefined, 12), color: c.hair, ink: 0 },
  ]),
]);

const capTilt = [-0.1, 0, -0.07] as [number, number, number];
export const head = part([
  { geo: skull(), color: c.skin, soft: true },
  { geo: put(turned([[0, -0.09], [0.112, -0.08], [0.1, -0.03], [0.085, 0.02], [0, 0.03]], 18), [0, -0.19, 0]), color: c.skinShade, ink: 0 },
  // ears
  ...[-1, 1].flatMap<Piece>((s) => [
    { geo: ball([s * 0.218, -0.015, -0.01], [0.034, 0.045, 0.026], [0, 0, s * -0.15], 12), color: c.skin },
    { geo: ball([s * 0.226, -0.015, 0.008], [0.018, 0.026, 0.014], undefined, 8), color: c.skinShade, ink: 0 },
  ]),
  // hair, swept back under the cap
  { geo: ball([0, 0.03, -0.04], [0.223, 0.19, 0.195]), color: c.hair },
  ...[-1, 1].map<Piece>((s) => ({
    geo: strand([[s * 0.192, 0.1, 0.07], [s * 0.212, 0.045, 0.055], [s * 0.2, -0.03, 0.07]], 0.03, 0.8),
    color: c.hair,
    ink: 0.006,
  })),
  { geo: strand([[-0.05, 0.125, 0.15], [-0.02, 0.125, 0.205], [0.018, 0.1, 0.218], [0.036, 0.066, 0.2]], 0.024), color: c.hair, ink: 0.005 },
  { geo: strand([[0.0, 0.125, 0.16], [0.035, 0.12, 0.2], [0.075, 0.112, 0.196], [0.1, 0.122, 0.175]], 0.016), color: c.hair, ink: 0.005 },
  // cap
  { geo: put(turned([[0.198, -0.03], [0.212, -0.022], [0.212, 0.022], [0.2, 0.03]], 28), [0, 0.134, -0.008], capTilt), color: c.cap },
  { geo: ball([-0.008, 0.188, -0.014], [0.23, 0.074, 0.222], capTilt, 28), color: c.cap },
  // blush and nose
  { geo: oval(face, -0.137, -0.062, 0.03, 0.018, 0.002), color: c.blush, ink: 0 },
  { geo: oval(face, 0.137, -0.062, 0.03, 0.018, 0.002), color: c.blush, ink: 0 },
  { geo: ball([0, -0.043, 0.2], [0.021, 0.016, 0.018], undefined, 12), color: c.skinShade, ink: 0 },
]);

// Eyes and brows are built around their own middle so they can blink and tilt.
export const EYE = { x: 0.077, y: 0.003 };
export const BROW = { x: 0.082, y: 0.076 };
const around = (x: number, y: number): Surface => (dx, dy) => face(x + dx, y + dy) - face(x, y);
export const eyeDepth = face(EYE.x, EYE.y);
export const browDepth = face(BROW.x, BROW.y);

const eyes = (side: 1 | -1) => {
  const on = around(side * EYE.x, EYE.y);
  return {
    open: part([
      { geo: oval(on, 0, 0, 0.031, 0.049, 0.006), color: c.eyes, ink: 0 },
      { geo: oval(on, 0.009, 0.018, 0.011, 0.015, 0.009), color: c.collar, ink: 0 },
      { geo: oval(on, -0.01, -0.02, 0.006, 0.008, 0.009), color: c.collar, ink: 0 },
    ]).body,
    shut: part([
      { geo: ribbon(on, [[-0.04, -0.012], [-0.022, 0.012], [0, 0.02], [0.022, 0.012], [0.04, -0.012]], 0.016, 0.006), color: c.eyes, ink: 0 },
    ]).body,
  };
};
export const eye = { [-1]: eyes(-1), 1: eyes(1) };

const brows = (side: 1 | -1) =>
  part([
    {
      geo: ribbon(around(side * BROW.x, BROW.y), [[-0.043, side < 0 ? -0.01 : 0.003], [0, 0.007], [0.043, side < 0 ? 0.003 : -0.01]], 0.025, 0.008),
      color: c.hair,
      ink: 0,
    },
  ]).body;
export const brow = { [-1]: brows(-1), 1: brows(1) };

/** An open mouth: dark shape, upper teeth, tongue. */
function mouth(x0: number, x1: number, y0: number, y1: number, topSag: number, drop: number, round: number, teeth: number, tongue: number) {
  const u = (x: number) => (x - x0) / (x1 - x0);
  const arch = (x: number) => Math.max(0, 4 * u(x) * (1 - u(x)));
  const ends = (x: number) => y0 + (y1 - y0) * u(x);
  const top = (x: number) => ends(x) - topSag * arch(x);
  const bottom = (x: number) => ends(x) - drop * arch(x) ** round;
  const inset = 0.006;
  return part([
    { geo: patch(face, x0, x1, bottom, top, 0.004, 28, 8), color: food.soy, ink: 0 },
    {
      geo: patch(face, x0 + inset, x1 - inset, (x) => Math.max(top(x) - teeth, bottom(x) + inset), (x) => top(x) - 0.004, 0.006, 24, 4),
      color: c.collar,
      ink: 0,
    },
    ...(tongue
      ? [{
          geo: patch(face, x0 + 0.018, x1 - 0.018, (x) => bottom(x) + inset, (x) => ends(x) - drop + tongue * arch(x), 0.007, 20, 4),
          color: c.blush,
          ink: 0,
        }]
      : []),
  ]).body;
}

const line = (points: [number, number][], width = 0.011) => ({ geo: ribbon(face, points, width, 0.005), color: food.soy, ink: 0 });

export const mouths = {
  smile: mouth(-0.058, 0.07, -0.098, -0.076, 0.014, 0.058, 0.8, 0.018, 0),
  shout: mouth(-0.07, 0.07, -0.078, -0.078, 0.002, 0.098, 0.5, 0.017, 0.042),
  focus: part([
    line([[-0.036, -0.108], [-0.012, -0.102], [0.014, -0.104], [0.042, -0.094]]),
    { geo: oval(face, 0.026, -0.112, 0.013, 0.015, 0.004), color: c.blush, ink: 0 },
  ]).body,
  wink: mouth(-0.045, 0.082, -0.094, -0.07, 0.01, 0.075, 0.65, 0.017, 0.03),
  proud: part([line([[-0.072, -0.076], [-0.045, -0.1], [0, -0.112], [0.045, -0.1], [0.072, -0.076]], 0.013)]).body,
};
export type Expression = keyof typeof mouths;

export const upperArm = part([
  { geo: pill(0.074, 0.13, [0, -0.075, 0]), color: c.jacket },
  { geo: put(turned([[0.06, -0.03], [0.079, -0.024], [0.082, 0], [0.079, 0.024], [0.06, 0.03]], 16), [0, -0.165, 0]), color: c.collar },
]);

export const forearm = part([
  { geo: put(turned([[0, -0.215], [0.034, -0.205], [0.038, -0.17], [0.052, -0.06], [0.052, 0], [0.03, 0.04], [0, 0.05]], 16), [0, 0, 0]), color: c.skin },
]);

// Right hand, palm towards +z and fingers up. The left hand is its mirror image.
const FINGER = 0.0205;
export const hands = {
  open: part([
    { geo: ball([0, 0.05, 0], [0.054, 0.056, 0.032], undefined, 16), color: c.skin },
    { geo: pill(FINGER, 0.05, [-0.043, 0.118, 0], [0, 0, 0.26]), color: c.skin },
    { geo: pill(FINGER, 0.062, [-0.001, 0.13, 0]), color: c.skin },
    { geo: pill(FINGER, 0.05, [0.041, 0.118, 0], [0, 0, -0.26]), color: c.skin },
    { geo: pill(FINGER, 0.045, [0.068, 0.055, 0.008], [0, 0, -0.95]), color: c.skin },
  ]),
  fist: part([
    { geo: ball([0, 0.05, 0], [0.055, 0.052, 0.045], undefined, 16), color: c.skin },
    ...[-0.036, 0, 0.036].map<Piece>((x) => ({ geo: pill(0.02, 0.03, [x, 0.076, 0.022], [0.6, 0, 0]), color: c.skin })),
    { geo: pill(0.019, 0.04, [0.018, 0.034, 0.045], [0, 0, 1.2]), color: c.skin },
  ]),
};
export type Hand = keyof typeof hands;

// Props
const wood = theme.woodDark[0];
export const menuBoard = part([
  { geo: slab([0.34, 0.42, 0.03], 0.012, [0, 0, 0]), color: theme.woodLight[0] },
  { geo: slab([0.28, 0.36, 0.012], 0.005, [0, 0, 0.013]), color: c.collar, ink: 0 },
  { geo: slab([0.38, 0.045, 0.045], 0.015, [0, 0.215, 0]), color: wood },
  // a nigiri, then plain lines
  { geo: ball([0, 0.105, 0.02], [0.062, 0.024, 0.008], undefined, 14), color: theme.interior[1], ink: 0 },
  { geo: ball([0, 0.128, 0.022], [0.07, 0.026, 0.01], undefined, 14), color: food.salmon, ink: 0 },
  ...[-0.03, 0.005, 0.04].map<Piece>((x) => ({ geo: slab([0.007, 0.04, 0.004], 0.0015, [x, 0.128, 0.032], [0, 0, -0.35]), color: food.salmonStripe, ink: 0 })),
  ...[0, 1, 2, 3].flatMap<Piece>((i) => {
    const y = 0.035 - i * 0.052;
    return [
      { geo: slab([0.022, 0.022, 0.006], 0.002, [-0.105, y, 0.021]), color: [food.salmon, food.avocado, food.tuna, food.tamago][i], ink: 0 },
      { geo: slab([0.15 - (i % 2) * 0.03, 0.013, 0.006], 0.002, [-0.005 - (i % 2) * 0.015, y, 0.021]), color: wood, ink: 0 },
    ];
  }),
]);

/** Blade along +z, edge down, handle at the origin. */
export const knife = part([
  { geo: pill(0.016, 0.09, [0, 0, 0], [Math.PI / 2, 0, 0]), color: wood },
  { geo: slab([0.012, 0.06, 0.22], 0.005, [0, -0.012, 0.17]), color: theme.trim[1] },
  { geo: slab([0.013, 0.014, 0.2], 0.005, [0, -0.036, 0.165]), color: c.collar, ink: 0 },
]);

export const cuttingBoard = part([{ geo: slab([0.4, 0.03, 0.2], 0.01, [0, 0.015, 0]), color: theme.woodLight[0] }]);
export const fishSlab = part([{ geo: slab([0.046, 0.066, 0.1], 0.012, [0, 0.033, 0]), color: '#ffffff' }]);
