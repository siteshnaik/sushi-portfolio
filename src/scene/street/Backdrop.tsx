import { useFrame } from '@react-three/fiber';
import { useRef } from 'react';
import { BackSide, BoxGeometry, type BufferGeometry, CircleGeometry, type Group, PlaneGeometry, ShaderMaterial, SphereGeometry } from 'three';
import { glow, nightMix, themed } from '@/shared/toon';
import { blend, merge, place } from './kit';

const flat: [number, number, number] = [-Math.PI / 2, 0, 0];

// The two color objects belong to shared materials, so the sky follows day and night by itself.
const sky = new ShaderMaterial({
  uniforms: { top: { value: glow('skyTop').color }, horizon: { value: glow('skyHorizon').color } },
  vertexShader: `
    varying float height;
    void main() {
      height = normalize(position).y;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }`,
  fragmentShader: `
    uniform vec3 top;
    uniform vec3 horizon;
    varying float height;
    void main() {
      gl_FragColor = vec4(mix(horizon, top, smoothstep(0.0, 0.42, height)), 1.0);
      #include <colorspace_fragment>
    }`,
  side: BackSide,
  depthWrite: false,
  fog: false,
});
const dome = new SphereGeometry(50, 24, 16);

const disc = blend('#FFF6D0', '#FFE9A8');
const stars = blend('#5DB7D4', '#FFE9A8');
stars.transparent = true;
const cloud = blend('#F7FDF6', '#1D4D54');
const farHills = blend('#A5D3BF', '#1C4F56');
const nearHills = blend('#7DBBA9', '#153F47');
const joints = blend('#7DA39E', '#264A4E');

const moon = place(new CircleGeometry(2.1, 28), [-16, 13.5, -44]);

// Golden-angle steps scatter the stars evenly without randomness.
const starField = merge(
  Array.from({ length: 70 }, (_, i) => {
    const size = 0.1 + (i % 4) * 0.035;
    const x = ((i * 0.618034) % 1) * 76 - 38;
    return place(new CircleGeometry(size, 5), [x, 7 + ((i * 0.7548) % 1) * 19, -46 + Math.abs(x) * 0.45]);
  }),
);

const puff = (x: number, y: number, r: number) => place(new SphereGeometry(r, 14, 8), [x, y, -34], undefined, [1.5, 0.5, 0.2]);
const clouds = merge([
  puff(-14, 8.2, 1.5), puff(-11.8, 8.7, 1.9), puff(-9.4, 8.2, 1.3),
  puff(13, 11, 1.4), puff(15.2, 11.5, 1.8), puff(17.6, 11, 1.2),
  puff(23, 6.6, 1.3), puff(-25, 11.5, 1.5), puff(-27, 11.1, 1.1),
  // light catching the water
  ...[[-13, -11, 2.4], [-7, -16, 3], [-17, -20, 4], [7.5, -12, 2.2], [14, -15, 3.2], [9, -21, 3.6], [20, -19, 3], [-23, -14, 3]].map(
    ([x, z, w]) => place(new PlaneGeometry(w!, 0.12), [x!, -0.3, z!], flat),
  ),
]);

const hill = (x: number, z: number, w: number, h: number): BufferGeometry =>
  place(new SphereGeometry(1, 20, 14), [x, -0.6, z], undefined, [w, h, 0.5]);
const far = merge([hill(-19, -36, 11, 4.6), hill(-4, -36, 12, 3.6), hill(13, -36, 10, 4.4), hill(29, -36, 13, 5.6)]);
const near = merge([hill(-27, -33, 11, 3.6), hill(-13, -33, 7, 2.2), hill(21, -33, 9, 2.8), hill(5, -33, 7, 1.8)]);

const water = place(new PlaneGeometry(140, 40), [0, -0.35, -26], flat);
const quay = place(new BoxGeometry(80, 0.6, 40), [0, -0.33, 12]);
const paving = merge([
  ...Array.from({ length: 13 }, (_, row) => place(new PlaneGeometry(70, 0.045), [0, -0.02, 0.9 + row * 1.25], flat)),
  ...Array.from({ length: 13 }, (_, row) =>
    Array.from({ length: 13 }, (_, i) =>
      place(new PlaneGeometry(0.045, 1.25), [(i - 6) * 2.2 + (row % 2) * 1.1, -0.02, 1.525 + row * 1.25], flat),
    ),
  ).flat(),
]);

export function Backdrop() {
  const heavens = useRef<Group>(null);
  useFrame(({ camera }) => {
    // The sky keeps its distance, so the camera can never reach it.
    heavens.current?.position.set(camera.position.x, 0, camera.position.z);
    stars.opacity = nightMix.value;
  });
  return (
    <>
      <group ref={heavens}>
        <mesh geometry={dome} material={sky} renderOrder={-10} frustumCulled={false} />
        <mesh geometry={starField} material={stars} renderOrder={-9} />
        <mesh geometry={moon} material={disc} />
      </group>
      <mesh geometry={clouds} material={cloud} />
      <mesh geometry={far} material={farHills} />
      <mesh geometry={near} material={nearHills} />
      <mesh geometry={water} material={glow('skyTop')} />
      <mesh geometry={quay} material={themed('ground')} />
      <mesh geometry={paving} material={joints} />
    </>
  );
}