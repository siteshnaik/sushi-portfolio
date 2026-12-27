import { useFrame, useThree } from '@react-three/fiber';
import gsap from 'gsap';
import { useEffect, useLayoutEffect, useRef } from 'react';
import { MathUtils, PerspectiveCamera, Vector3 } from 'three';
import { cameraShots, room } from '@/shared/layout';
import { prefersReducedMotion } from '@/shared/motion';
import { type Stage, useSite } from '@/shared/store';

const { damp, lerp, smoothstep } = MathUtils;

/**
 * `zoom` is the tangent of half the vertical field of view. `left` and `up` slide the
 * picture by that share of the screen.
 */
const pose = () => ({ position: new Vector3(), target: new Vector3(), zoom: 0, left: 0, up: 0 });
type Pose = ReturnType<typeof pose>;

/** From this width the project card stands beside the dish, see ui/menu/menu.css. */
const CARD_BESIDE = 700;

const baseZoom = Math.tan(MathUtils.degToRad(45 / 2));

/**
 * What must stay in frame on narrow screens. `across`: half the needed width per
 * metre of distance. The view first widens up to `widest`, then steps back up to `stepBack` times.
 */
const framing: Record<Stage, { across: number; widest: number; stepBack: number; parallax: number }> = {
  street: { across: 0.5, widest: 0.66, stepBack: 1.7, parallax: 0.4 },
  counter: { across: 0.32, widest: 0.72, stepBack: 1, parallax: 0.07 },
  menu: { across: 0.32, widest: 0.72, stepBack: 1, parallax: 0.05 },
  dish: { across: 0.32, widest: 0.72, stepBack: 1, parallax: 0 },
  wall: { across: 0.55, widest: 0.75, stepBack: 1.5, parallax: 0 },
};

function frame(stage: Stage, width: number, height: number, out: Pose) {
  const aspect = width / height;
  const wide = width >= CARD_BESIDE;
  const { across, widest, stepBack } = framing[stage];
  const shot = cameraShots[stage];
  const needed = Math.max(baseZoom, across / aspect);
  out.zoom = Math.min(needed, widest);
  // The menu or project card covers the right side, or the lower half on phones.
  out.left = !wide ? 0 : stage === 'dish' ? 0.15 : stage === 'menu' && width < 1200 ? 0.1 : 0;
  out.up = stage === 'dish' && !wide ? 0.07 : 0;
  out.target.fromArray(shot.target);
  out.position
    .fromArray(shot.position)
    .sub(out.target)
    .multiplyScalar(Math.min(needed / out.zoom, stepBack))
    .add(out.target);
}

/** Bends any path that crosses the facade through the middle of the doorway. */
function throughDoor(position: Vector3) {
  const near = 1 - smoothstep(Math.abs(position.z - room.facadeZ - 0.2), 0.5, 2.5);
  position.x *= 1 - near * 0.85;
  position.y -= near * Math.max(0, position.y - 1.9);
}

export function CameraRig() {
  const camera = useThree((s) => s.camera);
  const stage = useSite((s) => s.stage);
  const skips = useSite((s) => s.skips);
  const rig = useRef({ stage, progress: 1, from: pose(), to: pose(), now: pose(), offsetX: 0, offsetY: 0 }).current;
  const flight = useRef<gsap.core.Tween>(null);
  const mouse = useRef({ x: 0, y: 0 }).current;

  useLayoutEffect(() => {
    if (stage === rig.stage) return;
    rig.stage = stage;
    if (prefersReducedMotion()) {
      rig.progress = 1;
      return;
    }
    // Start from wherever the camera is, even in the middle of another move.
    rig.from.position.copy(rig.now.position);
    rig.from.target.copy(rig.now.target);
    rig.from.zoom = rig.now.zoom;
    rig.from.left = rig.now.left;
    rig.from.up = rig.now.up;
    rig.progress = 0;
    const throughFacade = rig.now.position.z > room.facadeZ !== cameraShots[stage].position[2] > room.facadeZ;
    flight.current = gsap.to(rig, {
      progress: 1,
      duration: throughFacade ? 1.8 : 0.9,
      ease: throughFacade ? 'power3.inOut' : 'power2.inOut',
    });
    return () => void flight.current?.kill();
  }, [stage, rig]);

  useEffect(() => void flight.current?.progress(1), [skips]);

  useEffect(() => {
    const move = (e: PointerEvent) => {
      const active = e.pointerType === 'mouse';
      mouse.x = active ? (e.clientX / innerWidth) * 2 - 1 : 0;
      mouse.y = active ? 1 - (e.clientY / innerHeight) * 2 : 0;
    };
    window.addEventListener('pointermove', move, { passive: true });
    return () => window.removeEventListener('pointermove', move);
  }, [mouse]);

  useFrame(({ size }, dt) => {
    if (!(camera instanceof PerspectiveCamera)) return;
    const { from, to, now, progress } = rig;
    frame(rig.stage, size.width, size.height, to);
    now.position.lerpVectors(from.position, to.position, progress);
    now.target.lerpVectors(from.target, to.target, progress);
    now.zoom = lerp(from.zoom, to.zoom, progress);
    now.left = lerp(from.left, to.left, progress);
    now.up = lerp(from.up, to.up, progress);

    const still = prefersReducedMotion();
    const reach = still ? 0 : framing[rig.stage].parallax;
    rig.offsetX = still ? 0 : damp(rig.offsetX, mouse.x * reach, 4, dt);
    rig.offsetY = still ? 0 : damp(rig.offsetY, mouse.y * reach * 0.5, 4, dt);

    camera.position.copy(now.position);
    camera.position.x += rig.offsetX;
    camera.position.y += rig.offsetY;
    throughDoor(camera.position);
    camera.lookAt(now.target);

    const fov = MathUtils.radToDeg(Math.atan(now.zoom)) * 2;
    const { width, height } = size;
    const x = now.left * width;
    const y = now.up * height;
    const { view } = camera;
    if (Math.abs(camera.fov - fov) > 0.001 || view?.offsetX !== x || view.offsetY !== y || view.width !== width || view.height !== height) {
      camera.fov = fov;
      camera.setViewOffset(width, height, x, y, width, height);
    }
  });

  return null;
}