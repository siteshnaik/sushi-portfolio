import { type ThreeEvent, useFrame } from '@react-three/fiber';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Color, type Group, type Mesh, MeshBasicMaterial, type MeshToonMaterial } from 'three';
import { anchors } from '@/shared/layout';
import { prefersReducedMotion } from '@/shared/motion';
import { outline } from '@/shared/palette';
import type { IngredientId, ProjectId } from '@/shared/projects';
import { useSite } from '@/shared/store';
import { hoverInkMaterial, inkMaterial, type Model, patch, vertexToon } from './kit';
import { ARRIVED, ingredientIds, LIFT, LIFT_HEIGHT, liftAt, pulse, slid, SLIDE, stretch } from './motion';
import { dishFor, stackOf } from './recipes';

const shadowMaterial = new MeshBasicMaterial({ color: outline, transparent: true, opacity: 0.25, depthWrite: false });
const stackShadow = patch(0.135, 0.13, [0.008, 0.002, 0.008]);
const sticksMaterial = vertexToon();
const stackMaterial = vertexToon();
const white = new Color('#ffffff');
const dimmed = new Color('#A3B3B5');
const SIZE = 0.9; // keeps the plate clear of the project card
const LEAVE = 0.25; // seconds
const FROM_CHEF = -0.45; // metres behind its place, where the plate starts and returns to
const MAX_STEP = 0.1; // seconds, so a slow frame does not swallow an animation

interface Handles {
  moving: Group | null;
  main: Mesh | null;
  rest: Mesh | null;
}

const show = (mesh: Mesh, model: Model) => {
  mesh.geometry = model.body;
  (mesh.children[0] as Mesh).geometry = model.ink;
};

function ServedDish({ project, leaving, onGone }: { project: ProjectId; leaving: boolean; onGone: () => void }) {
  const dish = dishFor(project);
  const root = useRef<Group>(null);
  const plate = useRef<Mesh>(null);
  const sticks = useRef<Mesh>(null);
  const [handles] = useState(() => new Map(ingredientIds.map((id) => [id, { moving: null, main: null, rest: null } as Handles])));
  // One material each, so parts can dim on their own without extra draw calls.
  const [materials] = useState(() => new Map([...ingredientIds, 'plate' as const].map((id) => [id, vertexToon()])));
  const [state] = useState(() => ({
    t: 0,
    left: 0,
    skips: useSite.getState().skips,
    held: null as IngredientId | null,
    hovered: null as IngredientId | null,
    lifts: { rice: 0, fish: 0, nori: 0, soy: 0, wasabi: 0 },
  }));

  useEffect(() => {
    if (leaving) return;
    // A dish opened by its link is already on the counter.
    state.t = useSite.getState().sceneReady ? 0 : SLIDE;
    state.left = 0;
  }, [leaving, state]);

  useEffect(
    () => () => {
      document.body.style.cursor = '';
      materials.forEach((material) => material.dispose());
    },
    [materials],
  );

  const hover = (id: IngredientId, on: boolean) => {
    if (on) state.hovered = id;
    else if (state.hovered === id) state.hovered = null;
    document.body.style.cursor = state.hovered ? 'pointer' : '';
  };

  useFrame((_, delta) => {
    if (!root.current || !plate.current || !sticks.current) return;
    const dt = Math.min(delta, MAX_STEP);
    const { ingredient, skips } = useSite.getState();
    const snap = skips !== state.skips || prefersReducedMotion();
    state.skips = skips;
    state.t = snap ? ARRIVED : state.t + dt;

    let away = 1 - slid(state.t);
    if (leaving) {
      state.left = snap ? LEAVE : state.left + dt;
      away = Math.min(1, state.left / LEAVE) ** 2;
      if (state.left >= LEAVE) onGone();
    }
    const tall = 1 + (leaving ? 0 : stretch(state.t));
    const size = SIZE * (1 - 0.35 * away);
    root.current.position.z = FROM_CHEF * away;
    root.current.scale.set(size * (1.5 - tall / 2), size * tall, size * (1.5 - tall / 2));

    const paint = (material: MeshToonMaterial, lit: boolean) =>
      material.color.lerp(lit ? white : dimmed, snap ? 1 : 1 - Math.exp(-9 * dt));
    paint(materials.get('plate')!, !ingredient);

    if (ingredient) state.held = ingredient;
    sticks.current.visible = false;
    const riceUp = liftAt(state.lifts.rice).up;
    ingredientIds.forEach((id, i) => {
      const { moving, main, rest } = handles.get(id)!;
      if (!moving || !main) return;
      const part = dish.parts[id];
      const goal = ingredient === id ? 1 : 0;
      const step = snap ? 1 : dt / LIFT;
      const progress = (state.lifts[id] += Math.max(-step, Math.min(step, goal - state.lifts[id])));
      const { up, forward, sticks: grip } = liftAt(progress);

      moving.position.set(0, up * LIFT_HEIGHT, forward * part.forward);
      if (id === 'fish') moving.position.y -= riceUp * dish.settle;
      moving.rotation.x = up * part.tilt;
      moving.scale.setScalar(1 + pulse(state.t, i));

      const picked = progress > 0 && part.rest !== null;
      show(main, picked ? part.picked : part.whole);
      const ink = state.hovered === id && !leaving ? hoverInkMaterial : inkMaterial;
      (main.children[0] as Mesh).material = ink;
      if (rest) {
        rest.visible = picked;
        (rest.children[0] as Mesh).material = ink;
      }
      paint(materials.get(id)!, !ingredient || ingredient === id);

      if (id === state.held && progress > 0) {
        sticks.current!.visible = true;
        show(sticks.current!, part.sticks);
        sticks.current!.position.copy(moving.position).add(part.pivot);
        sticks.current!.position.x += (1 - grip) * 0.16;
        sticks.current!.position.y += (1 - grip) * 0.36;
      }
    });
  });

  return (
    <group ref={root}>
      <mesh geometry={dish.shadow} material={shadowMaterial} position-y={0.002} />
      <mesh ref={plate} geometry={dish.plate.body} material={materials.get('plate')}>
        <mesh geometry={dish.plate.ink} material={inkMaterial} />
      </mesh>
      {ingredientIds.map((id) => {
        const part = dish.parts[id];
        const handle = handles.get(id)!;
        return (
          <group key={id} position={part.pivot}>
            <group ref={(group) => void (handle.moving = group)}>
              <mesh ref={(mesh) => void (handle.main = mesh)} geometry={part.whole.body} material={materials.get(id)}>
                <mesh geometry={part.whole.ink} material={inkMaterial} />
              </mesh>
              {!leaving && (
                <mesh
                  name={`hit-${id}`}
                  visible={false}
                  geometry={part.hit}
                  onPointerOver={(e: ThreeEvent<PointerEvent>) => {
                    e.stopPropagation();
                    if (e.pointerType === 'mouse') hover(id, true);
                  }}
                  onPointerOut={() => hover(id, false)}
                  onClick={(e: ThreeEvent<MouseEvent>) => {
                    e.stopPropagation();
                    const { ingredient, lift } = useSite.getState();
                    lift(ingredient === id ? null : id);
                  }}
                />
              )}
            </group>
            {part.rest && (
              <mesh ref={(mesh) => void (handle.rest = mesh)} geometry={part.rest.body} material={materials.get(id)}>
                <mesh geometry={part.rest.ink} material={inkMaterial} />
              </mesh>
            )}
          </group>
        );
      })}
      <mesh ref={sticks} visible={false} geometry={dish.parts.rice.sticks.body} material={sticksMaterial}>
        <mesh geometry={dish.parts.rice.sticks.ink} material={inkMaterial} />
      </mesh>
    </group>
  );
}

/** Plates of the projects tasted before. The one on the counter joins when it is cleared away. */
function ViewedPlates({ onCounter }: { onCounter: ProjectId | null }) {
  const viewed = useSite((s) => s.viewed);
  const group = useRef<Group>(null);
  const landing = useRef(1);
  const stack = useMemo(() => {
    const cleared = viewed.filter((id) => id !== onCounter);
    return cleared.length ? stackOf(cleared) : null;
  }, [viewed, onCounter]);

  useEffect(() => {
    if (!stack) return;
    landing.current = 0;
    return () => {
      stack.body.dispose();
      stack.ink.dispose();
    };
  }, [stack]);

  useFrame(({ camera }, dt) => {
    if (!group.current) return;
    group.current.visible = camera.position.z < 0.5; // too small to see from the street
    landing.current = prefersReducedMotion() ? 1 : Math.min(1, landing.current + Math.min(dt, MAX_STEP) / 0.3);
    group.current.scale.y = 1 - 0.25 * Math.sin(Math.PI * landing.current);
  });

  if (!stack) return null;
  return (
    <group ref={group} position={anchors.viewedPlates}>
      <mesh geometry={stackShadow} material={shadowMaterial} />
      <mesh geometry={stack.body} material={stackMaterial}>
        <mesh geometry={stack.ink} material={inkMaterial} />
      </mesh>
    </group>
  );
}

/** The dish on the counter, whose parts can be picked up, and the plates of earlier ones. */
export function Dishes() {
  const wanted = useSite((s) => (s.stage === 'dish' && s.served ? s.project : null));
  const [shown, setShown] = useState(wanted);
  if (wanted && wanted !== shown) setShown(wanted);

  return (
    <group name="dishes">
      <group position={anchors.dish}>
        {shown && <ServedDish key={shown} project={shown} leaving={!wanted} onGone={() => setShown(null)} />}
      </group>
      <ViewedPlates onCounter={wanted} />
    </group>
  );
}
