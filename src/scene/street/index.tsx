import { Outlines } from '@react-three/drei';
import { type ThreeEvent, useFrame } from '@react-three/fiber';
import { useEffect, useRef } from 'react';
import { type Group, MeshBasicMaterial } from 'three';
import { food, outline, theme } from '@/shared/palette';
import { useSite } from '@/shared/store';
import { glow, nightMix, themed, toon } from '@/shared/toon';
import { Backdrop } from './Backdrop';
import { blend, paintBlends } from './kit';
import { Lantern } from './Lantern';
import { Lights } from './Lights';
import { Noren } from './Noren';
import { contactShadows, foliage, lightPools, salmon, stripes, themedParts, windowShapes } from './parts';
import { front, half, ridgeTop, roof, walls } from './shell';
import { Sign } from './Sign';

const unlit = new Set(['glow', 'lantern']);
const shade = new MeshBasicMaterial({ color: '#0E3A40', transparent: true, opacity: 0.25, depthWrite: false });
const poolLight = new MeshBasicMaterial({ color: theme.glow[1], transparent: true, opacity: 0, depthWrite: false });
const shelfShapes = blend('#E3BE76', '#C98B4A');

/** One box in front of the whole building, so the click target is simple and large. */
function ShopDoorbell({ hovered }: { hovered: { current: boolean } }) {
  const hover = (on: boolean) => {
    hovered.current = on;
    document.body.style.cursor = on ? 'pointer' : '';
  };
  useEffect(
    () => () => {
      hovered.current = false;
      document.body.style.cursor = '';
    },
    [hovered],
  );
  const height = ridgeTop[1] + 1;
  return (
    <mesh
      visible={false}
      position={[0, height / 2, front + 0.5]}
      onPointerOver={(e: ThreeEvent<PointerEvent>) => {
        e.stopPropagation();
        hover(true);
      }}
      onPointerOut={() => hover(false)}
      onClick={(e: ThreeEvent<MouseEvent>) => {
        e.stopPropagation();
        useSite.getState().enter();
      }}
    >
      <boxGeometry args={[half * 2 + 1, height, 1.6]} />
    </mesh>
  );
}

export function Street() {
  const atStreet = useSite((s) => s.stage === 'street');
  const outside = useRef<Group>(null);
  const hovered = useRef(false);

  useFrame(({ camera }) => {
    paintBlends();
    poolLight.opacity = 0.16 * nightMix.value;
    // Indoors the walls hide all of this, so skip drawing it.
    if (outside.current) outside.current.visible = camera.position.z > -0.5;
  });

  return (
    <group name="street">
      <Lights />
      <mesh geometry={walls} material={themed('building')}>
        <Outlines screenspace thickness={0.035} color={outline} />
      </mesh>
      <group ref={outside}>
        <Backdrop />
        <mesh geometry={contactShadows} material={shade} position-y={-0.02} />
        <mesh geometry={lightPools} material={poolLight} renderOrder={1} />
        <mesh geometry={roof} material={themed('roof')}>
          <Outlines screenspace thickness={0.035} color={outline} />
        </mesh>
        {themedParts.map(({ color, geometry }) => (
          <mesh key={color} geometry={geometry} material={unlit.has(color) ? glow(color) : themed(color)} />
        ))}
        <mesh geometry={windowShapes} material={shelfShapes} />
        <mesh geometry={foliage} material={toon(food.avocadoRim)} />
        <mesh geometry={salmon} material={toon(food.salmon)}>
          <Outlines screenspace thickness={0.03} color={outline} />
        </mesh>
        <mesh geometry={stripes} material={toon(food.salmonStripe)} />
        <Lantern hovered={hovered} />
        <Noren hovered={hovered} />
        <Sign hovered={hovered} />
      </group>
      {atStreet && <ShopDoorbell hovered={hovered} />}
    </group>
  );
}