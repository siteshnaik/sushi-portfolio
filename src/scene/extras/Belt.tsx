import { Outlines } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import { useEffect, useRef, useState } from 'react';
import {
  type BufferAttribute,
  type CanvasTexture,
  type InstancedMesh,
  MathUtils,
  type Mesh,
  type MeshBasicMaterial,
  Object3D,
  PlaneGeometry,
} from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { identity } from '@/shared/identity';
import { anchors } from '@/shared/layout';
import { prefersReducedMotion } from '@/shared/motion';
import { food, outline, theme } from '@/shared/palette';
import { useSite } from '@/shared/store';
import { nightMix, themed } from '@/shared/toon';
import { ball, box, cylinder, merge, painted, shade, shadow } from './kit';
import { CELL, COLUMNS, drawSigns } from './signs';

// Built facing +z with the belt surface at y 0, then turned to face the room.
const { skills } = identity;
const HALF = 2.35; // half the belt's length
const DEPTH = 0.42;
const FLOOR = -anchors.belt[1];
const SPACING = 0.93; // for signs at full size
const SPEED = 0.09; // metres per second
const STRIP = 0.235; // from one belt link to the next
const FADE = 0.45; // plates shrink away over this distance at each end

const cabinet = merge([
  box(theme.woodLight[0], [HALF * 2, -FLOOR - 0.14, DEPTH - 0.06], [0, FLOOR / 2 - 0.03, 0]),
  box(theme.woodDark[0], [HALF * 2 + 0.04, 0.08, DEPTH], [0, FLOOR + 0.04, 0]),
  // a bright rail either side of the belt
  ...[-1, 1].map((s) => box(theme.roof[0], [HALF * 2 + 0.1, 0.09, 0.05], [0, -0.03, s * (DEPTH / 2)])),
  ...[-1, 1].map((s) => box(theme.roof[0], [0.05, 0.09, DEPTH + 0.05], [s * (HALF + 0.025), -0.03, 0])),
  ...Array.from({ length: 9 }, (_, i) => box(theme.woodDark[0], [0.03, -FLOOR - 0.22, 0.02], [(i - 4) * 0.52, FLOOR / 2 - 0.03, DEPTH / 2 - 0.03])),
]);
const surface = merge([box(food.nori, [HALF * 2, 0.02, DEPTH - 0.04], [0, -0.012, 0])]);
const links = merge(
  Array.from({ length: Math.floor((HALF * 2) / STRIP) }, (_, i) =>
    box(theme.building[1], [0.02, 0.006, DEPTH - 0.08], [-HALF + (i + 0.5) * STRIP, 0.0005, 0], [0, 0.35, 0]),
  ),
);

const nigiri = (x: number, top: string, stripe: string) => [
  ball(food.rice, [0.058, 0.032, 0.034], [x, 0.058, 0.09]),
  box(top, [0.13, 0.026, 0.066], [x, 0.092, 0.09], [0.06, 0, 0]),
  ...[-1, 0, 1].map((i) => box(stripe, [0.009, 0.004, 0.06], [x + i * 0.034, 0.106, 0.09], [0.06, 0.4, 0])),
];
const sign = { width: 0.8, height: 0.8 * (CELL.height / CELL.width), y: 0.27, z: -0.02, lean: -0.13 };

/** A plate of sushi with a standing sign for the skill's name. */
const plate = merge([
  cylinder(food.plateRim, 0.17, 0.12, 0.026, [0, 0.013, 0.02], undefined, [1.7, 1, 1]),
  cylinder(food.plate, 0.155, 0.155, 0.008, [0, 0.026, 0.02], undefined, [1.7, 1, 1]),
  ...nigiri(-0.12, food.salmon, food.salmonStripe),
  ...nigiri(0.12, food.tamago, food.tamagoEdge),
  box(theme.woodDark[0], [sign.width + 0.05, sign.height + 0.05, 0.03], [0, sign.y, sign.z - 0.018], [sign.lean, 0, 0]),
  box(theme.woodDark[0], [0.05, 0.12, 0.03], [0, 0.07, -0.03]),
]);

function signFaces() {
  const rows = Math.ceil(skills.length / COLUMNS);
  const faces = skills.map((_, i) => {
    const face = new PlaneGeometry(sign.width, sign.height).rotateX(sign.lean).translate(0, sign.y, sign.z);
    const uv = face.attributes.uv;
    for (let v = 0; v < uv.count; v++) {
      uv.setXY(v, ((i % COLUMNS) + uv.getX(v)) / COLUMNS, 1 - (Math.floor(i / COLUMNS) + 1 - uv.getY(v)) / rows);
    }
    return face;
  });
  return mergeGeometries(faces);
}
/** All sign faces in one draw call. Their corners follow the plates; see `useFrame`. */
const faces = signFaces();
const homes = faces.attributes.position.clone();

const cabinetShadow = shadow(HALF + 0.1, DEPTH * 0.75);
const dummy = new Object3D();

/** `scale` sets the size of the plates and the gaps between them. */
export function Belt({ scale }: { scale: number }) {
  const plates = useRef<InstancedMesh>(null);
  const moving = useRef<Mesh>(null);
  const ink = useRef<MeshBasicMaterial>(null);
  const travelled = useRef(0);
  const laidOut = useRef(0); // the scale the plates were last placed for
  const [texture, setTexture] = useState<CanvasTexture | null>(null);

  useEffect(() => {
    let mounted = true;
    let drawn: CanvasTexture | undefined;
    void drawSigns(skills).then((result) => {
      drawn = result;
      if (mounted) setTexture(result);
      else result.dispose();
    });
    return () => {
      mounted = false;
      drawn?.dispose();
    };
  }, []);

  useFrame((_, dt) => {
    const running = useSite.getState().stage === 'wall' && !prefersReducedMotion();
    if (!running && laidOut.current === scale) return;
    laidOut.current = scale;
    if (running) travelled.current += Math.min(dt, 0.1) * SPEED;
    const spacing = SPACING * scale;
    const train = spacing * skills.length;
    const corners = faces.attributes.position as BufferAttribute;
    for (let i = 0; i < skills.length; i++) {
      // One plate starts in the middle, so whole signs are in view.
      const x = MathUtils.euclideanModulo((i - 1) * spacing - travelled.current + train / 2, train) - train / 2;
      const size = MathUtils.clamp((HALF - Math.abs(x)) / FADE, 0, 1) * scale;
      dummy.position.x = x;
      dummy.scale.setScalar(size);
      dummy.updateMatrix();
      plates.current!.setMatrixAt(i, dummy.matrix);
      for (let v = i * 4; v < i * 4 + 4; v++) {
        corners.setXYZ(v, x + homes.getX(v) * size, homes.getY(v) * size, homes.getZ(v) * size);
      }
    }
    plates.current!.instanceMatrix.needsUpdate = true;
    corners.needsUpdate = true;
    moving.current!.position.x = -(travelled.current % STRIP);
  });
  useFrame(() => void ink.current?.color.setScalar(1 - 0.18 * nightMix.value)); // unlit, so it must dim by itself

  return (
    <>
      <mesh geometry={cabinetShadow} material={shade} position={[0, FLOOR + 0.004, 0.06]} />
      <mesh geometry={cabinet} material={painted}>
        <Outlines screenspace thickness={0.01} color={outline} />
      </mesh>
      <mesh geometry={surface} material={themed('ground')} />
      <mesh ref={moving} geometry={links} material={painted} />
      <instancedMesh ref={plates} args={[plate, painted, skills.length]} frustumCulled={false}>
        <Outlines screenspace thickness={0.006} color={outline} />
      </instancedMesh>
      {texture && (
        <mesh geometry={faces} frustumCulled={false}>
          <meshBasicMaterial ref={ink} map={texture} />
        </mesh>
      )}
    </>
  );
}
