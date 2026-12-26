import { useFrame } from '@react-three/fiber';
import { useRef } from 'react';
import { Color, type DirectionalLight, type HemisphereLight, MathUtils, type PointLight } from 'three';
import { counter } from '@/shared/layout';
import { nightMix } from '@/shared/toon';

const pair = (day: string, night: string) => [new Color(day), new Color(night)] as const;
const skyLight = pair('#E4F6FF', '#7FB9C0');
const groundLight = pair('#B9D6B0', '#4A5F4E');
const sunLight = pair('#FFF3D6', '#A9DCE6');
const { lerp } = MathUtils;

/** The only lights in the scene. Always mounted, because adding one recompiles every material. */
export function Lights() {
  const hemisphere = useRef<HemisphereLight>(null);
  const sun = useRef<DirectionalLight>(null);
  const lamp = useRef<PointLight>(null);

  useFrame(() => {
    if (!hemisphere.current || !sun.current || !lamp.current) return;
    const n = nightMix.value;
    hemisphere.current.color.lerpColors(...skyLight, n);
    hemisphere.current.groundColor.lerpColors(...groundLight, n);
    hemisphere.current.intensity = lerp(1.2, 1.4, n);
    sun.current.color.lerpColors(...sunLight, n);
    sun.current.intensity = lerp(2, 0.9, n);
    sun.current.position.set(lerp(5, -5, n), lerp(8, 7, n), lerp(6, 4, n));
    lamp.current.intensity = 10 * n;
  });

  return (
    <>
      <hemisphereLight ref={hemisphere} />
      <directionalLight ref={sun} />
      <pointLight ref={lamp} color="#FFB765" distance={8} decay={2} position={[0, counter.topY + 1.55, counter.z + 0.2]} />
    </>
  );
}