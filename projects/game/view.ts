import {
  BackSide, BufferGeometry, CircleGeometry, Color, DirectionalLight, DynamicDrawUsage, Fog, HemisphereLight, InstancedMesh, type Material,
  Mesh, MeshBasicMaterial, MeshToonMaterial, Object3D, PerspectiveCamera, PlaneGeometry, Scene, ShaderMaterial,
  SphereGeometry, Vector3, WebGLRenderer,
} from 'three';
import { prefersReducedMotion } from '@/shared/motion';
import { food, theme } from '@/shared/palette';
import { glow, setNightMix, toon } from '@/shared/toon';
import * as models from './models';
import { type Filling, type Game, type GameEvent, SPACING, type Slice, thingX } from './sim';

export type Shot = 'title' | 'play';
type Pop = (text: string, x: number, y: number, look: 'small' | 'serve' | 'bad') => void;

interface Loose {
  position: Vector3;
  speed: Vector3;
  spin: number;
  age: number;
  color: Color;
}
interface Crumb {
  position: Vector3;
  speed: Vector3;
  age: number;
  life: number;
  size: number;
  color: Color;
}
interface Served {
  x: number;
  age: number;
  slices: { from: Vector3; color: Color }[];
}

const fillingColors: Record<Filling, Color> = {
  salmon: new Color(food.salmon),
  tuna: new Color(food.tuna),
  tamago: new Color(food.tamago),
};
const riceColor = new Color(food.rice);
const wasabiColor = new Color(food.wasabi);
const CRUMBS = 140;

const mix = (from: number, to: number, amount: number) => from + (to - from) * amount;
const clamp01 = (value: number) => Math.min(1, Math.max(0, value));
const pair = (key: 'skyTop' | 'skyHorizon') => theme[key].map((hex) => new Color(hex)) as [Color, Color];
const skyTop = pair('skyTop');
const skyHorizon = pair('skyHorizon');
// At night the warm side light stands for the lanterns, so the food keeps its appetizing colors.
const sunColors = [new Color('#FFF3D6'), new Color('#FFD9A6')];
const hazeColors = [new Color('#E4F6FF'), new Color('#A9CFE0')];
const waterColors = [new Color('#46A9BF'), new Color('#1D5468')];

// Drawn again every frame: start(), then add() once per copy.
class Copies {
  readonly mesh: InstancedMesh;

  constructor(scene: Scene, geometry: BufferGeometry, material: Material, max: number, colored = false) {
    this.mesh = new InstancedMesh(geometry, material, max);
    this.mesh.instanceMatrix.setUsage(DynamicDrawUsage);
    this.mesh.frustumCulled = false;
    if (colored) for (let i = 0; i < max; i++) this.mesh.setColorAt(i, riceColor);
    scene.add(this.mesh);
  }

  start() {
    this.mesh.count = 0;
  }

  add(at: Object3D, color?: Color) {
    if (this.mesh.count >= this.mesh.instanceMatrix.count) return;
    at.updateMatrix();
    this.mesh.setMatrixAt(this.mesh.count, at.matrix);
    if (color) this.mesh.setColorAt(this.mesh.count, color);
    this.mesh.count++;
  }

  finish() {
    this.mesh.visible = this.mesh.count > 0;
    this.mesh.instanceMatrix.needsUpdate = true;
    if (this.mesh.instanceColor) this.mesh.instanceColor.needsUpdate = true;
  }
}

export class View {
  private renderer: WebGLRenderer;
  private scene = new Scene();
  private camera = new PerspectiveCamera(45, 1, 0.1, 140);
  private paint = new MeshToonMaterial({ vertexColors: true, gradientMap: toon(food.rice).gradientMap });
  private sun = new DirectionalLight();
  private sky = new HemisphereLight('#E4F6FF', '#B9D6B0');
  private skyColors = { top: { value: new Color() }, horizon: { value: new Color() } };
  private water = new MeshBasicMaterial();
  private fog = new Fog('#fff', 30, 56);

  private head = new Mesh(models.head(), this.paint);
  private fin = new Mesh(models.tailFin(), this.paint);
  private steam = new Mesh(new SphereGeometry(0.95, 20, 14), new MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.35, depthWrite: false }));
  private street = new Mesh(models.street(), this.paint);
  private lights = new Mesh(models.lights(), glow('lantern'));
  private slats = new Mesh(models.slats(), this.paint);

  private slices = this.copies(models.slice(), 40);
  private toppings = this.copies(models.sliceFilling(), 40, true);
  private things = {
    salmon: this.copies(models.fillings.salmon(), 20),
    tuna: this.copies(models.fillings.tuna(), 20),
    tamago: this.copies(models.fillings.tamago(), 20),
    wasabi: this.copies(models.wasabi(), 40),
    bottle: this.copies(models.bottle(), 40),
    chopsticks: this.copies(models.chopsticks(), 12),
    plate: this.copies(models.plate(), 6),
  };
  private markers = this.copies(models.marker(), 4);
  private crumbMesh = this.copies(models.crumb(), CRUMBS, true);
  private shadows = new Copies(
    this.scene,
    new CircleGeometry(0.5, 18).rotateX(-Math.PI / 2),
    new MeshBasicMaterial({ color: '#0d3038', transparent: true, opacity: 0.28, depthWrite: false }),
    120,
  );
  private all = [this.slices, this.toppings, ...Object.values(this.things), this.markers, this.crumbMesh, this.shadows];

  private pen = new Object3D();
  private point = new Vector3();
  private look = new Vector3();
  private loose: Loose[] = [];
  private crumbs: Crumb[] = [];
  private served: Served[] = [];
  private time = 0;
  private night = 0;
  private shot: Shot | null = null;
  private swoop = 1; // 0 at the title shot, 1 at the play shot
  private shake = 0;
  private gulp = 9; // seconds since the last bite
  private joy = 9; // seconds since the last serving

  constructor(canvas: HTMLCanvasElement, private pop: Pop) {
    this.renderer = new WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    this.scene.fog = this.fog;

    const dome = new Mesh(
      new SphereGeometry(100, 24, 16),
      new ShaderMaterial({
        side: BackSide,
        depthWrite: false,
        uniforms: this.skyColors,
        vertexShader: 'varying float h; void main() { h = normalize(position).y; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
        fragmentShader:
          'uniform vec3 top; uniform vec3 horizon; varying float h; void main() { gl_FragColor = vec4(mix(horizon, top, smoothstep(0.02, 0.45, h)), 1.0);\n#include <colorspace_fragment>\n}',
      }),
    );
    const water = new Mesh(new PlaneGeometry(200, 200).rotateX(-Math.PI / 2), this.water);
    water.position.y = -1.05;
    const rails = new Mesh(models.rails(), this.paint);
    this.scene.add(dome, water, rails, this.sky, this.sun, this.head, this.fin, this.steam, this.street, this.lights, this.slats);
    this.resize();
  }

  private copies(geometry: BufferGeometry, max: number, colored = false) {
    return new Copies(this.scene, geometry, this.paint, max, colored);
  }

  resize(sharpness = 1) {
    const { innerWidth: width, innerHeight: height } = window;
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5) * sharpness);
    this.renderer.setSize(width, height, false);
    this.camera.aspect = width / height;
  }

  /** Half of the belt's width that fits on screen beside the head, in metres. */
  get reach() {
    this.point.set(0, 0.5, 0).applyMatrix4(this.camera.matrixWorldInverse);
    return -this.point.z * Math.tan((this.camera.fov * Math.PI) / 360) * this.camera.aspect;
  }

  /** Forgets everything that was flying around. */
  reset() {
    this.loose = [];
    this.crumbs = [];
    this.served = [];
    this.shake = 0;
    this.gulp = this.joy = 9;
  }

  private burst(count: number, x: number, y: number, z: number, color: Color, force = 1) {
    if (prefersReducedMotion()) return;
    for (let i = 0; i < count && this.crumbs.length < CRUMBS; i++) {
      const turn = Math.random() * Math.PI * 2;
      const push = (1.5 + Math.random() * 3) * force;
      this.crumbs.push({
        position: new Vector3(x, y, z),
        speed: new Vector3(Math.cos(turn) * push, 2 + Math.random() * 4 * force, Math.sin(turn) * push + 2),
        age: 0,
        life: 0.4 + Math.random() * 0.4,
        size: 0.6 + Math.random() * 0.9,
        color: i % 3 === 0 ? riceColor : color,
      });
    }
  }

  private scatter(slices: Slice[], firstIndex: number) {
    slices.forEach((slice, i) => {
      this.loose.push({
        position: new Vector3(slice.x, 0.5, (firstIndex + i + 1) * SPACING),
        speed: new Vector3((slice.x >= 0 ? 1 : -1) * (2.5 + Math.random() * 3), 4 + Math.random() * 3, 2 + Math.random() * 3),
        spin: 6 + Math.random() * 6,
        age: 0,
        color: fillingColors[slice.filling],
      });
    });
  }

  private label(text: string, x: number, y: number, z: number, look: 'small' | 'serve' | 'bad' = 'small') {
    this.point.set(x, y, z).project(this.camera);
    this.pop(text, ((this.point.x + 1) / 2) * window.innerWidth, ((1 - this.point.y) / 2) * window.innerHeight, look);
  }

  /** Reacts to what just happened in the rules. */
  show(event: GameEvent, game: Game) {
    switch (event.type) {
      case 'collect':
        this.gulp = 0;
        this.burst(7, event.x, 0.6, -0.3, fillingColors[event.filling], 0.8);
        this.label(`+${event.points}`, event.x, 1.5, -0.4);
        break;
      case 'serve':
        this.joy = 0;
        this.served.push({
          x: event.x,
          age: 0,
          slices: event.slices.map((slice, i) => ({ from: new Vector3(slice.x, 0.5, (i + 1) * SPACING), color: fillingColors[slice.filling] })),
        });
        this.burst(10 + event.slices.length * 3, event.x, 0.4, 0, fillingColors.tamago, 1.3);
        this.label(`+${event.points}`, event.x * 0.6, 2, -0.5, 'serve');
        break;
      case 'close':
        this.label(`Close! +${event.points}`, event.x, 1.9, -0.6);
        break;
      case 'clip':
        this.scatter(event.slices, event.index);
        this.burst(10, event.x, 0.6, event.index * SPACING, wasabiColor);
        this.label(`-${event.slices.length}`, event.x, 1.2, event.index * SPACING, 'bad');
        this.shake = 0.35;
        break;
      case 'hurt':
        this.scatter(event.slices, game.slices.length);
        this.burst(22, event.x, 0.7, -0.4, wasabiColor, 1.4);
        this.label('Ouch!', event.x, 1.8, -0.4, 'bad');
        this.shake = 1;
    }
  }

  private place(x: number, y: number, z: number, scale = 1) {
    this.pen.position.set(x, y, z);
    this.pen.rotation.set(0, 0, 0);
    this.pen.scale.setScalar(scale);
    return this.pen;
  }

  private shadow(x: number, z: number, width: number, depth = width) {
    this.place(x, 0.02, z).scale.set(width, 1, depth);
    this.shadows.add(this.pen);
  }

  private drawSlice(color: Color) {
    this.slices.add(this.pen);
    this.toppings.add(this.pen, color);
  }

  draw(game: Game, between: number, seconds: number, shot: Shot) {
    const still = prefersReducedMotion();
    this.time += seconds;
    this.gulp += seconds;
    this.joy += seconds;
    for (const copies of this.all) copies.start();

    const distance = mix(game.distanceBefore, game.distance, between);
    this.drawThings(game, distance);
    this.drawDragon(game, between, still);
    this.drawFlying(seconds);
    for (const copies of this.all) copies.finish();

    this.slats.position.z = distance % (models.SLAT * 2);
    this.street.position.z = this.lights.position.z = distance % models.BLOCK;
    this.setLight(game, seconds, still);
    this.setCamera(mix(game.xBefore, game.x, between), seconds, shot, still);
    this.renderer.render(this.scene, this.camera);
  }

  private drawThings(game: Game, distance: number) {
    for (const thing of game.things) {
      const z = distance - thing.at;
      if (thing.done && thing.kind !== 'wasabi' && thing.kind !== 'bottle' && thing.kind !== 'chopsticks') continue;
      const x = thingX(thing, distance);
      // Grow in at the far end and shrink away behind the player.
      const size = clamp01((z + 48) / 4) * clamp01((9 - z) / 1.5);
      const wave = this.time * 3 + thing.id;
      switch (thing.kind) {
        case 'plate':
          this.shadow(x, z, 2.3 * size);
          this.things.plate.add(this.place(x, 0.02, z, size));
          this.place(x, 1.45 + Math.sin(this.time * 5) * 0.14, z, size).rotation.y = this.time * 2;
          this.markers.add(this.pen);
          break;
        case 'wasabi':
        case 'bottle':
        case 'chopsticks': {
          this.shadow(x, z, 1.35 * size);
          this.place(x, 0, z, size);
          if (thing.done) this.pen.scale.y *= 0.45; // squashed by the dragon
          else if (thing.kind === 'wasabi') this.pen.scale.y *= 1 + Math.sin(wave * 1.6) * 0.06;
          else if (thing.kind === 'chopsticks') this.pen.rotation.z = (thing.x - x) * 0.25;
          this.things[thing.kind].add(this.pen);
          break;
        }
        default:
          this.shadow(x, z, 0.95 * size, 1.2 * size);
          this.place(x, 0.1 + Math.sin(wave) * 0.06, z, size * 1.05).rotation.set(0.25, Math.sin(wave * 0.6) * 0.5, 0);
          this.things[thing.kind].add(this.pen);
      }
    }
  }

  private drawDragon(game: Game, between: number, still: boolean) {
    const x = mix(game.xBefore, game.x, between);
    const bite = Math.max(0, 1 - this.gulp / 0.22);
    const hop = this.joy < 0.5 && !still ? Math.sin((this.joy / 0.5) * Math.PI) * 0.7 : 0;
    const bob = still ? 0 : Math.sin(this.time * 6) * 0.05;
    this.head.position.set(x, 0.64 + bob + hop, 0);
    this.head.rotation.set(hop * 0.3 - bite * 0.25, -game.drift * 0.055, -game.drift * 0.035);
    this.head.scale.set(1 + bite * 0.18, 1 - bite * 0.14, 1 + bite * 0.1);
    this.shadow(x, -0.1, 1.15 - hop * 0.4, 1.5 - hop * 0.4);

    let ahead = x;
    game.slices.forEach((slice, i) => {
      const sx = mix(slice.before, slice.x, between);
      const z = (i + 1) * SPACING;
      // Each bite travels down the body as a bulge.
      const bulge = Math.max(0, 1 - Math.abs(this.gulp * 28 - i - 2) / 1.6);
      const taper = 1.06 - i * 0.012;
      this.shadow(sx, z, 0.95, 0.62);
      this.place(sx, 0.48 + (still ? 0 : Math.sin(this.time * 7 - i * 0.75) * 0.045), z, taper * (1 + bulge * 0.28));
      this.pen.rotation.y = Math.atan2(sx - ahead, SPACING) * 0.8;
      this.drawSlice(fillingColors[slice.filling]);
      ahead = sx;
    });

    const last = game.slices.length * SPACING + 0.5;
    const before = game.slices.length > 0 ? ahead : x;
    this.fin.position.set(before, 0.5, last);
    this.fin.rotation.set(0.15, still ? 0 : Math.sin(this.time * 8) * 0.25, 0);

    this.steam.visible = game.safe > 0 && !game.over;
    this.steam.position.copy(this.head.position);
    this.steam.scale.setScalar(Math.min(1, game.safe * 3));
  }

  private drawFlying(seconds: number) {
    this.loose = this.loose.filter((piece) => (piece.age += seconds) < 1.2);
    for (const piece of this.loose) {
      piece.speed.y -= 16 * seconds;
      piece.position.addScaledVector(piece.speed, seconds);
      this.place(piece.position.x, piece.position.y, piece.position.z).rotation.set(piece.age * piece.spin, 0, piece.age * piece.spin * 0.6);
      this.drawSlice(piece.color);
    }

    // The plate stays beside the dragon while the slices hop on, then slides off to a guest.
    this.served = this.served.filter((plate) => (plate.age += seconds) < 1.5);
    for (const { x, age, slices } of this.served) {
      const side = x >= 0 ? 1 : -1;
      const leave = clamp01((age - 0.75) / 0.6) ** 2;
      const px = mix(x, side * 1.85, clamp01(age / 0.4)) + side * leave * 9;
      const py = 0.3 + Math.sin(clamp01(age / 0.3) * Math.PI) * 0.25;
      this.things.plate.add(this.place(px, py, 0.4, 1 + Math.sin(clamp01(age / 0.25) * Math.PI) * 0.12));
      slices.forEach(({ from, color }, i) => {
        const t = clamp01((age - i * 0.025) / 0.32);
        const turn = i * 2.4;
        const layer = Math.floor(i / 5);
        const spread = 0.55 - layer * 0.12;
        this.place(
          mix(from.x, px + Math.cos(turn) * spread, t),
          mix(from.y, py + 0.3 + layer * 0.36, t) + Math.sin(t * Math.PI) * 1.6,
          mix(from.z, 0.4 + Math.sin(turn) * spread, t),
          mix(1, 0.8, t),
        ).rotation.x = (t * Math.PI) / 2;
        this.drawSlice(color);
      });
    }

    this.crumbs = this.crumbs.filter((crumb) => (crumb.age += seconds) < crumb.life);
    for (const crumb of this.crumbs) {
      crumb.speed.y -= 14 * seconds;
      crumb.position.addScaledVector(crumb.speed, seconds);
      this.crumbMesh.add(this.place(crumb.position.x, Math.max(0.05, crumb.position.y), crumb.position.z, crumb.size * (1 - crumb.age / crumb.life)), crumb.color);
    }
  }

  /** Every second level is played by lantern light. */
  private setLight(game: Game, seconds: number, still: boolean) {
    const target = game.level % 2 === 0 ? 1 : 0;
    this.night = still ? target : mix(this.night, target, Math.min(1, seconds * 1.2));
    setNightMix(this.night);
    this.skyColors.top.value.lerpColors(skyTop[0], skyTop[1], this.night);
    this.skyColors.horizon.value.lerpColors(skyHorizon[0], skyHorizon[1], this.night);
    this.fog.color.copy(this.skyColors.horizon.value);
    this.water.color.lerpColors(waterColors[0], waterColors[1], this.night);
    this.sky.color.lerpColors(hazeColors[0], hazeColors[1], this.night);
    this.sky.intensity = mix(1.5, 1.15, this.night);
    this.sun.intensity = mix(2.1, 1.7, this.night);
    this.sun.color.lerpColors(sunColors[0], sunColors[1], this.night);
    this.sun.position.set(mix(5, -5, this.night), 8, 5);
  }

  private setCamera(x: number, seconds: number, shot: Shot, still: boolean) {
    if (this.shot === null || still) this.swoop = shot === 'play' ? 1 : 0;
    this.shot = shot;
    this.swoop = clamp01(this.swoop + (shot === 'play' ? seconds : -seconds) / 0.9);
    const t = this.swoop * this.swoop * (3 - 2 * this.swoop);

    const { camera, look } = this;
    const narrow = clamp01((1.5 - camera.aspect) / 1); // 0 on a wide screen, 1 on a phone
    const sway = still ? 0 : Math.sin(this.time * 0.35) * 0.4;
    camera.position.set(
      mix(mix(2.1, 1.9, narrow) + sway + x * 0.15, x * 0.12, t),
      mix(mix(3, 4.6, narrow), mix(7.2, 8.8, narrow), t),
      mix(mix(-5.4, -7, narrow), mix(9.4, 9.8, narrow), t),
    );
    look.set(mix(mix(1.7, 0, narrow) + x * 0.9, x * 0.12, t), mix(mix(0.3, -2.4, narrow), 0, t), mix(1, mix(-3.6, -3.8, narrow), t));
    camera.fov = mix(mix(42, 50, narrow), mix(46, 60, narrow), t);

    this.shake = Math.max(0, this.shake - seconds * 2.6);
    if (!still) {
      camera.position.x += Math.sin(this.time * 71) * this.shake * 0.16;
      camera.position.y += Math.sin(this.time * 83) * this.shake * 0.12;
    }
    camera.lookAt(look);
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
  }
}
