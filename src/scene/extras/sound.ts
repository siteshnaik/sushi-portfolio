import { useSite } from '@/shared/store';
import { type Cue, extrasCue, siteCue } from './cues';
import { useExtras } from './state';

const VOLUME = 0.35;

/** All sounds are generated, so there are no files to load. */
function createSynth() {
  const ctx = new AudioContext();
  const out = ctx.createGain();
  out.gain.value = VOLUME;
  out.connect(ctx.destination);

  /** Rises fast to `peak`, then fades out. */
  const envelope = (start: number, length: number, peak: number, attack = 0.008) => {
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(peak, start + attack);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + length);
    gain.connect(out);
    return gain;
  };

  /** One note that may glide through several pitches. */
  const note = (pitches: number[], after: number, length: number, peak: number, type: OscillatorType = 'sine', attack?: number) => {
    const start = ctx.currentTime + 0.01 + after;
    const osc = ctx.createOscillator();
    osc.type = type;
    osc.frequency.setValueAtTime(pitches[0], start);
    pitches.slice(1).forEach((pitch, i) => osc.frequency.exponentialRampToValueAtTime(pitch, start + (length * (i + 1)) / (pitches.length - 1)));
    osc.connect(envelope(start, length, peak, attack));
    osc.start(start);
    osc.stop(start + length);
  };

  /** Filtered noise, for cloth. */
  const swish = (from: number, to: number, after: number, length: number, peak: number) => {
    const start = ctx.currentTime + 0.01 + after;
    const buffer = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * length), ctx.sampleRate);
    const samples = buffer.getChannelData(0);
    for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(from, start);
    filter.frequency.exponentialRampToValueAtTime(to, start + length);
    source.connect(filter).connect(envelope(start, length, peak, length * 0.4));
    source.start(start);
  };

  const cues: Record<Cue, () => void> = {
    hello: () => [523, 784].forEach((pitch, i) => note([pitch], i * 0.11, 0.35, 0.25)),
    bell: () => {
      // the uneven overtones are what makes it sound like metal
      note([1568], 0, 1.8, 0.35);
      note([1568 * 2.76], 0, 0.7, 0.12);
      note([1568 * 5.4], 0, 0.25, 0.05);
    },
    enter: () => {
      swish(500, 1800, 0, 0.55, 0.5);
      swish(900, 400, 0.4, 0.5, 0.3);
      [392, 523].forEach((pitch, i) => note([pitch], 0.7 + i * 0.13, 0.7, 0.16));
    },
    served: () => {
      note([180, 90], 0, 0.14, 0.5, 'triangle'); // the plate lands
      [523, 659, 784, 1047].forEach((pitch, i) => note([pitch], 0.12 + i * 0.075, 0.6, 0.18));
    },
    lift: () => note([440, 740], 0, 0.22, 0.25, 'triangle'),
    putBack: () => note([620, 390], 0, 0.18, 0.2, 'triangle'),
    cat: () => {
      note([540, 880, 760, 500], 0, 0.42, 0.13, 'triangle', 0.07);
      note([1080, 1760, 1520, 1000], 0, 0.42, 0.04, 'sine', 0.07);
    },
    coins: () => {
      for (let i = 0; i < 9; i++) note([[1319, 1568, 1760, 2093][i % 4] * (i > 4 ? 1.5 : 1)], i * 0.085, 0.3, 0.12);
      note([540, 960, 1080], 0.8, 0.5, 0.12, 'triangle', 0.07);
    },
    tap: () => note([330, 220], 0, 0.07, 0.3, 'triangle'),
  };
  return { ctx, play: (cue: Cue) => cues[cue]() };
}

/** Plays a sound for what happens on the site. Nothing is created until the visitor turns sound on. */
export function startSound() {
  let synth: ReturnType<typeof createSynth> | null = null;

  const settle = () => {
    if (useSite.getState().sound && !document.hidden) void synth?.ctx.resume();
    else void synth?.ctx.suspend();
  };
  const play = (cue: Cue | null) => {
    if (cue && !document.hidden && useSite.getState().sound) synth?.play(cue);
  };

  const stops = [
    useSite.subscribe((now, before) => {
      if (now.sound !== before.sound) {
        if (now.sound) synth ??= createSynth();
        settle();
      }
      play(siteCue(now, before));
    }),
    useExtras.subscribe((now, before) => play(extrasCue(now, before))),
  ];
  document.addEventListener('visibilitychange', settle);
  return () => {
    for (const stop of stops) stop();
    document.removeEventListener('visibilitychange', settle);
    void synth?.ctx.close();
  };
}
