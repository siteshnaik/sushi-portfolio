import { type RefObject, useCallback, useEffect, useRef, useState } from 'react';
import { prefersReducedMotion } from '@/shared/motion';
import { canPlay, createKit } from './audio';
import type { Beat } from './pattern';
import { createScheduler } from './scheduler';
import { draw } from './visualizer';

type Kit = ReturnType<typeof createKit>;

interface Options {
  beat: RefObject<Beat>;
  volume: number;
  board: RefObject<HTMLElement | null>;
  canvas: RefObject<HTMLCanvasElement | null>;
  onMessage: (text: string) => void;
}

const NO_SOUND = 'This browser cannot make sound. You can still build a pattern.';

/** Playback: the audio kit, the note timer and the moving highlight. */
export function usePlayer({ beat, volume, board, canvas, onMessage }: Options) {
  const [playing, setPlaying] = useState(false);
  const [broken, setBroken] = useState(!canPlay);
  const kit = useRef<Kit>(null);
  const halt = useRef<() => void>(null);
  const level = useRef(volume);
  const rest = useRef<ReturnType<typeof setTimeout>>(undefined);

  useEffect(() => {
    level.current = volume;
    kit.current?.setVolume(volume);
  }, [volume]);

  /** Suspends the audio once the last sounds have rung out. */
  const doze = useCallback(() => {
    clearTimeout(rest.current);
    rest.current = setTimeout(() => {
      if (!halt.current) void kit.current?.ctx.suspend();
    }, 800);
  }, []);

  /** Creates or wakes the audio. Only ever called from a click or key press. */
  const wake = useCallback(async () => {
    clearTimeout(rest.current);
    try {
      if (!kit.current) {
        kit.current = createKit();
        kit.current.setVolume(level.current);
      }
      await kit.current.ctx.resume(); // even if 'running': a suspend may be on its way
      return kit.current;
    } catch {
      setBroken(true);
      return null;
    }
  }, []);

  const stop = useCallback(() => {
    halt.current?.();
    halt.current = null;
    setPlaying(false);
    doze();
  }, [doze]);

  const start = useCallback(async () => {
    if (halt.current) return;
    let cancelled = false;
    halt.current = () => (cancelled = true); // a second press while the audio wakes
    setPlaying(true);
    const ready = await wake();
    if (cancelled) return;
    if (!ready) return stop();

    const { ctx, analyser, play } = ready;
    const booked: { step: number; time: number }[] = [];
    const tick = createScheduler({
      now: () => ctx.currentTime,
      tempo: () => beat.current.tempo,
      onStep: (step, time) => {
        beat.current.grid.forEach((row, track) => row[step] && play(track, time));
        booked.push({ step, time });
      },
    });
    const levels = new Uint8Array(analyser.frequencyBinCount);
    const cells: Element[][] = [];
    board.current!.querySelectorAll('[data-step]').forEach((cell) => {
      (cells[Number(cell.getAttribute('data-step'))] ??= []).push(cell);
    });
    let lit = -1;
    const light = (step: number) => {
      cells[lit]?.forEach((cell) => cell.removeAttribute('data-now'));
      cells[step]?.forEach((cell) => cell.setAttribute('data-now', ''));
      lit = step;
    };
    let frame = 0;
    const paint = () => {
      let step = lit;
      while (booked.length && booked[0].time <= ctx.currentTime) step = booked.shift()!.step;
      if (step !== lit) light(step);
      if (!prefersReducedMotion() && canvas.current) {
        analyser.getByteFrequencyData(levels);
        draw(canvas.current, levels);
      }
      frame = requestAnimationFrame(paint);
    };
    tick();
    const timer = setInterval(tick, 25);
    paint();

    halt.current = () => {
      clearInterval(timer);
      cancelAnimationFrame(frame);
      light(-1);
      if (canvas.current) draw(canvas.current);
    };
  }, [beat, board, canvas, stop, wake]);

  /** Hear a cell as it is switched on. */
  const audition = useCallback(
    async (track: number) => {
      if (halt.current || broken) return;
      const ready = await wake();
      ready?.play(track, ready.ctx.currentTime + 0.01);
      doze();
    },
    [broken, doze, wake],
  );

  useEffect(() => {
    const hidden = () => {
      if (!document.hidden || !halt.current) return;
      stop();
      onMessage('Stopped while the tab was hidden. Press Play to carry on.');
    };
    document.addEventListener('visibilitychange', hidden);
    return () => {
      document.removeEventListener('visibilitychange', hidden);
      stop();
    };
  }, [onMessage, stop]);

  useEffect(() => {
    const el = canvas.current!;
    const observer = new ResizeObserver(() => draw(el));
    observer.observe(el);
    return () => observer.disconnect();
  }, [canvas]);

  return { playing, broken, message: broken ? NO_SOUND : '', start, stop, audition };
}
