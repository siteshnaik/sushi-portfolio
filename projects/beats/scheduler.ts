export const STEPS = 16;
export const LOOK_AHEAD = 0.12;
/** A step this late (seconds) is dropped, not played in a rush. */
const TOO_LATE = 0.1;

export const stepDuration = (tempo: number) => 60 / tempo / 4;

interface Options {
  /** The audio clock, in seconds. */
  now: () => number;
  /** Beats per minute, read for every step so changes apply while playing. */
  tempo: () => number;
  onStep: (step: number, time: number) => void;
}

/** Books notes slightly ahead on the audio clock. Call `tick` from a short timer. */
export function createScheduler({ now, tempo, onStep }: Options) {
  let step = 0;
  let time = now() + 0.05;

  return function tick() {
    const late = now() - time;
    if (late > TOO_LATE) {
      // The timer slept. Jump ahead, staying on the grid.
      const length = stepDuration(tempo());
      const missed = Math.ceil(late / length);
      step = (step + missed) % STEPS;
      time += missed * length;
    }
    while (time < now() + LOOK_AHEAD) {
      onStep(step, time);
      time += stepDuration(tempo());
      step = (step + 1) % STEPS;
    }
  };
}
