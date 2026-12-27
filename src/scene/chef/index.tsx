import { useFrame } from '@react-three/fiber';
import { useEffect, useRef, useState } from 'react';
import { anchors } from '@/shared/layout';
import { prefersReducedMotion } from '@/shared/motion';
import { useSite } from '@/shared/store';
import { createBrain } from './brain';
import { Bubble } from './Bubble';
import { createRig } from './rig';

export function Chef() {
  const [brain] = useState(createBrain);
  const [rig] = useState(createRig);
  const pointer = useRef<{ x: number; y: number } | null>(null);

  // On the window, so he also watches the pointer while it is over HTML panels.
  useEffect(() => {
    const move = (e: PointerEvent) => {
      pointer.current ??= { x: 0, y: 0 };
      pointer.current.x = (e.clientX / window.innerWidth) * 2 - 1;
      pointer.current.y = 1 - (e.clientY / window.innerHeight) * 2;
    };
    window.addEventListener('pointermove', move, { passive: true });
    return () => window.removeEventListener('pointermove', move);
  }, []);

  useFrame(({ camera }, dt) => {
    const site = useSite.getState();
    const reduced = prefersReducedMotion();
    brain.update(dt, site, reduced);
    // From the street the curtain hides him.
    rig.object.visible = camera.position.z < 6;
    if (!rig.object.visible) return;
    rig.update({ dt, action: brain.action, t: brain.t, project: site.project, reduced, camera, pointer: pointer.current });
  });

  return (
    <>
      <primitive object={rig.object} position={anchors.chef} />
      <Bubble />
    </>
  );
}
