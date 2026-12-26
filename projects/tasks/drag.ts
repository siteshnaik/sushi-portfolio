interface Handlers {
  start: () => void;
  move: (x: number, y: number) => void;
  drop: () => void;
  cancel: () => void;
}

const SLOP = 5; // px of movement before a press becomes a drag
const EDGE = 72; // px from the top or bottom where the page scrolls by itself

/**
 * Follows one mouse, pen or finger press from a drag handle. Listens on the window, so it
 * does not matter what happens to the element that was pressed. Returns a way to give up.
 */
export function trackPointer(down: { pointerId: number; clientX: number; clientY: number }, on: Handlers) {
  let { clientX: x, clientY: y } = down;
  let dragging = false;
  let frame = 0;
  const listeners = new AbortController();

  const finish = (end: () => void) => {
    listeners.abort();
    cancelAnimationFrame(frame);
    if (dragging) end();
  };
  const scroll = () => {
    const past = y < EDGE ? y - EDGE : Math.max(0, y - (window.innerHeight - EDGE));
    if (past) {
      window.scrollBy(0, past / 4);
      on.move(x, y);
    }
    frame = requestAnimationFrame(scroll);
  };
  const listen = <K extends keyof WindowEventMap>(type: K, handle: (e: WindowEventMap[K]) => void) =>
    window.addEventListener(type, handle, { signal: listeners.signal });

  listen('pointermove', (e) => {
    if (e.pointerId !== down.pointerId) return;
    if (!e.buttons) return finish(on.cancel); // the release happened where we could not see it
    x = e.clientX;
    y = e.clientY;
    if (!dragging) {
      if (Math.hypot(x - down.clientX, y - down.clientY) < SLOP) return;
      dragging = true;
      on.start();
      frame = requestAnimationFrame(scroll);
    }
    on.move(x, y);
  });
  listen('pointerup', (e) => e.pointerId === down.pointerId && finish(on.drop));
  listen('pointercancel', (e) => e.pointerId === down.pointerId && finish(on.cancel));
  listen('blur', () => finish(on.cancel));
  listen('keydown', (e) => e.key === 'Escape' && finish(on.cancel));

  return () => finish(on.cancel);
}
