import '@/shared/fonts.css';
import './style.css';
import { prefersReducedMotion } from '@/shared/motion';
import { autopilot } from './autopilot';
import { loadBest, saveBest } from './best';
import { Clock, createGame, EDGE, type GameEvent, MAX_HEARTS, MAX_SLICES, rollValue, step, type Steering } from './sim';
import { sounds, toggleSound } from './sound';
import { View } from './view';

type State = 'start' | 'playing' | 'paused' | 'over' | 'broken';

const find = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;
const canvas = find<HTMLCanvasElement>('view');
const screens = { start: find('start'), paused: find('paused'), over: find('over'), broken: find('broken') };
const firstButton = { start: 'play', paused: 'resume', over: 'again', broken: 'reload' } as const;

/** A belt that looks good behind the title, also where the demo comes to rest. */
const TITLE_SEED = 54;

let state: State = 'start';
let game = createGame(TITLE_SEED);
let clock = new Clock();
let view: View | null = null;
let best = loadBest();
/** The best score when this game began. Pausing saves the new one early. */
let toBeat = best;
let served = 0;
let longest = 0;
let plateHint = false;
let frame = 0;
let lastTime = 0;
/** 0 to 1: play picks up speed after a start or a pause, so nobody is thrown in. */
let easeIn = 0;
/** Seconds the last moments stay on screen before the result covers them. */
let ending = 0;
let slowFor = 0;
/** Seconds until the title's demo comes to rest. Motion nobody asked for has to end within 5 s. */
let demoLeft = 4;

// Steering

const held = new Set<string>();
const steering: Steering = { axis: 0, target: null };
const sideOf: Record<string, -1 | 1> = { ArrowLeft: -1, KeyA: -1, ArrowRight: 1, KeyD: 1 };

function readKeys() {
  steering.axis = [...held].reduce((sum, code) => sum + sideOf[code], 0);
}

function letGo() {
  held.clear();
  readKeys();
  steering.target = null;
}

window.addEventListener('keydown', (event) => {
  if (event.ctrlKey || event.metaKey || event.altKey) return;
  if (event.code === 'KeyP' || event.code === 'Escape') {
    if (event.repeat) return;
    if (state === 'playing') pause();
    else if (state === 'paused') resume();
  } else if (sideOf[event.code] && state === 'playing') {
    event.preventDefault();
    held.add(event.code);
    steering.target = null;
    readKeys();
  }
});
window.addEventListener('keyup', (event) => {
  held.delete(event.code);
  readKeys();
});
window.addEventListener('blur', letGo);

const onBelt = (x: number) => Math.max(-EDGE, Math.min(EDGE, x));
let finger: { id: number; x: number } | null = null;

canvas.addEventListener('pointerdown', (event) => {
  if (state !== 'playing' || event.pointerType === 'mouse' || finger) return;
  finger = { id: event.pointerId, x: event.clientX };
  steering.target = game.x;
});
canvas.addEventListener('pointermove', (event) => {
  if (state !== 'playing' || !view) return;
  const metres = (2 * view.reach) / window.innerWidth;
  if (event.pointerType === 'mouse') {
    steering.target = onBelt((event.clientX - window.innerWidth / 2) * metres);
  } else if (finger?.id === event.pointerId) {
    // A finger drags the dragon from wherever it lands, so the thumb never has to cover it.
    steering.target = onBelt((steering.target ?? game.x) + (event.clientX - finger.x) * metres * 1.35);
    finger.x = event.clientX;
  }
});
for (const type of ['pointerup', 'pointercancel'] as const) {
  canvas.addEventListener(type, (event) => {
    if (finger?.id === event.pointerId) finger = null;
  });
}

// Heads-up display

const heart = (lost: boolean) =>
  `<svg viewBox="0 0 24 24"${lost ? ' class="lost"' : ''}><path d="M12 20.5C5 15.5 2.5 12 2.5 8.5a4.8 4.8 0 0 1 9.5-1.5 4.8 4.8 0 0 1 9.5 1.5c0 3.5-2.5 7-9.5 12z"/></svg>`;

function showHud() {
  find('score').textContent = game.score.toLocaleString('en');
  const hearts = find('hearts');
  hearts.innerHTML = Array.from({ length: MAX_HEARTS }, (_, i) => heart(i >= game.hearts)).join('');
  hearts.setAttribute('aria-label', `${game.hearts} ${game.hearts === 1 ? 'heart' : 'hearts'} left`);
  const { length } = game.slices;
  const times = game.multiplier > 1 ? ` <b>x${game.multiplier}</b>` : '';
  find('roll').innerHTML =
    length === 0
      ? `Grab some sushi${times}`
      : `Roll ${length === MAX_SLICES ? 'full' : length} <span aria-hidden="true">·</span> worth <b>${(rollValue(length) * game.multiplier).toLocaleString('en')}</b>${times}`;
}

let toastTimer = 0;
function toast(text: string) {
  window.clearTimeout(toastTimer);
  find('toast').textContent = text;
  toastTimer = window.setTimeout(() => (find('toast').textContent = ''), 1800);
}

function pop(text: string, x: number, y: number, look: string) {
  const label = document.createElement('span');
  label.className = `pop ${look}`;
  label.textContent = text;
  find('pops').append(label);
  const at = (rise: number, scale: number) => `translate(${x}px, ${y - rise}px) translate(-50%, -50%) scale(${scale})`;
  const steps = prefersReducedMotion()
    ? [{ transform: at(0, 1) }, { transform: at(0, 1) }]
    : [
        { transform: at(0, 0.4), easing: 'ease-out' },
        { transform: at(26, 1.15), offset: 0.2 },
        { transform: at(34, 1), offset: 0.7 },
        { transform: at(64, 1), opacity: 0 },
      ];
  label.animate(steps, look === 'serve' ? 1200 : 750).onfinish = () => label.remove();
}

function react(event: GameEvent) {
  view?.show(event, game);
  switch (event.type) {
    case 'collect':
      longest = Math.max(longest, game.slices.length);
      sounds.collect(game.slices.length);
      break;
    case 'serve':
      served++;
      sounds.serve(event.slices.length);
      if (event.slices.length >= 4) toast(event.multiplier === 5 ? 'Best multiplier: x5' : `Great roll! Now x${event.multiplier}`);
      break;
    case 'close':
      sounds.close();
      break;
    case 'clip':
      sounds.clip();
      break;
    case 'hurt':
      sounds.hurt();
      slowFor = prefersReducedMotion() ? 0 : 0.35;
      break;
    case 'level':
      sounds.level();
      toast(event.level % 2 === 0 ? 'Night shift. Faster!' : 'New day. Faster!');
      break;
    case 'over':
      ending = prefersReducedMotion() ? 0 : 0.9;
  }
}

// Screens

function setState(next: State) {
  state = next;
  document.body.dataset.state = next;
  for (const [name, screen] of Object.entries(screens)) screen.hidden = name !== next;
  find('hud').hidden = next !== 'playing';
  for (const element of document.querySelectorAll('[data-best]')) element.textContent = best.toLocaleString('en');
  if (next === 'playing') canvas.focus({ preventScroll: true });
  else find(firstButton[next]).focus({ preventScroll: true });
}

function play() {
  // ?seed=7 repeats the same belt, handy for comparing scores with a friend.
  const seed = Number(new URLSearchParams(location.search).get('seed')) || Date.now();
  game = createGame(seed);
  served = longest = slowFor = 0;
  toBeat = best;
  plateHint = false;
  clock = new Clock();
  view?.reset();
  find('toast').textContent = '';
  resume();
}

function resume() {
  letGo();
  finger = null;
  easeIn = 0;
  showHud();
  setState('playing');
  wake();
}

function keepBest() {
  if (game.score <= best) return;
  best = game.score;
  saveBest(best);
}

function pause() {
  keepBest();
  setState('paused');
  sleep();
}

function finish() {
  keepBest();
  find('record').hidden = game.score <= toBeat;
  find('final').textContent = game.score.toLocaleString('en');
  find('summary').textContent = `${served} ${served === 1 ? 'plate' : 'plates'} served. Longest roll: ${longest}.`;
  setState('over');
  sleep();
}

function fail(text: string) {
  find('broken-text').textContent = text;
  setState('broken');
  sleep();
}

// Frames: only while something moves

const moving = () => !document.hidden && (state === 'playing' || (state === 'start' && demoLeft > 0 && !prefersReducedMotion()));

function wake() {
  if (frame || !view || !moving()) return;
  lastTime = performance.now();
  frame = requestAnimationFrame(tick);
}

function sleep() {
  cancelAnimationFrame(frame);
  frame = 0;
}

let sharpness = 1;
let slowFrames = 0;
/** Trades sharpness for speed on weak devices, once it has been slow for a while. */
function watchSpeed(seconds: number) {
  slowFrames = seconds > 0.03 ? slowFrames + 1 : Math.max(0, slowFrames - 2);
  if (slowFrames < 45 || sharpness < 0.6) return;
  slowFrames = 0;
  sharpness *= 0.75;
  view?.resize(sharpness);
}

function tick(now: number) {
  frame = 0;
  const seconds = Math.min(0.25, Math.max(0, (now - lastTime) / 1000));
  lastTime = now;
  watchSpeed(seconds); // before drawing, because resizing clears the canvas
  if (state === 'start') demo(seconds);
  else run(seconds);
  wakeNext();
}

function wakeNext() {
  if (moving()) frame = requestAnimationFrame(tick);
}

function demo(seconds: number) {
  demoLeft -= seconds;
  const pace = seconds * 0.55 * Math.min(1, Math.max(0, demoLeft / 1.5));
  const between = clock.advance(pace, () => step(game, autopilot(game)));
  for (const event of game.events.splice(0)) if (event.type !== 'close') view?.show(event, game);
  view?.draw(game, between, pace, 'title');
}

function run(seconds: number) {
  easeIn = Math.min(1, easeIn + seconds / 0.8);
  slowFor = Math.max(0, slowFor - seconds);
  const pace = seconds * easeIn * (slowFor > 0 || game.over ? 0.35 : 1);
  const between = clock.advance(pace, () => step(game, steering));

  const events = game.events.splice(0);
  events.forEach(react);
  if (events.length > 0) showHud();
  if (!plateHint && game.things.some((thing) => thing.kind === 'plate' && thing.at - game.distance < 24)) {
    plateHint = true;
    toast('Cross the plate to serve');
  }

  view?.draw(game, game.over ? 1 : between, pace, 'play');
  if (game.over && (ending -= seconds) <= 0) finish();
}

function redraw() {
  view?.resize(sharpness);
  if (state !== 'broken') view?.draw(game, 1, 0, state === 'start' ? 'title' : 'play');
}

// Start

find('play').addEventListener('click', play);
find('resume').addEventListener('click', resume);
find('pause').addEventListener('click', pause);
find('reload').addEventListener('click', () => location.reload());
for (const button of document.querySelectorAll('[data-restart]')) button.addEventListener('click', play);
for (const button of document.querySelectorAll('[data-sound]')) {
  button.addEventListener('click', () => {
    const on = toggleSound();
    for (const each of document.querySelectorAll('[data-sound]')) each.textContent = `Sound: ${on ? 'on' : 'off'}`;
  });
}

document.addEventListener('visibilitychange', () => {
  if (!document.hidden) wake();
  else if (state === 'playing') pause();
  else sleep();
});
window.addEventListener('resize', redraw);

let stateBeforeLoss: State = 'start';
canvas.addEventListener('webglcontextlost', (event) => {
  event.preventDefault(); // allows the browser to bring it back
  if (state === 'playing') pause();
  stateBeforeLoss = state;
  fail('The browser stopped the graphics for a moment. The game goes on as soon as they are back. If nothing happens, reload the page.');
});
canvas.addEventListener('webglcontextrestored', () => {
  setState(stateBeforeLoss);
  redraw();
  wake();
});

setState('start');
try {
  view = new View(canvas, pop);
} catch {
  fail('This game needs WebGL, and the browser could not start it. Try turning on hardware acceleration, or use another browser or device.');
}
if (view) {
  // Give the title a belt with something on it from the first frame.
  for (let i = 0; i < 700; i++) step(game, autopilot(game));
  game.events = [];
  redraw();
  wake();
}
