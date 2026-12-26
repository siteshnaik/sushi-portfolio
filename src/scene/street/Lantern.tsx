import { Outlines } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import { type RefObject, useRef } from 'react';
import { CylinderGeometry, type Group, LatheGeometry, MathUtils, TorusGeometry, Vector2 } from 'three';
import { prefersReducedMotion } from '@/shared/motion';
import { outline } from '@/shared/palette';
import { glow, themed } from '@/shared/toon';
import { merge, place } from './kit';
import { eaveFront, eaveY } from './shell';

const drop = 1.12; // rod to lantern centre
const tall = 0.52;
const radiusAt = (y: number) => 0.2 + 0.26 * Math.sqrt(1 - (y / (tall * 1.04)) ** 2);

const body = new LatheGeometry(
  Array.from({ length: 13 }, (_, i) => {
    const y = (i / 6 - 1) * tall;
    return new Vector2(radiusAt(y), y - drop);
  }),
  20,
);
const ribs = merge(
  [-0.36, -0.18, 0, 0.18, 0.36].map((y) =>
    place(new TorusGeometry(radiusAt(y), 0.014, 5, 24), [0, y - drop, 0], [Math.PI / 2, 0, 0]),
  ),
);
const caps = merge([
  place(new CylinderGeometry(0.27, 0.27, 0.12, 16), [0, tall - drop, 0]),
  place(new CylinderGeometry(0.27, 0.24, 0.12, 16), [0, -tall - drop, 0]),
  place(new CylinderGeometry(0.018, 0.018, drop - tall, 8), [0, -(drop - tall) / 2, 0]),
  place(new CylinderGeometry(0.05, 0.08, 0.26, 8), [0, -tall - drop - 0.18, 0]),
]);

export function Lantern({ hovered }: { hovered: RefObject<boolean> }) {
  const group = useRef<Group>(null);
  const swing = useRef(0.05);

  useFrame(({ clock }, dt) => {
    if (!group.current) return;
    swing.current = MathUtils.damp(swing.current, hovered.current ? 0.11 : 0.05, 3, dt);
    const still = prefersReducedMotion();
    group.current.rotation.z = still ? 0.04 : Math.sin(clock.elapsedTime * 1.7) * swing.current;
  });

  return (
    <group ref={group} position={[-1.62, eaveY - 0.12, eaveFront - 0.1]}>
      <mesh geometry={body} material={glow('lantern')}>
        <Outlines screenspace thickness={0.02} color={outline} />
      </mesh>
      <mesh geometry={ribs} material={themed('roof')} />
      <mesh geometry={caps} material={themed('woodDark')} />
    </group>
  );
}