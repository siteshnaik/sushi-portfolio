import { expect, type Page, test } from '@playwright/test';

const URL = '/projects/beats/index.html';
let errors: string[] = [];

test.beforeEach(({ page }) => {
  errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
});
test.afterEach(() => expect(errors).toEqual([]));

/** Counts how many audio contexts the page makes. */
const countContexts = (page: Page) =>
  page.addInitScript(() => {
    const w = window as unknown as { contexts: number; AudioContext: typeof AudioContext };
    w.contexts = 0;
    w.AudioContext = class extends w.AudioContext {
      constructor() {
        super();
        w.contexts++;
      }
    };
  });
const contexts = (page: Page) => page.evaluate(() => (window as unknown as { contexts: number }).contexts);

const cell = (page: Page, name: string) => page.getByRole('button', { name, exact: true });
const button = cell;

test('plays only after a click, highlights the step and stops', async ({ page }) => {
  await countContexts(page);
  await page.goto(URL);
  await expect(page.getByRole('heading', { name: 'Beat Maker' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Back to restaurant' })).toHaveAttribute(
    'href',
    '../../index.html#/project/beats',
  );
  expect(await contexts(page)).toBe(0);

  await button(page, 'Play').click();
  expect(await contexts(page)).toBe(1);
  const now = page.locator('.cell[data-now]');
  await expect(now).toHaveCount(9);
  const first = await now.first().getAttribute('data-step');
  await expect.poll(() => now.first().getAttribute('data-step')).not.toBe(first);
  await page.screenshot({ path: 'screenshots/beats-playing.png' });

  await button(page, 'Stop').click();
  await expect(now).toHaveCount(0);
  await expect(button(page, 'Play')).toBeVisible();
  expect(await contexts(page)).toBe(1);
});

test('rests the audio after Stop, but not if Play was pressed again', async ({ page }) => {
  await page.addInitScript(() => {
    const w = window as unknown as { audio: AudioContext; AudioContext: typeof AudioContext };
    w.AudioContext = class extends w.AudioContext {
      constructor() {
        super();
        w.audio = this;
      }
    };
  });
  const state = () => page.evaluate(() => (window as unknown as { audio: AudioContext }).audio.state);
  await page.goto(URL);
  await button(page, 'Play').click();
  await button(page, 'Stop').click();
  await button(page, 'Play').click();
  await page.waitForTimeout(1500);
  expect(await state()).toBe('running');
  await button(page, 'Stop').click();
  await expect.poll(state).toBe('suspended');
  // hearing a cell wakes it for a moment
  await cell(page, 'Clap, step 1').click();
  await expect.poll(state).toBe('running');
  await expect.poll(state).toBe('suspended');
});

test('a swipe that scrolls from a slider leaves its value alone', async ({ page }) => {
  await page.goto(URL);
  for (const name of ['Tempo', 'Volume']) {
    const slider = page.getByRole('slider', { name });
    const before = await slider.inputValue();
    await slider.dispatchEvent('pointerdown');
    await slider.fill('73');
    await slider.dispatchEvent('pointercancel');
    await expect(slider).toHaveValue(before);
  }
});

test('phone messages stay in view at the grid', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(URL);
  await cell(page, 'Melody C, step 16').scrollIntoViewIfNeeded();
  await button(page, 'Clear').click();
  await expect(page.getByRole('status')).toHaveText('Pattern cleared.');
  await expect(page.getByRole('status')).toBeInViewport();
});

test('grid and sliders are big enough to tap', async ({ page }) => {
  for (const [width, height] of [
    [1280, 720],
    [844, 390],
    [390, 844],
  ]) {
    await page.setViewportSize({ width, height });
    await page.goto(URL);
    const box = (await cell(page, 'Kick, step 1').boundingBox())!;
    expect(box.height).toBeGreaterThanOrEqual(44);
    expect(box.width).toBeGreaterThanOrEqual(width === 844 ? 36 : 44);
    expect((await page.getByRole('slider', { name: 'Tempo' }).boundingBox())!.height).toBeGreaterThanOrEqual(44);
    if (height === 720) {
      const tray = (await page.locator('.tray').boundingBox())!;
      expect(tray.y + tray.height).toBeLessThanOrEqual(height);
    }
  }
});

test('stops when the tab is hidden', async ({ page }) => {
  await page.goto(URL);
  await button(page, 'Play').click();
  await expect(page.locator('.cell[data-now]')).toHaveCount(9);
  await page.evaluate(() => {
    Object.defineProperty(document, 'hidden', { value: true, configurable: true });
    document.dispatchEvent(new Event('visibilitychange'));
  });
  await expect(button(page, 'Play')).toBeVisible();
  await expect(page.getByRole('status')).toContainText('tab was hidden');
});

test('grid works from the keyboard and Space does not start playing', async ({ page }) => {
  await page.goto(URL);
  await button(page, 'Clear').click();
  await expect(page.locator('.cell[tabindex="0"]')).toHaveCount(1);
  await cell(page, 'Kick, step 1').focus();
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('ArrowDown');
  await expect(cell(page, 'Snare, step 3')).toBeFocused();
  await page.keyboard.press('Space');
  await expect(cell(page, 'Snare, step 3')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('main')).toHaveAttribute('data-playing', 'false');
  await page.keyboard.press('Space');
  await expect(cell(page, 'Snare, step 3')).toHaveAttribute('aria-pressed', 'false');

  await page.keyboard.press('End');
  await expect(cell(page, 'Snare, step 16')).toBeFocused();
  await page.keyboard.press('ArrowRight');
  await expect(cell(page, 'Snare, step 1')).toBeFocused();
  // one tab stop: Tab leaves the grid, Shift+Tab returns to the same cell
  await page.keyboard.press('Shift+Tab');
  await expect(page.locator('.cell:focus')).toHaveCount(0);
  await page.keyboard.press('Tab');
  await expect(cell(page, 'Snare, step 1')).toBeFocused();
});

test('clear, undo, presets and saving', async ({ page }) => {
  await page.goto(URL);
  const on = page.locator('.cell[aria-pressed="true"]');
  const start = await on.count();
  expect(start).toBeGreaterThan(0);

  await button(page, 'Clear').click();
  await expect(on).toHaveCount(0);
  await button(page, 'Undo').click();
  await expect(on).toHaveCount(start);

  await button(page, 'Harbour house').click();
  await expect(page.getByRole('slider', { name: 'Tempo' })).toHaveValue('122');
  await cell(page, 'Clap, step 1').click();
  await page.getByRole('slider', { name: 'Volume' }).fill('35');
  await page.getByRole('slider', { name: 'Tempo' }).fill('90');

  await page.reload();
  await expect(cell(page, 'Clap, step 1')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByRole('slider', { name: 'Tempo' })).toHaveValue('90');
  await expect(page.getByRole('slider', { name: 'Volume' })).toHaveValue('35');
});

test('corrupt and blocked storage do not break it', async ({ page }) => {
  await page.addInitScript(() => {
    Storage.prototype.getItem = () => '{broken';
    Storage.prototype.setItem = () => {
      throw new DOMException('blocked', 'SecurityError');
    };
  });
  await page.goto(URL);
  await expect(page.getByRole('status')).toContainText('blocking storage');
  await cell(page, 'Clap, step 2').click();
  await expect(cell(page, 'Clap, step 2')).toHaveAttribute('aria-pressed', 'true');
});

test('says so when the browser has no audio', async ({ page }) => {
  await page.addInitScript(() => {
    Object.assign(window, { AudioContext: undefined, webkitAudioContext: undefined });
  });
  await page.goto(URL);
  await expect(page.getByRole('status')).toContainText('cannot make sound');
  await expect(button(page, 'Play')).toBeDisabled();
  await cell(page, 'Clap, step 2').click();
  await expect(cell(page, 'Clap, step 2')).toHaveAttribute('aria-pressed', 'true');
});

test('reduced motion keeps the visualizer still', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto(URL);
  const canvas = page.getByRole('img', { name: 'Sound visualizer' });
  const picture = () => canvas.evaluate((el: HTMLCanvasElement) => el.toDataURL());
  await expect(canvas).toBeVisible();
  const still = await picture();
  await button(page, 'Play').click();
  const now = page.locator('.cell[data-now]').first();
  await expect(now).toBeVisible();
  const first = await now.getAttribute('data-step');
  await expect.poll(() => now.getAttribute('data-step')).not.toBe(first);
  expect(await picture()).toBe(still);
});

test('fits a 360px phone', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await page.goto(URL);
  await expect(cell(page, 'Kick, step 16')).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(360);
  const box = (await cell(page, 'Kick, step 1').boundingBox())!;
  expect(box.width).toBeGreaterThanOrEqual(36);
  expect(box.height).toBeGreaterThanOrEqual(44);
  await page.screenshot({ path: 'screenshots/beats-phone-360.png', fullPage: true });
  // Play stays reachable at the bottom of the pattern
  await cell(page, 'Melody C, step 16').scrollIntoViewIfNeeded();
  await expect(button(page, 'Play')).toBeInViewport();
});
