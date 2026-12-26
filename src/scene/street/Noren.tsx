import { useFrame } from '@react-three/fiber';
import { type RefObject, useRef } from 'react';
import { Color, DoubleSide, type Group, MathUtils, type MeshToonMaterial, PlaneGeometry } from 'three';
import { door } from '@/shared/layout';
import { prefersReducedMotion } from '@/shared/motion';
import { theme } from '@/shared/palette';
import { nightMix, themed } from '@/shared/toon';
import { front } from './shell';
import { signFont, useTextTexture } from './useTextTexture';

const panels = 4;
const width = 2.3;
const length = 1.12;
const panelWidth = width / panels;
const z = front + 0.24;
const canvas = { x: 1024, y: 499 };

/** One hanging panel, pivot at the rod, showing its quarter of the lettering. */
const cloth = Array.from({ length: panels }, (_, i) => {
  const geometry = new PlaneGeometry(panelWidth - 0.025, length, 6, 1).translate(0, -length / 2, 0);
  const uv = geometry.getAttribute('uv');
  const p = geometry.getAttribute('position');
  for (let v = 0; v < uv.count; v++) {
    uv.setX(v, (uv.getX(v) + i) / panels);
    p.setZ(v, Math.sin((p.getX(v) / panelWidth) * Math.PI * 2) * 0.03 * -(p.getY(v) / length));
  }
  geometry.computeVertexNormals();
  return geometry;
});

// The lettering is painted on day-colored cloth, so night only needs a tint.
const dayTint = new Color('#ffffff');
const nightTint = new Color('#C4DCEA');
const nightGlow = new Color('#6E6A5C');

function drawNoren(ctx: CanvasRenderingContext2D, text: string) {
  ctx.fillStyle = theme.noren[0];
  ctx.fillRect(0, 0, canvas.x, canvas.y);
  ctx.fillStyle = theme.trim[0];
  ctx.fillRect(0, canvas.y - 52, canvas.x, 18);
  ctx.font = signFont(350);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  Array.from(text).forEach((letter, i) => ctx.fillText(letter, canvas.x * (0.25 + i * 0.5), canvas.y * 0.45));
}

export function Noren({ hovered }: { hovered: RefObject<boolean> }) {
  const texture = useTextTexture('寿司', canvas.x, canvas.y, drawNoren);
  const group = useRef<Group>(null);
  const cloths = useRef<(MeshToonMaterial | null)[]>([]);
  const peek = useRef(0);

  useFrame(({ camera, clock }, dt) => {
    if (!group.current) return;
    peek.current = MathUtils.damp(peek.current, hovered.current ? 0.22 : 0, 8, dt);
    // Parts as the camera comes close, from either side.
    const near = 1 - MathUtils.smoothstep(Math.abs(camera.position.z - z), 0.8, 3.2);
    const open = Math.max(near, peek.current);
    const still = prefersReducedMotion();
    for (let i = 0; i < panels; i++) {
      const panel = group.current.children[i];
      const material = cloths.current[i];
      if (!panel || !material) continue;
      const side = i < panels / 2 ? -1 : 1;
      const rest = (i - (panels - 1) / 2) * panelWidth;
      const order = side < 0 ? i : panels - 1 - i; // 0 is the outer panel
      panel.position.x = MathUtils.lerp(rest, side * (width / 2 - 0.08 - order * 0.12), open);
      panel.scale.x = 1 - open * 0.75;
      panel.rotation.x = still ? 0 : Math.sin(clock.elapsedTime * 1.5 + i * 0.7) * 0.05;
      material.color.lerpColors(dayTint, nightTint, nightMix.value);
      material.emissive.copy(nightGlow).multiplyScalar(nightMix.value);
    }
  });

  return (
    <group ref={group} position={[0, door.height + 0.12, z]}>
      {cloth.map((geometry, i) => (
        <mesh key={i} geometry={geometry} position-x={(i - (panels - 1) / 2) * panelWidth}>
          <meshToonMaterial
            ref={(material) => void (cloths.current[i] = material)}
            key={texture?.uuid}
            map={texture}
            emissiveMap={texture}
            gradientMap={themed('noren').gradientMap}
            side={DoubleSide}
          />
        </mesh>
      ))}
    </group>
  );
}