import { counter, room } from '@/shared/layout';
import { toon } from '@/shared/toon';

/** Placeholder: back wall and counter only. */
export function Restaurant() {
  return (
    <>
      <mesh position={[0, room.height / 2, -room.depth]} material={toon('#d9a066')}>
        <boxGeometry args={[room.width, room.height, 0.1]} />
      </mesh>
      <mesh position={[0, counter.topY / 2, counter.z]} material={toon('#8f563b')}>
        <boxGeometry args={[counter.width, counter.topY, counter.depth]} />
      </mesh>
    </>
  );
}
