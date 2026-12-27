import { Canvas } from '@react-three/fiber';
import { ReleaseOnLeave } from '@/shared/ReleaseOnLeave';
import { SceneHealth } from '@/shared/SceneHealth';
import { FpsCounter, showFps } from '@/shared/FpsCounter';
import { cameraShots } from '@/shared/layout';
import { useSite } from '@/shared/store';
import { ThemeDriver } from '@/shared/ThemeDriver';
import { CameraRig } from './camera';
import { Chef } from './chef';
import { Dishes } from './dishes';
import { Extras } from './extras';
import { Restaurant } from './restaurant';
import { Street } from './street';
import { Wall } from './wall';

export default function Scene() {
  const quality = useSite((s) => s.quality);
  const covered = useSite((s) => s.panel !== null);
  return (
    <Canvas
      flat
      onPointerMissed={() => useSite.getState().skip()}
      dpr={quality === 'high' ? [1, 1.5] : 0.75}
      frameloop={covered ? 'demand' : 'always'} // a sheet lies over it, so save the power
      camera={{ position: cameraShots.street.position, fov: 45, near: 0.1, far: 60 }}
    >
      <ReleaseOnLeave />
      <ThemeDriver />
      <CameraRig />
      <Street />
      <Restaurant />
      <Chef />
      <Dishes />
      <Wall />
      <Extras />
      <SceneHealth />
      {showFps && <FpsCounter />}
    </Canvas>
  );
}
