import { useSite } from '@/shared/store';
import { toon } from '@/shared/toon';

/** Placeholder: owns the sky, ground, exterior and all lights. */
export function Street() {
  const night = useSite((s) => s.time === 'night');
  return (
    <>
      <color attach="background" args={[night ? '#1f2a44' : '#9fd8e8']} />
      <hemisphereLight intensity={night ? 1 : 1.8} />
      <directionalLight position={[4, 8, 6]} intensity={night ? 0.8 : 2} />
      <mesh rotation-x={-Math.PI / 2} position-y={-0.01} material={toon('#6f8f86')}>
        <planeGeometry args={[40, 40]} />
      </mesh>
    </>
  );
}
