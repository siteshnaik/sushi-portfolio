import { type ThreeEvent, useFrame } from '@react-three/fiber';
import gsap from 'gsap';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { type Group, MeshBasicMaterial, type MeshToonMaterial } from 'three';
import { anchors } from '@/shared/layout';
import { prefersReducedMotion } from '@/shared/motion';
import { food, outline } from '@/shared/palette';
import { useSite } from '@/shared/store';
import { glow, nightMix, toon } from '@/shared/toon';
import { type Hanging, hangings, paintAtlas, shadows } from './geometry';
import { loadFonts } from './paint';
import { useWall } from './state';

const shade = new MeshBasicMaterial({ color: outline, transparent: true, opacity: 0.25, depthWrite: false });

/** One material for all frames, repainted when the name changes. */
function useAtlas() {
  const name = useSite((s) => s.name);
  const [material, setMaterial] = useState<MeshToonMaterial | null>(null);

  useEffect(() => {
    let cancelled = false;
    void loadFonts(name).then(() => {
      if (cancelled) return;
      const next = toon(food.plate).clone();
      next.color.set('white');
      next.map = next.emissiveMap = paintAtlas(name);
      next.emissive.set('white');
      setMaterial(next);
    });
    return () => {
      cancelled = true;
    };
  }, [name]);

  useEffect(
    () => () => {
      material?.map?.dispose();
      material?.dispose();
    },
    [material],
  );
  return material;
}

function Piece({ hanging, material, index }: { hanging: Hanging; material: MeshToonMaterial; index: number }) {
  const { frame, geometry, halo, pivot, tilt, drop } = hanging;
  const atWall = useSite((s) => s.stage === 'wall');
  const active = useWall((s) => (s.lit ?? s.open) === frame.id);
  const group = useRef<Group>(null);
  const arrived = useRef(false);

  useLayoutEffect(() => {
    const { position, rotation, scale } = group.current!;
    // Frames still swing a little when the visitor walks up to them.
    const arriving = atWall && !arrived.current;
    arrived.current = atWall;
    const still = prefersReducedMotion();
    if (arriving && !still) rotation.z = tilt + (index % 2 ? -0.09 : 0.09);
    const size = active ? 1.05 : 1;
    const move = gsap.timeline({ defaults: { duration: 0.28, ease: 'back.out(1.4)' } });
    move
      .to(position, { z: active ? 0.07 : 0.012 }, 0)
      .to(scale, { x: size, y: size, z: size }, 0)
      .to(rotation, arriving ? { z: tilt, duration: 1.6, delay: index * 0.05, ease: 'elastic.out(1, 0.3)' } : { z: active ? 0 : tilt }, 0);
    if (still) move.progress(1);
    const stop = useSite.subscribe((now, before) => now.skips !== before.skips && move.progress(1));
    return () => {
      stop();
      move.kill();
    };
  }, [active, atWall, tilt, index]);

  return (
    <group ref={group} position={pivot} rotation-z={tilt}>
      <mesh geometry={geometry} material={material} />
      {active && <mesh geometry={halo} material={glow('lantern')} />}
      {atWall && <HitBox id={frame.id} size={frame.size} drop={drop} />}
    </group>
  );
}

function HitBox({ id, size, drop }: { id: string; size: [number, number]; drop: number }) {
  const { setLit, setOpen } = useWall.getState();
  const leave = () => {
    if (useWall.getState().lit === id) setLit(null);
    document.body.style.cursor = '';
  };
  useEffect(() => leave, []);
  return (
    <mesh
      visible={false}
      position={[0, -drop, 0.03]}
      onPointerOver={(e: ThreeEvent<PointerEvent>) => {
        e.stopPropagation();
        setLit(id);
        document.body.style.cursor = 'pointer';
      }}
      onPointerOut={leave}
      onClick={(e: ThreeEvent<MouseEvent>) => {
        e.stopPropagation();
        setOpen(id);
      }}
    >
      <boxGeometry args={[size[0] / 100 + 0.03, size[1] / 100 + 0.03, 0.06]} />
    </mesh>
  );
}

export function Wall() {
  const material = useAtlas();
  const group = useRef<Group>(null);

  useFrame(({ camera }) => {
    // like picture lamps, so the titles stay readable after dark
    if (material) material.emissiveIntensity = 0.28 * nightMix.value;
    // Only a camera that looks to the left can see this wall.
    if (group.current) {
      group.current.visible = useSite.getState().stage === 'wall' || (camera.position.z < 0 && camera.matrixWorld.elements[8] > 0.1);
    }
  });

  return (
    // turned so that the wall reads left to right, with heights still from the floor
    <group ref={group} name="wall" position={[anchors.wall[0], 0, anchors.wall[2]]} rotation-y={Math.PI / 2}>
      {material && (
        <>
          <mesh geometry={shadows} material={shade} position-z={0.004} />
          {hangings.map((hanging, i) => (
            <Piece key={hanging.frame.id} hanging={hanging} material={material} index={i} />
          ))}
        </>
      )}
    </group>
  );
}
