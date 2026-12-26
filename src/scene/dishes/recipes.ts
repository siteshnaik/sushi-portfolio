import { Box3, BoxGeometry, type BufferGeometry, Matrix4, Vector3 } from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { Vec3 } from '@/shared/layout';
import { food } from '@/shared/palette';
import type { IngredientId, ProjectId } from '@/shared/projects';
import { type Model, model, move, patch, type Piece, placing } from './kit';
import {
  belt, chopsticks, collar, DRAGON, dragonFace, dragonSlice, ginger, leaf, MAKI, maki, noriSheets, omelette, prawnTail,
  riceBall, salmonSlice, type Slice, smallPlate, soyBowl, SURFACE, tray, wasabi,
} from './parts';

export interface Part {
  whole: Model;
  /** What the chopsticks pick up, and what stays behind when there are several pieces. */
  picked: Model;
  rest: Model | null;
  sticks: Model;
  hit: BufferGeometry;
  /** Centre of what gets picked up. The models are built around it. */
  pivot: Vector3;
  /** How far it comes forward on the way up, to clear the parts around it. */
  forward: number;
  /** Turn towards the visitor while it is up, in radians. */
  tilt: number;
}
export interface Dish {
  plate: Model;
  shadow: BufferGeometry;
  parts: Record<IngredientId, Part>;
  /** How far the topping settles once the rice under it is gone. */
  settle: number;
}

/** A click area, placed `within` the frame of one piece. */
interface Block {
  size: Vec3;
  at?: Vec3;
  within?: Matrix4;
}
interface Cut {
  picked: Piece[];
  rest?: Piece[];
  /** By default a roomy box around the part. */
  hit?: Block[];
  forward?: number;
  tilt?: number;
  /** Width between the chopsticks, and the direction they squeeze along, turned away from +x. */
  grip: number;
  turn?: number;
}

const boundsOf = (pieces: Piece[]) => {
  const bounds = new Box3();
  for (const { geo } of pieces) {
    geo.computeBoundingBox();
    bounds.union(geo.boundingBox!);
  }
  return bounds;
};

function cut({ picked, rest = [], hit, forward = 0, tilt = 0.3, grip, turn = 0 }: Cut): Part {
  const bounds = boundsOf(picked);
  const pivot = bounds.getCenter(new Vector3());
  const blocks = hit ?? [
    { size: bounds.getSize(new Vector3()).addScalar(0.03).toArray(), at: pivot.toArray() },
  ];
  const areas = blocks.map(({ size, at = [0, 0, 0], within }) => {
    const area = new BoxGeometry(...size).translate(...at);
    return within ? area.applyMatrix4(within) : area;
  });
  return {
    whole: model([...picked, ...rest], pivot),
    picked: model(picked, pivot),
    rest: rest.length ? model(rest, pivot) : null,
    sticks: model(chopsticks(grip, turn)),
    hit: mergeGeometries(areas).translate(-pivot.x, -pivot.y, -pivot.z),
    pivot,
    forward,
    tilt,
  };
}

const at = (x: number, z: number, y = SURFACE) => placing([x, y, z]);
const sideDish = (x: number, z: number) => cut({ picked: move(wasabi(), at(x, z, SURFACE + 0.008)), grip: 0.066 });
const bowl = (x: number, z: number, glaze: 'white' | 'cobalt') => cut({ picked: move(soyBowl(glaze), at(x, z)), tilt: 0, grip: 0.122 });

/** Combines slices that were built around the origin. The first one is the piece that gets picked up. */
function assemble(slices: { slice: Slice; matrix: Matrix4 }[]) {
  const collect = (id: keyof Slice) => {
    const [first, ...others] = slices.map(({ slice, matrix }) => move(slice[id], matrix));
    return { picked: first, rest: others.flat() };
  };
  return { rice: collect('rice'), fish: collect('fish'), nori: collect('nori') };
}

/** Faces the visitor, leaning back like a wheel. */
const leaning = (x: number, z: number, r: number, h: number, turn: number) =>
  placing([x, SURFACE + r * Math.sin(Math.PI / 3) + (h / 2) * Math.cos(Math.PI / 3), z], [0, turn, 0]).multiply(
    placing([0, 0, 0], [Math.PI / 3, 0, 0]),
  );

/** Comes forward past the topping's area, because little of the rice shows. */
const underTopping = (within: Matrix4): Block[] => [{ size: [0.31, 0.1, 0.21], at: [0, 0.044, 0], within }];

function salmonNigiri(): Dish {
  const turn = 0.32;
  const nigiri = placing([-0.075, SURFACE, -0.045], [0, turn, 0]);
  return {
    plate: model([
      ...tray({ rx: 0.33, rz: 0.2, n: 5, glaze: 'white' }, [
        { at: [-0.07, -0.02], size: [0.165, 0.095], turn },
        { at: [0.2, 0.09], size: [0.055, 0.05] },
        { at: [0.18, -0.09], size: [0.09, 0.04] },
        { at: [-0.075, 0.13], size: [0.055, 0.03] },
      ]),
      ...move(leaf(), placing([0.08, SURFACE, 0.115], [0, 0.25, 0])),
      ...move(ginger(), at(-0.075, 0.113)),
    ]),
    shadow: patch(0.345, 0.215, [0.012, 0, 0.012], 5, 56),
    settle: 0.076,
    parts: {
      rice: cut({ picked: move(riceBall({ a: 0.137, b: 0.047, c: 0.068, n: 2.9 }), nigiri), hit: underTopping(nigiri), forward: 0.12, grip: 0.15, turn: turn + 1.35 }),
      fish: cut({ picked: move(move(salmonSlice(), at(0, 0, 0.085)), nigiri), grip: 0.17, turn: turn + 1.35 }),
      nori: cut({ picked: move(noriSheets(), at(0.17, -0.1)), grip: 0.035, turn: 1.2 }),
      soy: bowl(0.205, 0.085, 'cobalt'),
      wasabi: sideDish(0.075, 0.115),
    },
  };
}

function tamagoNigiri(): Dish {
  const turn = -0.3;
  const nigiri = placing([0.045, SURFACE, -0.035], [0, turn, 0]);
  return {
    plate: model([
      ...tray({ rx: 0.32, rz: 0.2, n: 3.2, glaze: 'cobalt' }, [
        { at: [0.05, -0.02], size: [0.16, 0.095], turn },
        { at: [-0.18, 0.075], size: [0.055, 0.05] },
      ]),
      ...move(leaf(), placing([-0.04, SURFACE, 0.12], [0, Math.PI - 0.2, 0])),
      ...move(ginger(), at(-0.17, -0.085)),
    ]),
    shadow: patch(0.335, 0.215, [0.012, 0, 0.012], 3.2, 56),
    settle: 0.076,
    parts: {
      rice: cut({ picked: move(riceBall({ a: 0.137, b: 0.047, c: 0.065, n: 2.9 }), nigiri), hit: underTopping(nigiri), forward: 0.12, grip: 0.15, turn: turn + 1.8 }),
      fish: cut({ picked: move(move(omelette(), at(0, 0, 0.088)), nigiri), grip: 0.155, turn: turn + 1.8 }),
      nori: cut({ picked: move(belt(0.154, 0.157, 0.062), nigiri), grip: 0.165, turn: turn + 1.8 }),
      soy: bowl(-0.18, 0.07, 'white'),
      wasabi: sideDish(-0.035, 0.12),
    },
  };
}

function tunaMaki(): Dish {
  const { r, h } = MAKI;
  const low = SURFACE + h / 2;
  const frames = [
    leaning(-0.09, 0.075, r, h, -0.12),
    at(-0.165, -0.075, low),
    at(-0.01, -0.08, low),
    at(0.145, -0.07, low),
    placing([-0.085, low + h, -0.075], [0, 0.6, 0]),
  ];
  const { rice, fish, nori } = assemble(frames.map((matrix, i) => ({ slice: maki(i + 3), matrix })));
  const everywhere = (size: Vec3, y: number) => frames.map((within): Block => ({ size, at: [0, y, 0], within }));
  return {
    plate: model([
      ...tray({ rx: 0.32, rz: 0.205, n: 2.5, glaze: 'white' }, [
        { at: [-0.08, -0.06], size: [0.17, 0.095] },
        { at: [-0.08, 0.07], size: [0.085, 0.065] },
        { at: [0.15, -0.06], size: [0.085, 0.085] },
        { at: [0.19, 0.085], size: [0.055, 0.045] },
      ]),
      ...move(leaf(), placing([0.06, SURFACE, 0.115], [0, 0.2, 0])),
    ]),
    shadow: patch(0.335, 0.22, [0.012, 0, 0.012], 2.5, 56),
    settle: 0,
    parts: {
      rice: cut({ ...rice, tilt: 0, hit: everywhere([2 * r, 0.014, 2 * r], h / 2 + 0.003), forward: 0.12, grip: 0.14 }),
      fish: cut({ ...fish, tilt: 0, hit: everywhere([0.07, 0.024, 0.066], h / 2 + 0.008), forward: 0.12, grip: 0.06 }),
      nori: cut({ ...nori, tilt: 0, hit: everywhere([2 * r + 0.012, h - 0.006, 2 * r + 0.012], 0), forward: 0.12, grip: 0.15 }),
      soy: bowl(0.19, 0.085, 'cobalt'),
      wasabi: sideDish(0.055, 0.115),
    },
  };
}

function dragonRoll(): Dish {
  const { r, h } = DRAGON;
  // The body winds from the head at the front left to the tail at the back right.
  const headings = [58, 40, 20, 3, -8, -12, -4].map((degrees) => (degrees * Math.PI) / 180);
  const step = h + 0.002;
  const centre = new Vector3(-0.22, SURFACE + r, 0.015);
  const segments = headings.map((heading, i) => {
    const along = new Vector3(Math.cos(heading), 0, -Math.sin(heading));
    if (i) centre.addScaledVector(along, step / 2);
    const position = centre.clone();
    centre.addScaledVector(along, step / 2);
    return { along, position };
  });
  const frame = (axis: Vector3, position: Vector3) => {
    const down = new Vector3(0, -1, 0);
    return new Matrix4().makeBasis(axis.clone().cross(down), axis, down).setPosition(position);
  };
  const [head] = segments;
  const tail = segments[segments.length - 1];
  const backwards = head.along.clone().negate();
  const frames = [
    leaning(-0.03, 0.085, r, h, -0.1),
    frame(backwards, head.position), // cut face to the front
    ...segments.slice(1).map(({ along, position }) => frame(along, position)),
  ];
  const { rice, fish, nori } = assemble(frames.map((matrix, i) => ({ slice: dragonSlice(i + 11, i < 2), matrix })));

  const up = new Vector3(0, 1, 0);
  const face = new Matrix4()
    .makeBasis(up.clone().cross(backwards), up, backwards)
    .setPosition(head.position.clone().addScaledVector(up, r + 0.006));
  const tip = new Matrix4()
    .makeBasis(tail.along, up, tail.along.clone().cross(up))
    .setPosition(tail.position.clone().addScaledVector(tail.along, h / 2 + 0.012));
  const waist = frames[6];
  const everywhere = (size: Vec3, position: Vec3) => frames.map((within): Block => ({ size, at: position, within }));

  return {
    plate: model([
      ...tray({ rx: 0.34, rz: 0.205, n: 3.6, glaze: 'cobalt' }, [
        { at: [-0.18, -0.02], size: [0.11, 0.075], turn: 0.75 },
        { at: [0.06, -0.085], size: [0.2, 0.075], turn: -0.08 },
        { at: [-0.025, 0.08], size: [0.075, 0.06] },
        { at: [0.215, 0.085], size: [0.055, 0.045] },
      ]),
      ...move(leaf(), placing([0.095, SURFACE, 0.115], [0, 0.2, 0])),
    ]),
    shadow: patch(0.355, 0.22, [0.012, 0, 0.012], 3.6, 56),
    settle: 0,
    parts: {
      rice: cut({ ...rice, tilt: 0, hit: everywhere([2 * r, h, r], [0, 0, r / 2]), forward: 0.12, grip: 0.13 }),
      fish: cut({
        picked: fish.picked,
        rest: [...fish.rest, ...move(dragonFace(), face), ...move(prawnTail(), tip)],
        hit: [
          ...everywhere([2 * r + 0.02, h, r], [0, 0, -r / 2 - 0.004]),
          ...frames.slice(0, 2).map((within): Block => ({ size: [0.07, 0.02, 0.07], at: [0, h / 2 + 0.01, 0], within })),
          { size: [0.12, 0.07, 0.08], within: face },
          { size: [0.09, 0.08, 0.08], within: tip },
        ],
        forward: 0.12,
        tilt: 0,
        grip: 0.14,
      }),
      nori: cut({
        picked: move(collar(), waist),
        rest: [...nori.picked, ...nori.rest],
        hit: [{ size: [2 * r + 0.06, 0.066, 2 * r + 0.05], within: waist }],
        grip: 0.16,
        turn: 1.4,
      }),
      soy: bowl(0.215, 0.085, 'white'),
      wasabi: sideDish(0.09, 0.115),
    },
  };
}

const recipes: Record<ProjectId, () => Dish> = {
  tasks: salmonNigiri,
  game: dragonRoll,
  weather: tunaMaki,
  beats: tamagoNigiri,
};
const cooked = new Map<ProjectId, Dish>();

/** Models are built on the first order and kept, so ordering again is instant. */
export function dishFor(project: ProjectId) {
  let dish = cooked.get(project);
  if (!dish) cooked.set(project, (dish = recipes[project]()));
  return dish;
}

const rims: Record<ProjectId, string> = {
  tasks: food.salmon,
  game: food.avocadoRim,
  weather: food.tuna,
  beats: food.tamago,
};

/** Empty plates, one per project already tasted, each with the color of its dish. */
export const stackOf = (projects: ProjectId[]) =>
  model(
    projects.flatMap((id, i) =>
      move(smallPlate(rims[id]), placing([Math.sin(i * 2.3) * 0.007, i * 0.029, Math.cos(i * 1.7) * 0.006], [0, i * 1.3, 0])),
    ),
  );
