import { type Camera, Group, type Material, MathUtils, Matrix4, Mesh, Quaternion, Vector3 } from 'three';
import { anchors, counter } from '@/shared/layout';
import { food } from '@/shared/palette';
import type { ProjectId } from '@/shared/projects';
import { toon } from '@/shared/toon';
import type { Action } from './brain';
import { bodyMaterial, faceMaterial, inkMaterial, type PartGeometry } from './geometry';
import {
  BROW, brow, browDepth, cuttingBoard, EYE, eye, eyeDepth, fishSlab, FOREARM, forearm, type Hand, hands, head, HEAD_UP,
  HIP_Y, knife, legs, menuBoard, type Expression, mouths, NECK_Y, SHOULDER, torso, UPPER_ARM, upperArm,
} from './parts';
import { cutAt, CUTS, type Look, newPose, poseFor, poseKeys } from './poses';

const fish: Record<ProjectId, string> = {
  tasks: food.salmon,
  game: food.avocado,
  weather: food.tuna,
  beats: food.tamago,
};

const DOWN = new Vector3(0, -1, 0);
const CUT_Z = counter.z - 0.27 - anchors.chef[2];
const { clamp } = MathUtils;

function group(parent: Group, x = 0, y = 0, z = 0) {
  const g = new Group();
  g.position.set(x, y, z);
  parent.add(g);
  return g;
}

function show(parent: Group, { body, ink }: PartGeometry, material: Material = bodyMaterial) {
  const mesh = new Mesh(body, material);
  parent.add(mesh);
  if (ink) mesh.add(new Mesh(ink, inkMaterial));
  return mesh;
}

export interface Moment {
  dt: number;
  action: Action;
  t: number;
  project: ProjectId | null;
  reduced: boolean;
  camera: Camera;
  /** Pointer in -1..1 screen space, or null before it first moves. */
  pointer: { x: number; y: number } | null;
}

/** Builds the jointed chef. Plain three.js objects: about forty joints would be a lot of refs. */
export function createRig() {
  const object = new Group();
  const root = group(object);
  show(root, legs);
  const body = group(root, 0, HIP_Y);
  const trunk = show(body, torso);
  const neck = group(body, 0, NECK_Y);
  neck.rotation.order = 'YXZ';
  const skull = group(neck, 0, HEAD_UP);
  show(skull, head);
  const gaze = group(skull);
  const eyes = ([-1, 1] as const).map((side) => {
    const mesh = new Mesh(eye[side].open, faceMaterial);
    mesh.position.set(side * EYE.x, EYE.y, eyeDepth);
    gaze.add(mesh);
    return { side, mesh };
  });
  const browMeshes = ([-1, 1] as const).map((side) => {
    const mesh = new Mesh(brow[side], faceMaterial);
    mesh.position.set(side * BROW.x, BROW.y, browDepth);
    skull.add(mesh);
    return { side, mesh };
  });
  const mouth = new Mesh(mouths.smile, faceMaterial);
  skull.add(mouth);

  const arms = ([-1, 1] as const).map((side) => {
    const upper = group(body, side * SHOULDER.x, SHOULDER.y);
    show(upper, upperArm);
    const lower = group(body);
    show(lower, forearm);
    const wrist = group(body);
    const variants = (['open', 'fist'] as const).map((kind) => {
      const mesh = show(wrist, hands[kind]);
      mesh.scale.x = -side; // modelled as the right hand
      return { kind, mesh };
    });
    return { side, upper, lower, wrist, variants, goal: new Vector3() };
  });

  const blade = group(arms[0].wrist, 0, 0.055, 0.02);
  blade.rotation.set(-1.4, 0.25, 0, 'XYZ');
  show(blade, knife);
  const board = group(root);
  show(board, menuBoard);

  // Stays on the counter while he moves behind it.
  const prep = group(object, 0, counter.topY, CUT_Z);
  show(prep, cuttingBoard);
  const slabs = Array.from({ length: CUTS + 1 }, () => show(prep, fishSlab));

  const pose = newPose();
  const target = newPose();
  const look: Look = { face: 'smile', right: 'open', left: 'fist' };
  let clock = 0;
  let blinkAt = 2;
  let lastFace: Expression = 'smile';
  let pop = 1; // little squash when the expression changes
  let gazeX = 0;
  let gazeY = 0;
  let headX = 0;
  let headY = 0;

  const v = new Vector3();
  const reach = new Vector3();
  const pole = new Vector3();
  const toRoot = new Matrix4();
  const untilt = new Quaternion();
  const turn = new Quaternion();

  function placeArm(arm: (typeof arms)[number], elbowsOut: number) {
    const { side, upper, lower, wrist, goal } = arm;
    // Two-bone reach from the shoulder to the wanted wrist position.
    reach.copy(goal).applyMatrix4(toRoot).sub(upper.position);
    const far = clamp(reach.length(), 0.08, UPPER_ARM + FOREARM - 0.004);
    reach.normalize();
    const along = (UPPER_ARM ** 2 - FOREARM ** 2 + far ** 2) / (2 * far);
    const out = Math.sqrt(Math.max(0, UPPER_ARM ** 2 - along ** 2));
    pole.set(side * elbowsOut, -0.6, -0.3).addScaledVector(reach, -pole.dot(reach)).normalize();
    wrist.position.copy(upper.position).addScaledVector(reach, far);
    v.copy(reach).multiplyScalar(along).addScaledVector(pole, out);
    lower.position.copy(upper.position).add(v);
    upper.quaternion.setFromUnitVectors(DOWN, v.normalize());
    v.copy(wrist.position).sub(lower.position).normalize();
    lower.quaternion.setFromUnitVectors(DOWN, v);
  }

  function setHand(arm: (typeof arms)[number], kind: Hand) {
    for (const h of arm.variants) h.mesh.visible = h.kind === kind;
  }

  function update({ dt, action, t, project, reduced, camera, pointer }: Moment) {
    clock += dt;
    const blend = (speed: number) => (reduced ? 1 : 1 - Math.exp(-speed * dt));
    poseFor(action, t, target, look);
    const quick = blend(action === 'slice' ? 24 : 11);
    for (const key of poseKeys) pose[key] += (target[key] - pose[key]) * quick;

    // breathing and weight shifts
    const alive = reduced ? 0 : 1 - pose.cutting;
    const breath = Math.sin(clock * 1.7) * alive;
    const shift = Math.sin(clock * 0.75) * alive;
    root.position.set(pose.sway + shift * 0.012, -pose.sink, pose.step);
    body.rotation.set(pose.lean + breath * 0.006, pose.twist, pose.tilt - shift * 0.018);
    trunk.scale.set(1 + breath * 0.006, 1 + breath * 0.008, 1 + breath * 0.012);
    neck.position.y = NECK_Y + breath * 0.004;

    // head and eyes: face the camera, then lean towards the pointer
    skull.getWorldPosition(v);
    const dx = camera.position.x - v.x;
    const dy = camera.position.y - v.y;
    const dz = Math.max(0.3, camera.position.z - v.z);
    v.project(camera);
    const px = pointer ? clamp(pointer.x - v.x, -1.2, 1.2) : 0;
    const py = pointer ? clamp(pointer.y - v.y, -1.2, 1.2) : 0;
    const yaw = clamp(Math.atan2(dx, dz) + px * 0.55, -0.6, 0.6);
    const pitch = clamp(-Math.atan2(dy, dz) - py * 0.4, -0.55, 0.35);
    const follow = blend(6);
    headX += (pitch * pose.look * 0.7 - headX) * follow;
    headY += (yaw * pose.look * 0.65 - headY) * follow;
    neck.rotation.set(
      headX + pose.headX - pose.lean * 0.8,
      headY + pose.headY - pose.twist * 0.7,
      pose.headZ - pose.tilt - shift * 0.012,
    );
    const glance = blend(14);
    gazeX += (clamp(pitch * 0.35 * pose.look, -0.1, 0.1) + pose.eyesDown * 0.1 - gazeX) * glance;
    gazeY += (clamp(yaw * 0.4 * pose.look + pose.headY * 0.4, -0.16, 0.16) - gazeY) * glance;
    gaze.rotation.set(gazeX, gazeY, 0);

    // face
    if (look.face !== lastFace) {
      lastFace = look.face;
      pop = reduced ? 1 : 0.72;
      mouth.geometry = mouths[look.face];
    }
    pop += (1 - pop) * blend(16);
    mouth.scale.set(2 - pop, pop, 1);
    mouth.position.y = (pop - 1) * 0.1;
    if (clock > blinkAt + 0.15) blinkAt = clock + 3 + Math.random() * 3;
    const lid = reduced || clock < blinkAt ? 1 : 1 - 0.92 * Math.sin(((clock - blinkAt) / 0.15) * Math.PI);
    for (const { side, mesh } of eyes) {
      const shut = look.face === 'proud' || (look.face === 'wink' && side === 1);
      mesh.geometry = shut ? eye[side].shut : eye[side].open;
      mesh.scale.y = shut ? 1 : Math.max(0.08, lid) * (look.face === 'shout' ? 1.08 : 1 - pose.eyesDown * 0.22);
    }
    for (const { side, mesh } of browMeshes) {
      mesh.position.y = BROW.y + pose.browUp + (side === -1 ? 0.007 : 0);
      mesh.rotation.z = side * pose.browTilt;
    }

    // arms: hands are aimed in chef space, so undo the lean of the body
    body.updateMatrix();
    toRoot.copy(body.matrix).invert();
    untilt.copy(body.quaternion).invert();
    arms[0].goal.set(pose.rx, pose.ry + pose.sink, pose.rz);
    arms[1].goal.set(pose.lx, pose.ly + pose.sink, pose.lz);
    for (const arm of arms) placeArm(arm, pose.elbowsOut);
    arms[0].wrist.rotation.set(pose.rrx, pose.rry, pose.rrz);
    arms[1].wrist.rotation.set(pose.lrx, pose.lry, pose.lrz);
    for (const { wrist } of arms) wrist.quaternion.premultiply(turn.copy(untilt));
    setHand(arms[0], look.right);
    setHand(arms[1], look.left);

    // props
    blade.visible = action === 'slice' && look.right === 'fist';
    board.visible = pose.board > 0.03;
    if (board.visible) {
      // Held by its lower outside corner.
      board.position.set(pose.lx - 0.06, pose.ly + 0.23, pose.lz - 0.03);
      board.rotation.set(-0.12, -0.2, -0.05);
      board.scale.setScalar(pose.board);
    }
    prep.visible = pose.cutting > 0.03;
    if (prep.visible) {
      prep.scale.setScalar(Math.min(1, pose.cutting * 1.05));
      slabs.forEach((slab, i) => {
        if (project) slab.material = toon(fish[project]);
        const loose = i < CUTS && t > cutAt(i) ? 1 : 0;
        slab.position.set((i - CUTS / 2) * 0.047 - loose * (0.05 - i * 0.012), 0.03, 0);
        slab.rotation.z = loose * 0.3;
      });
    }
  }

  return { object, update };
}
