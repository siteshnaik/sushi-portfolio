import { tracks } from './pattern';

const AudioContextClass: typeof AudioContext | undefined =
  window.AudioContext ?? (window as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;

export const canPlay = AudioContextClass !== undefined;

/** The instruments, all generated. Call only from a click or key press. */
export function createKit() {
  const ctx = new AudioContextClass!();

  // voices -> compressor (stops clipping) -> volume -> speakers
  const input = ctx.createDynamicsCompressor();
  input.threshold.value = -14;
  input.knee.value = 12;
  input.ratio.value = 12;
  input.attack.value = 0.003;
  input.release.value = 0.2;
  const master = ctx.createGain();
  const analyser = ctx.createAnalyser();
  analyser.fftSize = 512;
  analyser.smoothingTimeConstant = 0.7;
  input.connect(master).connect(ctx.destination);
  input.connect(analyser); // before the volume, so it moves even when quiet

  const noise = ctx.createBuffer(1, ctx.sampleRate / 2, ctx.sampleRate);
  const samples = noise.getChannelData(0);
  for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;

  /** A gain that jumps to `peak` and fades out, then stops its source. */
  function hit(source: AudioScheduledSourceNode, time: number, peak: number, length: number, via?: AudioNode) {
    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, time);
    env.gain.exponentialRampToValueAtTime(peak, time + 0.004);
    env.gain.exponentialRampToValueAtTime(0.0001, time + length);
    if (via) source.connect(via).connect(env);
    else source.connect(env);
    env.connect(input);
    source.start(time);
    source.stop(time + length);
  }

  function tone(type: OscillatorType, frequency: number, time: number, peak: number, length: number) {
    const osc = ctx.createOscillator();
    osc.type = type;
    osc.frequency.setValueAtTime(frequency, time);
    hit(osc, time, peak, length);
    return osc;
  }

  function hiss(type: BiquadFilterType, frequency: number, time: number, peak: number, length: number) {
    const source = ctx.createBufferSource();
    source.buffer = noise;
    const filter = ctx.createBiquadFilter();
    filter.type = type;
    filter.frequency.value = frequency;
    hit(source, time, peak, length, filter);
  }

  const drums = {
    kick: (time: number) =>
      tone('sine', 150, time, 0.9, 0.35).frequency.exponentialRampToValueAtTime(45, time + 0.14),
    snare: (time: number) => {
      hiss('highpass', 1400, time, 0.45, 0.18);
      tone('triangle', 190, time, 0.35, 0.1);
    },
    hat: (time: number) => hiss('highpass', 7500, time, 0.25, 0.05),
    clap: (time: number) => {
      for (const delay of [0, 0.012, 0.024]) hiss('bandpass', 1300, time + delay, 0.5, 0.03);
      hiss('bandpass', 1300, time + 0.036, 0.6, 0.16);
    },
  };

  return {
    ctx,
    analyser,
    setVolume: (percent: number) => {
      master.gain.value = (percent / 100) ** 2; // closer to how loudness is heard
    },
    play(index: number, time: number) {
      const track = tracks[index];
      if ('note' in track) {
        tone('triangle', track.note, time, 0.28, 0.32);
        tone('sine', track.note * 2, time, 0.06, 0.18);
      } else drums[track.id](time);
    },
  };
}
