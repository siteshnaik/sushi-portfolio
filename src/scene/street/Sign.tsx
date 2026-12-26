import { Outlines } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import { type RefObject, useRef } from 'react';
import { Color, type Group, MathUtils, type Mesh, type MeshBasicMaterial, PlaneGeometry } from 'three';
import { site, withName } from '@/shared/copy';
import { outline, theme } from '@/shared/palette';
import { useSite } from '@/shared/store';
import { glow, nightMix, themed } from '@/shared/toon';
import { block } from './kit';
import { eaveFront, eaveY } from './shell';
import { signFont, useTextTexture } from './useTextTexture';

const size = { x: 5, y: 1.1 };
const canvas = { x: 1280, y: 282 };
const board = block([size.x + 0.24, size.y + 0.24, 0.16], [0, 0, 0]);
const rim = block([size.x + 0.42, size.y + 0.42, 0.1], [0, 0, 0]);
const face = new PlaneGeometry(size.x, size.y);
const dayFace = new Color('#ffffff');
const nightFace = new Color('#FFE6B8');

function waves(ctx: CanvasRenderingContext2D, x: number) {
  ctx.strokeStyle = theme.noren[0];
  ctx.lineWidth = 9;
  for (const radius of [22, 44, 66]) {
    ctx.beginPath();
    ctx.arc(x, canvas.y, radius, Math.PI, 0);
    ctx.stroke();
  }
}

function drawSign(ctx: CanvasRenderingContext2D, text: string) {
  ctx.fillStyle = theme.trim[0];
  ctx.fillRect(0, 0, canvas.x, canvas.y);

  ctx.fillStyle = outline;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const fit = (line: string, largest: number) => {
    ctx.font = signFont(100);
    const px = Math.min(largest, ((canvas.x - 90) / ctx.measureText(line).width) * 100);
    ctx.font = signFont(px);
    return px;
  };
  const middle = canvas.x / 2;
  if (fit(text, 170) >= 118) {
    ctx.fillText(text, middle, canvas.y / 2);
    for (const x of [0, 132, canvas.x - 132, canvas.x]) waves(ctx, x);
    return;
  }
  // Long names get their own line.
  const space = text.indexOf(' ');
  fit(text.slice(0, space), 84);
  ctx.fillText(text.slice(0, space), middle, 62);
  fit(text.slice(space + 1), 130);
  ctx.fillText(text.slice(space + 1), middle, 178);
}

export function Sign({ hovered }: { hovered: RefObject<boolean> }) {
  const name = useSite((s) => s.name);
  const texture = useTextTexture(withName(site.restaurant, name), canvas.x, canvas.y, drawSign);
  const group = useRef<Group>(null);
  const paint = useRef<MeshBasicMaterial>(null);
  const highlight = useRef<Mesh>(null);

  useFrame((_, dt) => {
    paint.current?.color.lerpColors(dayFace, nightFace, nightMix.value);
    if (group.current) group.current.scale.setScalar(MathUtils.damp(group.current.scale.x, hovered.current ? 1.05 : 1, 10, dt));
    if (highlight.current) highlight.current.visible = hovered.current;
  });

  return (
    <group ref={group} position={[0, eaveY + 0.1, eaveFront + 0.2]} rotation={[0.03, 0, -0.012]}>
      <mesh geometry={board} material={themed('woodDark')}>
        <Outlines screenspace thickness={0.035} color={outline} />
      </mesh>
      <mesh ref={highlight} visible={false} geometry={rim} material={glow('lantern')} position-z={-0.08} />
      {texture && (
        <mesh geometry={face} position-z={0.085}>
          <meshBasicMaterial ref={paint} key={texture.uuid} map={texture} />
        </mesh>
      )}
    </group>
  );
}