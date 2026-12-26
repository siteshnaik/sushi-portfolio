import { Canvas } from '@react-three/fiber';
import { FpsCounter, showFps } from '@/shared/FpsCounter';
import { cameraShots } from '@/shared/layout';
import { useSite } from '@/shared/store';
import { ThemeDriver } from '@/shared/ThemeDriver';
import { CameraRig } from './camera';
import { Chef } from './chef';
import { Restaurant } from './restaurant';
import { Street } from './street';

export default function Scene() {
  const quality = useSite((s) => s.quality);
  return (
    <Canvas
      flat
      onPointerMissed={() => useSite.getState().skip()}
      dpr={quality === 'high' ? [1, 1.5] : 1}
      camera={{ position: cameraShots.street.position, fov: 45, near: 0.1, far: 60 }}
    >
      <ThemeDriver />
      <CameraRig />
      <Street />
      <Restaurant />
      <Chef />
      {showFps && <FpsCounter />}
    </Canvas>
  );
}
