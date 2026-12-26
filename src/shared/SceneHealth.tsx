import { useFrame } from '@react-three/fiber';
import { useEffect, useRef } from 'react';
import { useSite } from './store';

const TOO_SLOW = 30; // fps
const FOR_SECONDS = 3;

/** Reports the first drawn frame, and lowers quality if the scene stays slow. */
export function SceneHealth() {
  const drawn = useRef(false);
  const slow = useRef({ frames: 0, seconds: 0 }).current;

  useEffect(() => () => useSite.getState().setSceneReady(false), []);

  useFrame((_, dt) => {
    if (!drawn.current) {
      drawn.current = true;
      useSite.getState().setSceneReady(true);
      return;
    }
    if (useSite.getState().quality === 'low' || dt > 1) return; // dt > 1: the tab was hidden
    slow.frames++;
    slow.seconds += dt;
    if (slow.seconds < FOR_SECONDS) return;
    if (slow.frames / slow.seconds < TOO_SLOW) useSite.getState().setQuality('low');
    slow.frames = slow.seconds = 0;
  });
  return null;
}
