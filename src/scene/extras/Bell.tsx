import { Outlines } from '@react-three/drei';
import gsap from 'gsap';
import { useEffect, useRef, useState } from 'react';
import type { Group, Mesh } from 'three';
import { prefersReducedMotion } from '@/shared/motion';
import { chefColors, food, hoverOutline, outline, theme } from '@/shared/palette';
import { useSite } from '@/shared/store';
import { glow } from '@/shared/toon';
import { HitBox } from './HitBox';
import { ball, capsule, cylinder, merge, painted, shade, shadow, turned, waiting } from './kit';
import { useExtras } from './state';

const brass = chefColors.apron;

const body = merge([
  cylinder(theme.woodDark[0], 0.125, 0.135, 0.035, [0, 0.0175, 0]),
  cylinder(food.plateRim, 0.114, 0.114, 0.016, [0, 0.042, 0]),
  turned(brass, [[0.112, 0.05], [0.114, 0.062], [0.105, 0.095], [0.085, 0.128], [0.05, 0.15], [0, 0.158]]),
  ball(theme.glow[0], [0.013, 0.026, 0.006], [-0.05, 0.118, 0.073], [-0.7, -0.4, -0.5]),
]);
const button = merge([
  cylinder(theme.woodDark[0], 0.014, 0.014, 0.05, [0, 0, 0]),
  ball(theme.roof[0], [0.034, 0.021, 0.034], [0, 0.03, 0]),
]);
/** Short strokes fanned out above the bell, like a "ding" in a comic. */
const ding = merge(
  [-1.15, -0.7, 0.7, 1.15].map((a) => capsule('#FFFFFF', 0.007, 0.045, [Math.sin(a) * 0.19, 0.06 + Math.cos(a) * 0.19, 0], [0, 0, -a])),
);
const ground = shadow(0.17, 0.15);

export function Bell({ active }: { active: boolean }) {
  const [hovered, setHovered] = useState(false);
  const bodyRef = useRef<Group>(null);
  const buttonRef = useRef<Mesh>(null);
  const dingRef = useRef<Mesh>(null);

  useEffect(() => {
    const top = bodyRef.current!;
    const knob = buttonRef.current!;
    const lines = dingRef.current!;
    const up = knob.position.y;
    const ringing = gsap
      .timeline(waiting)
      .set(lines, { visible: true })
      .fromTo(knob.position, { y: up - 0.022 }, { y: up, duration: 0.3, ease: 'back.out(3)' }, 0)
      .fromTo(top.scale, { x: 1.1, y: 0.82, z: 1.1 }, { x: 1, y: 1, z: 1, duration: 0.7, ease: 'elastic.out(1.1, 0.35)' }, 0)
      .fromTo(lines.scale, { x: 0.7, y: 0.7 }, { x: 1.2, y: 1.2, duration: 0.45, ease: 'power2.out' }, 0)
      .set(lines, { visible: false }, 0.45);
    const stopRings = useExtras.subscribe((s, before) => {
      if (s.rings !== before.rings && !prefersReducedMotion()) ringing.restart();
    });
    const stopSkips = useSite.subscribe((s, before) => {
      if (s.skips !== before.skips && ringing.isActive()) ringing.progress(1);
    });
    return () => {
      stopRings();
      stopSkips();
      ringing.kill();
    };
  }, []);

  const line = hovered ? hoverOutline : outline;
  return (
    <>
      <mesh geometry={ground} material={shade} position-y={0.003} />
      <group ref={bodyRef}>
        <mesh geometry={body} material={painted}>
          <Outlines screenspace thickness={0.007} color={line} />
        </mesh>
        <mesh ref={buttonRef} geometry={button} material={painted} position-y={0.172}>
          <Outlines screenspace thickness={0.005} color={line} />
        </mesh>
      </group>
      <mesh ref={dingRef} geometry={ding} material={glow('glow')} position-y={0.05} visible={false} />
      {active && <HitBox size={[0.3, 0.26, 0.3]} y={0.12} onHover={setHovered} onPress={useExtras.getState().ring} />}
    </>
  );
}
