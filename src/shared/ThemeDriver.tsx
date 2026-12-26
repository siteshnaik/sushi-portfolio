import gsap from 'gsap';
import { useLayoutEffect, useRef } from 'react';
import { prefersReducedMotion } from './motion';
import { useSite } from './store';
import { nightMix, setNightMix } from './toon';

/** Blends every themed color when the time of day changes. */
export function ThemeDriver() {
  const time = useSite((s) => s.time);
  const first = useRef(true);

  useLayoutEffect(() => {
    const target = time === 'night' ? 1 : 0;
    if (first.current || prefersReducedMotion()) {
      first.current = false;
      setNightMix(target);
      return;
    }
    const mix = { value: nightMix.value };
    const tween = gsap.to(mix, {
      value: target,
      duration: 1.2,
      ease: 'sine.inOut',
      onUpdate: () => setNightMix(mix.value),
    });
    return () => void tween.kill();
  }, [time]);

  return null;
}
