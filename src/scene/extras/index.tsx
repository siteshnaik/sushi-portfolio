import { useFrame, useThree } from '@react-three/fiber';
import { useRef } from 'react';
import { type Group, MathUtils } from 'three';
import { anchors } from '@/shared/layout';
import { prefersReducedMotion } from '@/shared/motion';
import { useSite } from '@/shared/store';
import { Bell } from './Bell';
import { Belt } from './Belt';
import { Cat } from './Cat';

const [bellX, bellY, bellZ] = anchors.bell;
const [catX, catY, catZ] = anchors.luckyCat;
// Beside its anchor, where the restaurant's soy bottle and chopsticks stand.
const catHome = { x: catX + 0.35, z: catZ - 0.09 };

/** The conveyor of skills, the counter bell and the lucky cat. */
export function Extras() {
  const atCounter = useSite((s) => s.stage === 'counter' || s.stage === 'menu');
  // Below this shape the camera always shows the same width, so both props move into it.
  const spread = useThree((s) => MathUtils.clamp((s.size.width / s.size.height - 0.77) / 0.88, 0, 1));
  const props = useRef<Group>(null);
  const bell = useRef<Group>(null);
  const cat = useRef<Group>(null);
  const belt = useRef<Group>(null);
  const size = useRef(atCounter ? 1 : 0);

  useFrame(({ camera }, dt) => {
    const goal = atCounter ? 1 : 0;
    size.current = prefersReducedMotion() ? goal : MathUtils.damp(size.current, goal, 12, dt);
    props.current!.visible = size.current > 0.02;
    bell.current!.scale.setScalar(size.current);
    cat.current!.scale.setScalar(size.current * MathUtils.lerp(0.9, 1.04, spread));
    // The way to the wall leads through here, so the belt is there before the camera arrives.
    belt.current!.visible = useSite.getState().stage === 'wall' || camera.position.x < -0.15;
  });

  return (
    <group name="extras">
      <group ref={props}>
        <group ref={bell} position={[MathUtils.lerp(0.36, bellX, spread), bellY, bellZ]}>
          <Bell active={atCounter} />
        </group>
        <group ref={cat} position={[MathUtils.lerp(-0.45, catHome.x, spread), catY, catHome.z]} rotation-y={0.22}>
          <Cat active={atCounter} />
        </group>
      </group>
      <group ref={belt} position={anchors.belt} rotation-y={Math.PI / 2}>
        {/* small screens show fewer, larger signs, so the words stay readable */}
        <Belt scale={MathUtils.lerp(1, 0.78, spread)} />
      </group>
    </group>
  );
}
