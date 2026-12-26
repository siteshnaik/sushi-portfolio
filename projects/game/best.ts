const KEY = 'dragon-roll-rush:best';

/** 0 when nothing is saved, the value is damaged, or the browser blocks storage. */
export function loadBest() {
  try {
    const value = Number(localStorage.getItem(KEY));
    return Number.isSafeInteger(value) && value > 0 ? value : 0;
  } catch {
    return 0;
  }
}

export function saveBest(score: number) {
  try {
    localStorage.setItem(KEY, String(score));
  } catch {
    // Blocked or full: the best score then lasts until the page closes.
  }
}
