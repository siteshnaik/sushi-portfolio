import { Outlines } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import gsap from 'gsap';
import { useEffect, useRef, useState } from 'react';
import { type Group, type InstancedMesh, type Mesh, Object3D } from 'three';
import { prefersReducedMotion } from '@/shared/motion';
import { chefColors, food, hoverOutline, outline, theme } from '@/shared/palette';
import { useSite } from '@/shared/store';
import { HitBox } from './HitBox';
import { ball, box, capsule, cylinder, merge, painted, patch, ring, shade, shadow, turned, waiting } from './kit';
import { PATS_FOR_SECRET, useExtras } from './state';

const white = food.rice;
const patchColor = theme.roof[0];
const gold = food.tamago;
const goldEdge = food.tamagoEdge;
const dark = chefColors.eyes;
const flat = Math.PI / 2;
const headAt = [0, 0.385, 0] as const;
const head = [0.168, 0.138, 0.146] as const;

/** Maneki-neko on a cushion, facing +z, with everything except the waving arm. */
const body = merge([
  turned(theme.noren[0], [[0, 0], [0.165, 0], [0.19, 0.012], [0.195, 0.028], [0.18, 0.048], [0, 0.055]]),
  ring(gold, 0.194, 0.008, [0, 0.026, 0], [flat, 0, 0]),
  turned(white, [[0, 0.04], [0.13, 0.04], [0.155, 0.075], [0.155, 0.14], [0.135, 0.21], [0.108, 0.27], [0.07, 0.31], [0, 0.32]]),
  ...[-1, 1].map((s) => ball(white, [0.052, 0.036, 0.062], [s * 0.085, 0.075, 0.12])),
  // head and ears
  ball(white, [...head], [...headAt]),
  patch(patchColor, 0.72, [...headAt], [0.35, 0, -0.75], [head[0] + 0.002, head[1] + 0.002, head[2] + 0.002]),
  ...[-1, 1].flatMap((s) => [
    cylinder(s > 0 ? patchColor : white, 0.008, 0.056, 0.095, [s * 0.105, 0.522, 0], [0, 0, s * -0.32], [1, 1, 0.62]),
  ]),
  // collar and bell
  ring(food.plateRim, 0.104, 0.017, [0, 0.262, 0.008], [flat + 0.12, 0, 0]),
  ball(gold, [0.026, 0.026, 0.024], [0, 0.236, 0.122]),
  // the old gold coin it holds
  cylinder(goldEdge, 0.058, 0.058, 0.018, [-0.02, 0.145, 0.158], [flat - 0.1, 0, 0], [1, 1, 1.42]),
  cylinder(gold, 0.047, 0.047, 0.02, [-0.02, 0.145, 0.16], [flat - 0.1, 0, 0], [1, 1, 1.42]),
  capsule(white, 0.034, 0.09, [-0.115, 0.185, 0.09], [0.75, 0, 0.45]),
  ball(white, [0.038, 0.034, 0.03], [-0.082, 0.145, 0.158]),
]);

/** Small details, kept apart because an outline would swallow them. */
const details = merge([
  ...[-1, 1].flatMap((s) => [
    cylinder(food.ginger, 0.004, 0.033, 0.06, [s * 0.104, 0.514, 0.024], [-0.12, 0, s * -0.32], [1, 1, 0.5]),
    ball(dark, [0.021, 0.031, 0.01], [s * 0.06, 0.398, 0.135], [0, s * 0.35, 0]),
    ball('#FFFFFF', [0.0085, 0.0105, 0.004], [s * 0.06 + 0.006, 0.411, 0.1455]),
    ball(chefColors.blush, [0.022, 0.013, 0.006], [s * 0.104, 0.357, 0.112], [0, s * 0.72, 0]),
    ring(dark, 0.016, 0.0032, [s * 0.016, 0.353, 0.1425], [0, s * 0.1, Math.PI], Math.PI),
    ...[0, 1].map((i) => capsule(dark, 0.0035, 0.05, [s * 0.163, 0.373 - i * 0.026, 0.075], [0, s * 0.5, flat + s * (0.14 - i * 0.28)])),
  ]),
  ball(chefColors.blush, [0.014, 0.009, 0.007], [0, 0.362, 0.145]),
  ball(dark, [0.006, 0.01, 0.004], [0, 0.228, 0.145]),
  ...[-1, 0, 1].map((i) => box(goldEdge, [0.042, 0.006, 0.006], [-0.02, 0.145 + i * 0.026, 0.171 + i * -0.0026])),
]);

/** The raised arm, with its shoulder at the origin. */
const arm = merge([
  capsule(white, 0.036, 0.13, [0.045, 0.085, 0.005], [0, 0, -0.5]),
  ball(white, [0.05, 0.048, 0.044], [0.1, 0.18, 0.02]),
  ball(food.ginger, [0.02, 0.016, 0.008], [0.1, 0.17, 0.06]),
  ...[-1, 0, 1].map((i) => ball(food.ginger, [0.0085, 0.0095, 0.006], [0.1 + i * 0.022, 0.198 - Math.abs(i) * 0.006, 0.058])),
]);

/** Origin on the bridge of the nose. */
const glasses = merge([
  ...[-1, 1].flatMap((s) => [
    box(food.nori, [0.1, 0.062, 0.02], [s * 0.06, 0, 0.005], [0, s * 0.18, s * -0.06]),
    box(food.nori, [0.012, 0.014, 0.12], [s * 0.145, 0.014, -0.05], [0, s * -0.32, 0]),
    box(food.plate, [0.008, 0.034, 0.003], [s * 0.06 - 0.022, 0.004, 0.0165], [0, 0, -0.5]),
  ]),
  box(gold, [0.045, 0.012, 0.014], [0, 0.014, 0.012]),
]);

const coin = merge([
  cylinder(goldEdge, 0.036, 0.036, 0.01, [0, 0, 0]),
  cylinder(gold, 0.028, 0.028, 0.013, [0, 0, 0]),
]);
const COINS = 18;
const FLIGHT = 1.7; // seconds
const ground = shadow(0.25, 0.22);
const dummy = new Object3D();

/** Throws the coins up from behind the cat. `t` is in seconds. */
function throwCoins(coins: InstancedMesh, t: number) {
  for (let i = 0; i < COINS; i++) {
    const angle = i * 2.4; // golden angle: an even spread without randomness
    const speed = 0.22 + (i % 5) * 0.08;
    const time = Math.max(0, t - (i % 6) * 0.05);
    dummy.position.set(Math.cos(angle) * speed * time, 0.42 + (2.1 + (i % 4) * 0.2) * time - 2.6 * time * time, Math.sin(angle) * speed * time * 0.6);
    dummy.rotation.set(time * (7 + (i % 3)), angle, time * 4);
    // They vanish before they could land on the counter.
    dummy.scale.setScalar(Math.min(1, time * 12) * Math.min(1, Math.max(0, dummy.position.y - 0.08) * 6));
    dummy.updateMatrix();
    coins.setMatrixAt(i, dummy.matrix);
  }
  coins.instanceMatrix.needsUpdate = true;
}

export function Cat({ active }: { active: boolean }) {
  const [hovered, setHovered] = useState(false);
  const hop = useRef<Group>(null);
  const armRef = useRef<Group>(null);
  const glassesRef = useRef<Mesh>(null);
  const coinsRef = useRef<InstancedMesh>(null);

  useEffect(() => {
    const coins = coinsRef.current!;
    const shades = glassesRef.current!;
    const rest = shades.position.y;
    const patted = gsap
      .timeline(waiting)
      .fromTo(hop.current!.scale, { x: 1.09, y: 0.86, z: 1.09 }, { x: 1, y: 1, z: 1, duration: 0.9, ease: 'elastic.out(1.1, 0.4)' });
    const flight = { t: 0 };
    const secret = gsap
      .timeline(waiting)
      .set(coins, { visible: true })
      .fromTo(flight, { t: 0 }, { t: FLIGHT, duration: FLIGHT, ease: 'none', onUpdate: () => throwCoins(coins, flight.t) }, 0)
      .fromTo(shades.position, { y: rest + 0.32 }, { y: rest, duration: 0.7, ease: 'bounce.out' }, 0)
      .set(coins, { visible: false }, FLIGHT);

    const stopPats = useExtras.subscribe(({ pats }, before) => {
      if (pats === before.pats) return;
      const isSecret = pats % PATS_FOR_SECRET === 0;
      if (isSecret) shades.visible = true; // it likes them, so they stay on
      if (prefersReducedMotion()) return;
      patted.restart();
      if (isSecret) secret.restart();
    });
    const stopSkips = useSite.subscribe((s, before) => {
      if (s.skips === before.skips) return;
      if (patted.isActive()) patted.progress(1);
      if (secret.isActive()) secret.progress(1);
    });
    return () => {
      stopPats();
      stopSkips();
      patted.kill();
      secret.kill();
    };
  }, []);

  // Two beckoning dips, then a rest, every 4 seconds.
  useFrame(({ clock }) => {
    const t = clock.elapsedTime % 4;
    const dip = active && t < 2.2 && !prefersReducedMotion() ? 0.5 - 0.5 * Math.cos((t / 1.1) * Math.PI * 2) : 0;
    armRef.current!.rotation.set(dip * 0.75, 0, dip * -0.12);
  });

  const line = hovered ? hoverOutline : outline;
  return (
    <>
      <mesh geometry={ground} material={shade} position-y={0.003} />
      <group ref={hop}>
        <mesh geometry={body} material={painted}>
          <Outlines screenspace thickness={0.007} color={line} />
        </mesh>
        <mesh geometry={details} material={painted} />
        <group ref={armRef} position={[0.115, 0.2, 0.03]}>
          <mesh geometry={arm} material={painted}>
            <Outlines screenspace thickness={0.007} color={line} />
          </mesh>
        </group>
        <mesh ref={glassesRef} geometry={glasses} material={painted} position={[0, 0.402, 0.158]} visible={false} />
      </group>
      <instancedMesh ref={coinsRef} args={[coin, painted, COINS]} visible={false} frustumCulled={false} />
      {active && <HitBox size={[0.46, 0.6, 0.4]} y={0.3} onHover={setHovered} onPress={useExtras.getState().pat} />}
    </>
  );
}
