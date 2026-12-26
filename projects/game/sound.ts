// Every sound is generated. Nothing plays until the visitor turns sound on.
let context: AudioContext | null = null;
let on = false;

/** Returns whether sound is on now. */
export function toggleSound() {
  on = !on;
  if (on) {
    context ??= new AudioContext();
    void context.resume();
    tone(660, 0, 0.12);
  } else void context?.suspend();
  return on;
}

function tone(from: number, delay: number, length: number, type: OscillatorType = 'triangle', to = from, volume = 0.16) {
  if (!on || !context) return;
  const start = context.currentTime + delay;
  const oscillator = new OscillatorNode(context, { type, frequency: from });
  const gain = new GainNode(context, { gain: 0 });
  oscillator.frequency.setValueAtTime(from, start);
  oscillator.frequency.exponentialRampToValueAtTime(to, start + length);
  gain.gain.setValueAtTime(0, start);
  gain.gain.linearRampToValueAtTime(volume, start + 0.008);
  gain.gain.exponentialRampToValueAtTime(0.001, start + length);
  oscillator.connect(gain).connect(context.destination);
  oscillator.start(start);
  oscillator.stop(start + length);
}

// A five-note scale, so any run of notes sounds pleasant.
const note = (index: number) => 392 * 2 ** ((Math.floor(index / 5) * 12 + [0, 2, 4, 7, 9][index % 5]) / 12);

export const sounds = {
  collect: (slices: number) => tone(note(slices), 0, 0.16),
  serve: (slices: number) => {
    for (let i = 0; i <= Math.min(slices, 8); i++) tone(note(i + 2), i * 0.055, 0.22);
  },
  clip: () => tone(420, 0, 0.18, 'square', 150, 0.06),
  hurt: () => tone(200, 0, 0.35, 'sawtooth', 55, 0.12),
  close: () => tone(900, 0, 0.09, 'sine', 1500, 0.08),
  level: () => [0, 2, 5].forEach((step, i) => tone(note(step), i * 0.09, 0.2)),
};
