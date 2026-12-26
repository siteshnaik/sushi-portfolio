import { Outlines } from '@react-three/drei';
import { outline } from '@/shared/palette';
import { batches } from './interior';

/** Everything inside the shop except the chef, the food and the achievements. */
export function Restaurant() {
  return (
    // drei has it backwards: `screenspace` is what makes the thickness count in metres
    <group matrixAutoUpdate={false}>
      {batches.map(({ geometry, material, outlined }, i) => (
        <mesh key={i} geometry={geometry} material={material} matrixAutoUpdate={false}>
          {outlined && <Outlines screenspace thickness={0.014} color={outline} />}
        </mesh>
      ))}
    </group>
  );
}
