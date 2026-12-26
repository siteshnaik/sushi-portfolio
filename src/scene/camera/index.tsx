import { useThree } from '@react-three/fiber';
import { useEffect } from 'react';
import { cameraShots } from '@/shared/layout';
import { useSite } from '@/shared/store';

/** Placeholder: jumps between shots. Agent 6 replaces it with the animated move. */
export function CameraRig() {
  const camera = useThree((s) => s.camera);
  const stage = useSite((s) => s.stage);
  useEffect(() => {
    const { position, target } = cameraShots[stage];
    camera.position.set(...position);
    camera.lookAt(...target);
  }, [camera, stage]);
  return null;
}
