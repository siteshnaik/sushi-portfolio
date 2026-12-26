import { type BufferGeometry, ExtrudeGeometry, Matrix4, Quaternion, Shape, SphereGeometry, Vector3 } from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import type { Vec3 } from '@/shared/layout';
import { food, theme } from '@/shared/palette';
import { dice, drape, grain, patch, type Pebble, pebble, type Piece, placing, smooth, squarish, streak, turned } from './kit';

const riceShade = '#E4E2CF';
const riceGrains = [food.rice, '#FFFFFF', '#F1EEDC'];
const gloss = '#FFF1E4';
const noriSheen = '#356454';
const cobaltShade = '#1B4386';

/** Where food stands, above the plate's underside. */
export const SURFACE = 0.018;

export type Glaze = 'white' | 'cobalt';
const glazes = {
  white: { base: food.plate, rim: food.plateRim, shade: '#CBDDD8' },
  cobalt: { base: food.plateRim, rim: food.plate, shade: cobaltShade },
};

export interface Tray {
  rx: number;
  rz: number;
  n: number;
  glaze: Glaze;
}

/** A plate with a raised colored lip and painted shade where the food stands. */
export function tray({ rx, rz, n, glaze }: Tray, shades: { at: [number, number]; size: [number, number]; turn?: number }[]): Piece[] {
  const { base, rim, shade } = glazes[glaze];
  const shape = (points: [number, number][]) => squarish(turned(points, 72), rx, rz, n);
  return [
    { geo: smooth(shape([[0, 0], [0.7, 0], [0.74, 0.004], [0.95, 0.018], [1, 0.03], [0.985, 0.034], [0.96, 0.032], [0.89, 0.019], [0.86, SURFACE], [0, SURFACE]])), color: base },
    { geo: shape([[1.004, 0.029], [0.99, 0.0355], [0.955, 0.034], [0.93, 0.0275]]), color: rim, ink: false },
    { geo: shape([[0.83, SURFACE + 0.0006], [0.81, SURFACE + 0.0008], [0.8, SURFACE + 0.0006]]), color: rim, ink: false },
    ...shades.map(({ at: [x, z], size: [w, d], turn = 0 }) => ({
      geo: patch(w, d, [0, 0, 0]).rotateY(turn).translate(x, SURFACE + 0.0014, z),
      color: shade,
      ink: false,
    })),
  ];
}

/** An empty round plate for the stack. */
export const smallPlate = (rim: string): Piece[] => [
  { geo: smooth(turned([[0, 0], [0.07, 0], [0.074, 0.006], [0.118, 0.022], [0.124, 0.029], [0.118, 0.032], [0.1, 0.022], [0, 0.012]], 32)), color: food.plate },
  { geo: turned([[0.1175, 0.0205], [0.1252, 0.028], [0.1195, 0.0335], [0.107, 0.0268]], 32), color: rim, ink: false },
];

/** A pressed ball of rice, covered in grains. It stands on y = 0. */
export function riceBall(shape: Pebble): Piece[] {
  const random = dice(77);
  const count = 170;
  const pieces: Piece[] = [{ geo: pebble(shape).translate(0, shape.b, 0), color: riceShade }];
  for (let i = 0; i < count; i++) {
    const y = 1 - (2 * (i + 0.5)) / count;
    if (y < -0.75) continue;
    const r = Math.sqrt(1 - y * y);
    const angle = i * 2.39996;
    const d = new Vector3(r * Math.cos(angle), y, r * Math.sin(angle));
    const { a, b, c, n } = shape;
    d.multiplyScalar((Math.abs(d.x) ** n + Math.abs(d.y) ** n + Math.abs(d.z) ** n) ** (-1 / n));
    const normal = new Vector3(
      (Math.sign(d.x) * Math.abs(d.x) ** (n - 1)) / a,
      (Math.sign(d.y) * Math.abs(d.y) ** (n - 1)) / b,
      (Math.sign(d.z) * Math.abs(d.z) ** (n - 1)) / c,
    ).normalize();
    pieces.push({
      geo: grain(new Vector3(d.x * a, d.y * b + b, d.z * c), normal, random() * Math.PI),
      color: riceGrains[i % riceGrains.length],
      ink: false,
    });
  }
  return pieces;
}

/** A thick slice with pale fat lines, hanging over both ends of the rice. Its underside is at y = 0. */
export function salmonSlice(): Piece[] {
  const shape: Pebble = { a: 0.168, b: 0.024, c: 0.083, n: 2.9 };
  const hang = (x: number, z: number) => 0.055 * Math.abs(x / shape.a) ** 3 + 0.016 * (z / shape.c) ** 2;
  const lay = (geo: ReturnType<typeof pebble>) => drape(geo, hang).translate(0, shape.b, 0);
  const lines = [-0.74, -0.48, -0.22, 0.04, 0.3, 0.56];
  return [
    { geo: lay(pebble(shape, 40)), color: food.salmon },
    ...lines.map((x) => ({
      // each line bends back at the middle of the fillet
      geo: lay(streak(shape, (t) => [x + 0.17 * Math.sqrt(t * t + 0.03) - 0.04, 0.97 * Math.sin(t * 1.45)], 0.0135, 20)),
      color: food.salmonStripe,
      ink: false,
    })),
    // wet highlights between the lines
    ...[-0.29, -0.03].map((x) => ({
      geo: lay(streak(shape, (t) => [x + t * 0.035, 0.36 + t * 0.2], 0.0085)),
      color: gloss,
      ink: false,
    })),
  ];
}

/** A block of rolled omelette with browned layers. Its underside is at y = 0. */
export function omelette(): Piece[] {
  const shape: Pebble = { a: 0.15, b: 0.034, c: 0.074, n: 6 };
  const hang = (x: number) => 0.012 * (x / shape.a) ** 2;
  const lay = (geo: ReturnType<typeof pebble>) => drape(geo, hang).translate(0, shape.b, 0);
  // thin brown lines on the long sides and the ends, where the layers show
  const layer = (y: number, length: number) =>
    [-1, 1].flatMap((side) => [
      smooth(new RoundedBoxGeometry(0.052, 0.0042, 0.003, 1, 0.0012)).translate(0, y, side * shape.c * 0.996),
      smooth(new RoundedBoxGeometry(0.003, 0.0042, length, 1, 0.0012)).translate(side * shape.a * 0.996, y - 0.012, 0),
    ]);
  const sides = [-1, 1].flatMap((x) =>
    [-1, 1].flatMap((z) =>
      [-0.011, 0.007].map((y, row) =>
        smooth(new RoundedBoxGeometry(row ? 0.085 : 0.095, 0.0042, 0.003, 1, 0.0012))
          .rotateZ(-x * 0.045)
          .translate(x * 0.08, y - 0.003, z * shape.c * 0.996),
      ),
    ),
  );
  return [
    { geo: lay(pebble(shape, 40)), color: food.tamago },
    ...[...layer(-0.011, 0.105), ...layer(0.007, 0.09), ...sides].map((geo) => ({
      geo: geo.translate(0, shape.b, 0),
      color: food.tamagoEdge,
      ink: false,
    })),
    ...[-0.62, 0.55].map((x) => ({ geo: lay(streak(shape, (t) => [x + t * 0.14, 0.55], 0.009)), color: '#FFF0A8', ink: false })),
  ];
}

/** A nori belt around something `width` deep (z) and `height` tall, standing on y = 0. */
export function belt(width: number, height: number, breadth: number): Piece[] {
  const outlineOf = (grow: number) => {
    const [w, h, r] = [width / 2 + grow, height + grow, 0.022 + grow];
    const s = new Shape();
    s.moveTo(-w + r, -grow);
    s.lineTo(w - r, -grow).quadraticCurveTo(w, -grow, w, -grow + r);
    s.lineTo(w, h - r).quadraticCurveTo(w, h, w - r, h);
    s.lineTo(-w + r, h).quadraticCurveTo(-w, h, -w, h - r);
    s.lineTo(-w, -grow + r).quadraticCurveTo(-w, -grow, -w + r, -grow);
    return s;
  };
  const ring = (inner: number, outer: number, length: number) => {
    const shape = outlineOf(outer);
    shape.holes.push(outlineOf(inner));
    return new ExtrudeGeometry(shape, { depth: length, bevelEnabled: false, curveSegments: 5 })
      .translate(0, 0, -length / 2)
      .rotateY(Math.PI / 2);
  };
  return [
    { geo: ring(0, 0.005, breadth), color: food.nori },
    ...[-0.33, 0.33].map((x) => ({
      geo: ring(0.004, 0.0056, 0.003).translate(x * breadth, 0, 0),
      color: noriSheen,
      ink: false,
    })),
  ];
}

/** Two crisp sheets of nori, leaning back. They stand on y = 0. */
export function noriSheets(): Piece[] {
  const sheet = (at: Vec3, lean: number, turn: number, fan: number): Piece[] => {
    const matrix = placing(at, [lean, turn, fan]);
    const curl = (geo: BufferGeometry) => {
      const p = geo.getAttribute('position');
      for (let i = 0; i < p.count; i++) p.setZ(i, p.getZ(i) - 5 * p.getX(i) ** 2);
      geo.computeVertexNormals();
      return geo;
    };
    const flat: Pebble = { a: 0.052, b: 0.074, c: 0.004, n: 7 };
    const flecks = dice(at[0] > 0 ? 5 : 9);
    return [
      { geo: curl(pebble(flat, 24)).translate(0, flat.b, 0).applyMatrix4(matrix), color: food.nori },
      ...Array.from({ length: 9 }, () => ({
        geo: curl(
          smooth(new RoundedBoxGeometry(0.008 + flecks() * 0.014, 0.0035, 0.002, 1, 0.0008))
            .translate((flecks() - 0.5) * 0.066, 0.02 + flecks() * 0.11, flat.c),
        ).applyMatrix4(matrix),
        color: noriSheen,
        ink: false,
      })),
    ];
  };
  return [...sheet([-0.03, 0, -0.012], -0.32, 0.3, 0.14), ...sheet([0.03, 0.003, 0.008], -0.38, -0.1, -0.1)];
}

/** Small bowl of soy sauce, standing on y = 0. */
export function soyBowl(glaze: Glaze): Piece[] {
  const { base, rim } = glazes[glaze];
  return [
    { geo: smooth(turned([[0, 0], [0.034, 0], [0.036, 0.005], [0.054, 0.016], [0.062, 0.033], [0.058, 0.036], [0.054, 0.033], [0.046, 0.02], [0, 0.016]])), color: base },
    { geo: turned([[0.0628, 0.032], [0.06, 0.037], [0.057, 0.037], [0.054, 0.0325]]), color: rim, ink: false },
    { geo: patch(0.053, 0.053, [0, 0.028, 0]), color: food.soy, ink: false },
    { geo: patch(0.019, 0.007, [-0.018, 0.0288, -0.022], 2, 12).rotateY(0.35), color: '#A0633F', ink: false },
    { geo: patch(0.005, 0.004, [0.012, 0.0288, -0.034], 2, 8), color: '#A0633F', ink: false },
  ];
}

/** A swirl of wasabi, standing on y = 0. */
export function wasabi(): Piece[] {
  const height = 0.066;
  const rows = 30;
  const side = Array.from({ length: rows }, (_, i): [number, number] => {
    const y = i / (rows - 1);
    return [0.041 * Math.sqrt(1 - y) * (1 - 0.25 * y) * Math.min(1, 0.85 + y * 2), y * height];
  });
  const geo = turned([[0, 0], ...side], 28);
  const p = geo.getAttribute('position');
  for (let i = 0; i < p.count; i++) {
    const [x, y, z] = [p.getX(i), p.getY(i), p.getZ(i)];
    const turns = Math.atan2(z, x) + (y / height) * Math.PI * 5.4;
    const ridge = 1 + 0.17 * Math.abs(Math.sin(turns / 2)) - 0.08;
    p.setXYZ(i, x * ridge + Math.max(0, y - 0.045) * 0.6, y, z * ridge);
  }
  return [
    { geo: smooth(geo), color: food.wasabi },
    { geo: patch(0.007, 0.004, [0, 0, 0], 2, 10).rotateX(1.1).translate(-0.017, 0.0215, 0.0375), color: '#D4EE9A', ink: false },
  ];
}

/** A shiso leaf, to put under the wasabi. */
export const leaf = (): Piece[] => {
  const blade = patch(1, 1, [0, 0, 0], 2, 40);
  const p = blade.getAttribute('position');
  for (let i = 0; i < p.count; i++) {
    const [x, z] = [p.getX(i), p.getZ(i)];
    const angle = Math.atan2(z, x);
    const saw = 1 + 0.07 * Math.cos(angle * 20);
    // pointed at +x, round at the stem
    p.setXYZ(i, x * 0.072 * saw + 0.012, 0.004 + 0.01 * Math.abs(z) * Math.abs(z), z * 0.05 * saw * (1 - 0.45 * Math.max(0, x)));
  }
  blade.computeVertexNormals();
  return [
    { geo: blade, color: food.avocadoRim, ink: false },
    { geo: smooth(new RoundedBoxGeometry(0.13, 0.002, 0.003, 1, 0.0008)).translate(0.008, 0.0045, 0), color: food.avocado, ink: false },
  ];
};

/** A small pile of pickled ginger slices, standing on y = 0. */
export function ginger(): Piece[] {
  const slice = (at: Vec3, turn: number, size: number, color: string): Piece => ({
    geo: smooth(
      drape(pebble({ a: 0.044 * size, b: 0.0045, c: 0.032 * size, n: 2.3 }, 22), (x, z) => 0.007 * Math.sin(x * 150 + z * 40) + z * z * 9),
    ).applyMatrix4(placing(at, [0.12, turn, 0])),
    color,
  });
  return [
    slice([-0.016, 0.013, 0.004], 0.3, 1, food.ginger),
    slice([0.016, 0.02, -0.002], -0.7, 0.95, '#FBCBC4'),
    slice([-0.002, 0.031, 0.002], 1.1, 0.8, '#FFDDD6'),
  ];
}

export interface Slice {
  rice: Piece[];
  fish: Piece[];
  nori: Piece[];
}

/** Grains sprinkled over a flat ring facing up. */
function grainsOnFace(inner: number, outer: number, y: number, count: number, seed: number): Piece[] {
  const random = dice(seed);
  return Array.from({ length: count }, (_, i) => {
    const r = Math.sqrt(inner ** 2 + (outer ** 2 - inner ** 2) * ((i + 0.5) / count));
    const angle = i * 2.39996;
    return {
      geo: grain(new Vector3(Math.cos(angle) * r, y, Math.sin(angle) * r), new Vector3(0, 1, 0), random() * Math.PI),
      color: riceGrains[i % riceGrains.length],
      ink: false,
    };
  });
}

const ringOf = (inner: number, outer: number, height: number, soft: number, segments = 24) =>
  smooth(
    turned(
      [
        [inner, -height / 2], [outer - soft, -height / 2], [outer, -height / 2 + soft], [outer, height / 2 - soft],
        [outer - soft, height / 2], [inner, height / 2], [inner, -height / 2],
      ],
      segments,
    ),
  );

/** Height and radius of one piece of maki. */
export const MAKI = { r: 0.073, h: 0.088 };

/** One piece of tuna maki around its centre, cut face up. */
export function maki(seed: number): Slice {
  const { r, h } = MAKI;
  const top = h / 2;
  const core: Pebble = { a: 0.0235, b: h / 2 + 0.004, c: 0.025, n: 4.5 };
  const wedge: Pebble = { a: 0.0085, b: h / 2 + 0.003, c: 0.021, n: 3.5 };
  return {
    rice: [
      { geo: ringOf(0.034, r - 0.005, h - 0.006, 0.004), color: riceShade },
      ...grainsOnFace(0.037, r - 0.009, top - 0.003, 44, seed),
    ],
    fish: [
      { geo: pebble(core, 18).translate(-0.008, 0, 0), color: food.tuna },
      ...[-0.45, 0.3].map((z) => ({
        geo: streak(core, (t) => [t * 0.75, z + t * 0.18], 0.0048).translate(-0.008, 0, 0),
        color: food.tunaStripe,
        ink: false,
      })),
      { geo: pebble(wedge, 14).translate(0.0245, 0, 0), color: food.avocado },
    ],
    nori: [
      { geo: ringOf(r - 0.006, r, h, 0.002), color: food.nori },
      { geo: turned([[r + 0.0006, -0.016], [r + 0.0006, -0.0125]]), color: noriSheen, ink: false },
      { geo: turned([[r + 0.0006, 0.0125], [r + 0.0006, 0.016]]), color: noriSheen, ink: false },
    ],
  };
}

/** Radius and thickness of one slice of the dragon roll. */
export const DRAGON = { r: 0.064, h: 0.06 };

/** A shallow dome facing -z. `closed` adds its underside. */
const scale = (radius: number, thick: number, closed = false) =>
  smooth(
    turned([...(closed ? ([[0, -thick], [radius * 0.8, -thick * 0.6]] as [number, number][]) : []), [radius, 0], [radius * 0.7, thick * 0.7], [0, thick]], 10),
  ).rotateX(-Math.PI / 2);

/** One slice of dragon roll around its centre: cut face up, avocado scales towards -z. */
export function dragonSlice(seed: number, open: boolean): Slice {
  const { r, h } = DRAGON;
  const random = dice(seed);
  const inner = 0.037;
  const rice: Piece[] = [{ geo: ringOf(open ? inner : 0.001, r, h, 0.012), color: riceShade }];
  const sideGrains = open ? 34 : 24;
  for (let i = 0; i < sideGrains; i++) {
    // only the lower half: scales cover the rest
    const angle = Math.PI * (-0.12 + 1.24 * ((i * 0.618) % 1));
    const normal = new Vector3(Math.cos(angle), 0, Math.sin(angle));
    const at = normal.clone().multiplyScalar(r - 0.001).setY(((i + 0.5) / sideGrains - 0.5) * (h - 0.02));
    const roe = i % 6 === 0;
    rice.push({
      geo: roe ? new SphereGeometry(0.0058, 8, 6).translate(at.x * 1.03, at.y, at.z * 1.03) : grain(at, normal, random() * Math.PI),
      color: roe ? theme.roof[0] : riceGrains[i % 3],
      ink: false,
    });
  }
  const fish: Piece[] = [];
  const row = (y: number, angles: number[]) => {
    for (const angle of angles) {
      // a disc lying on the side of the roll, its back edge lifted over the next one
      const matrix = new Matrix4()
        .makeRotationY(-angle)
        .multiply(placing([0, y, -r - 0.004], [-0.16, 0, 0]));
      fish.push(
        { geo: scale(0.0315, 0.0042, true).applyMatrix4(matrix), color: food.avocadoRim },
        // set back towards the lower edge, so the dark rim shows as a crescent
        { geo: scale(0.0265, 0.0036).translate(0, -0.0035, -0.0018).applyMatrix4(matrix), color: food.avocado, ink: false },
        { geo: scale(0.0165, 0.003).translate(0, -0.009, -0.0032).applyMatrix4(matrix), color: '#C6E07E', ink: false },
      );
    }
  };
  row(-0.015, [-1.35, -0.68, 0, 0.68, 1.35]);
  row(0.015, [-1.02, -0.34, 0.34, 1.02]);
  if (!open) return { rice, fish, nori: [] };

  rice.push(...grainsOnFace(inner + 0.006, r - 0.012, h / 2 - 0.002, 30, seed));
  const prawn: Pebble = { a: 0.017, b: h / 2 + 0.004, c: 0.022, n: 3 };
  fish.push(
    { geo: pebble(prawn, 16).translate(-0.013, 0, 0), color: food.salmon },
    { geo: streak(prawn, (t) => [0.1 + t * 0.1, t * 0.7], 0.005).translate(-0.013, 0, 0), color: food.salmonStripe, ink: false },
    { geo: pebble({ a: 0.012, b: h / 2 + 0.003, c: 0.013, n: 3.5 }, 12).translate(0.017, 0, 0.012), color: food.tamago },
    { geo: pebble({ a: 0.0125, b: h / 2 + 0.003, c: 0.012, n: 3 }, 12).translate(0.016, 0, -0.014), color: food.avocado },
  );
  return { rice, fish, nori: [{ geo: ringOf(0.0325, inner, h + 0.003, 0.001), color: food.nori }] };
}

/** A nori band that fits around the scales of one slice. */
export const collar = (): Piece[] => [
  { geo: ringOf(DRAGON.r + 0.007, DRAGON.r + 0.013, 0.036, 0.002, 32), color: food.nori },
  ...[-1, 1].map((side) => ({
    geo: turned([-0.0013, 0.0013].map((y) => [DRAGON.r + 0.0136, side * 0.012 + y]), 32),
    color: noriSheen,
    ink: false,
  })),
];

/** Eyes and horns for the front of the dragon, facing +z on top of y = 0. */
export function dragonFace(): Piece[] {
  return [-1, 1].flatMap((side) => {
    const ball = (radius: number, at: Vec3, color: string, ink = false): Piece => ({
      geo: smooth(new SphereGeometry(radius, 14, 10)).translate(...at),
      color,
      ink,
    });
    const x = side * 0.027;
    return [
      ball(0.0215, [x, 0.012, 0], '#FFFFFF', true),
      ball(0.0125, [x * 0.9, 0.014, 0.0118], food.nori),
      ball(0.0042, [x * 0.9 + 0.005, 0.02, 0.0215], '#FFFFFF'),
      {
        geo: smooth(turned([[0, 0], [0.009, 0], [0.008, 0.012], [0.005, 0.03], [0, 0.042]], 10)).applyMatrix4(
          placing([side * 0.024, 0.02, -0.026], [-0.75, 0, -side * 0.35]),
        ),
        color: theme.roof[0],
      },
    ];
  });
}

/** A prawn's tail fan, pointing along +x. */
export const prawnTail = (): Piece[] => [
  { geo: smooth(turned([[0, -0.03], [0.02, -0.024], [0.023, 0], [0.012, 0.026], [0, 0.03]], 14)).rotateZ(-Math.PI / 2), color: food.salmon },
  ...[-1, 1].map((side) => ({
    geo: pebble({ a: 0.036, b: 0.008, c: 0.016, n: 2.2 }, 14).translate(0.03, 0, 0).applyMatrix4(placing([0.016, 0.004, 0], [0, side * -0.42, 0.3])),
    color: theme.roof[0],
  })),
];

/** Two chopsticks gripping something `grip` wide at the origin, handles up, right and back. */
export function chopsticks(grip: number, turn: number): Piece[] {
  const length = 0.42;
  const direction = new Vector3(0.72, 0.66, -0.26).normalize();
  return [-1, 1].flatMap((side) => {
    const tip = new Vector3(Math.cos(turn), 0, -Math.sin(turn)).multiplyScalar(side * (grip / 2 + 0.004));
    tip.addScaledVector(direction, -0.025);
    // the handles come closer together, as in a hand
    const end = direction.clone().multiplyScalar(length).add(new Vector3(side * 0.03, 0, 0));
    const axis = end.sub(tip).normalize();
    const matrix = new Matrix4().makeRotationFromQuaternion(placingAlong(axis)).setPosition(tip);
    const stick = (from: number, to: number, a: number, b: number) =>
      smooth(turned([[0, from], [a, from], [b, to], [0, to]], 8)).applyMatrix4(matrix);
    return [
      { geo: stick(0, length, 0.0055, 0.0105), color: theme.woodDark[0] },
      { geo: stick(length * 0.72, length * 0.76, 0.0108, 0.0108), color: food.tamago, ink: false },
    ];
  });
}

const placingAlong = (axis: Vector3) => new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), axis);
