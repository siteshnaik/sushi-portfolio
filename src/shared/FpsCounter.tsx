import { useFrame } from '@react-three/fiber';
import { useEffect, useRef } from 'react';

export const showFps = new URLSearchParams(location.search).has('fps');

/** Add ?fps to the URL to see frames per second, draw calls and triangles. */
export function FpsCounter() {
  const label = useRef<HTMLElement | null>(null);
  const frames = useRef(0);
  const since = useRef(performance.now());

  useEffect(() => {
    const el = document.createElement('output');
    el.style.cssText =
      'position:fixed;top:0;right:0;z-index:99;padding:4px 8px;background:#000;color:#fff;font:14px monospace';
    document.body.append(el);
    label.current = el;
    return () => el.remove();
  }, []);

  useFrame(({ gl }) => {
    frames.current++;
    const now = performance.now();
    const elapsed = now - since.current;
    if (elapsed < 1000 || !label.current) return;
    const { calls, triangles } = gl.info.render; // totals for the previous frame
    label.current.textContent = `${Math.round((frames.current * 1000) / elapsed)} fps | ${calls} calls | ${triangles} tris`;
    frames.current = 0;
    since.current = now;
  });
  return null;
}
