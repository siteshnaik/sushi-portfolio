import { anchors } from '@/shared/layout';
import { toon } from '@/shared/toon';

/** Placeholder: a stand-in the right size and place. */
export function Chef() {
  return (
    <mesh position={[anchors.chef[0], 0.9, anchors.chef[2]]} material={toon('#f4f1e8')}>
      <capsuleGeometry args={[0.35, 1.1, 4, 12]} />
    </mesh>
  );
}
