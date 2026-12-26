import type { ThreeEvent } from '@react-three/fiber';
import { useEffect } from 'react';
import type { Vec3 } from '@/shared/layout';

interface Props {
  size: Vec3;
  /** Height of its centre. */
  y: number;
  onHover: (on: boolean) => void;
  onPress: () => void;
}

/** One simple invisible click target. Mount it only while the object can be seen. */
export function HitBox({ size, y, onHover, onPress }: Props) {
  const hover = (on: boolean) => {
    onHover(on);
    document.body.style.cursor = on ? 'pointer' : '';
  };
  useEffect(
    () => () => {
      onHover(false);
      document.body.style.cursor = '';
    },
    [onHover],
  );
  return (
    <mesh
      visible={false}
      position-y={y}
      onPointerOver={(e: ThreeEvent<PointerEvent>) => {
        e.stopPropagation();
        hover(true);
      }}
      onPointerOut={() => hover(false)}
      onClick={(e: ThreeEvent<MouseEvent>) => {
        e.stopPropagation();
        onPress();
      }}
    >
      <boxGeometry args={size} />
    </mesh>
  );
}
