import { expect, type Page, test as base } from '@playwright/test';

const url = '/projects/game/index.html';
// The first sushi of these belts can only be reached on one side, so they show whether steering works.
const RIGHT = `${url}?seed=44`;
const LEFT = `${url}?seed=56`;
// Without steering this belt scores a little and ends after about ten seconds.
const SHORT = `${url}?seed=14`;

const test = base.extend<{ errors: string[] }>({
  errors: [
    async ({ page }, use) => {
      const errors: string[] = [];
      page.on('pageerror', (e) => errors.push(e.message));
      page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
      await use(errors);
      expect(errors).toEqual([]);
    },
    { auto: true },
  ],
});

const state = (page: Page, name: string) => expect(page.locator('body')).toHaveAttribute('data-state', name, { timeout: 45_000 });
const play = (page: Page) => page.getByRole('button', { name: 'Play', exact: true }).click();
const grabbed = (page: Page) => expect(page.locator('#roll')).toContainText('worth');

/** Counts draw calls and finished frames from outside the game. */
async function countDraws(page: Page) {
  await page.addInitScript(() => {
    const seen = { calls: 0, most: 0, frames: 0 };
    Object.assign(window, { seen });
    const gl = WebGL2RenderingContext.prototype;
    for (const name of ['drawArrays', 'drawElements', 'drawArraysInstanced', 'drawElementsInstanced'] as const) {
      const original = gl[name] as (...args: number[]) => void;
      Object.assign(gl, {
        [name](...args: number[]) {
          if (seen.calls++ === 0) {
            queueMicrotask(() => {
              seen.frames++;
              seen.most = Math.max(seen.most, seen.calls);
              seen.calls = 0;
            });
          }
          original.apply(this, args);
        },
      });
    }
  });
  return () => page.evaluate(() => ({ ...(window as unknown as { seen: { most: number; frames: number } }).seen }));
}

/** Waits for some screen refreshes and expects that none of them drew anything. */
async function expectNoFrames(page: Page, count: () => Promise<{ frames: number }>) {
  const { frames } = await count();
  await page.evaluate(async () => {
    for (let i = 0; i < 20; i++) await new Promise(requestAnimationFrame);
  });
  expect((await count()).frames).toBe(frames);
}

test('shows the controls first and links back to the restaurant', async ({ page }) => {
  await page.goto(url);
  const start = page.getByRole('region', { name: 'Dragon Roll Rush' });
  await expect(start).toBeVisible();
  for (const text of ['Keyboard', 'Mouse', 'Touch', 'Pause', 'Best score: 0', 'Sound: off']) await expect(start).toContainText(text);
  await expect(page.getByRole('link', { name: 'Back to restaurant' })).toHaveAttribute('href', '../../index.html#/project/game');
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: 'screenshots/game-start.png' });
  await page.getByRole('button', { name: 'Sound: off' }).click();
  await expect(page.getByRole('button', { name: 'Sound: on' })).toBeVisible();
});

test('a full game by keyboard: play, lose, keep the best score, play again', async ({ page }) => {
  await page.goto(SHORT);
  await expect(page.getByRole('button', { name: 'Play', exact: true })).toBeFocused();
  await page.keyboard.press('Enter');
  await state(page, 'playing');
  await expect(page.getByRole('img', { name: '3 hearts left' })).toBeVisible();
  await state(page, 'over');
  await expect(page.getByText('New best score!')).toBeVisible();
  const score = await page.locator('#final').innerText();
  expect(Number(score)).toBeGreaterThan(0);
  await page.screenshot({ path: 'screenshots/game-over.png' });

  const again = page.getByRole('button', { name: 'Play again' });
  await expect(again).toBeFocused();
  await expect(again).toHaveAccessibleDescription(new RegExp(`^Score ${score} .+ served\\. Longest roll: \\d+\\.$`));
  await page.keyboard.press('Enter');
  await state(page, 'playing');
  await expect(page.locator('#score')).toHaveText('0');
  await expect(page.getByRole('img', { name: '3 hearts left' })).toBeVisible();

  await page.reload();
  await expect(page.locator('#start [data-best]')).toHaveText(score);
});

test('pausing saves the best score, and the end still calls it new', async ({ page }) => {
  await page.goto(SHORT);
  await play(page);
  const score = page.locator('#score');
  await expect(score).not.toHaveText('0');
  await page.keyboard.press('p');
  await state(page, 'paused');
  await page.getByRole('button', { name: 'Resume' }).click();
  await state(page, 'over');
  await expect(page.getByText('New best score!')).toBeVisible();

  await page.evaluate(() => localStorage.clear());
  await page.reload();
  await play(page);
  await expect(score).not.toHaveText('0');
  await page.keyboard.press('p');
  await page.getByRole('button', { name: 'Start over' }).click();
  await state(page, 'playing');
  await page.reload();
  await expect(page.locator('#start [data-best]')).not.toHaveText('0');
});

test('arrow keys steer', async ({ page }) => {
  await page.goto(RIGHT);
  await play(page);
  await page.keyboard.down('ArrowRight');
  await grabbed(page);
});

test('A and D steer', async ({ page }) => {
  await page.goto(LEFT);
  await play(page);
  await page.keyboard.down('a');
  await grabbed(page);
});

test('the mouse steers', async ({ page }) => {
  await page.goto(LEFT);
  await play(page);
  await page.mouse.move(500, 500);
  await page.mouse.move(120, 500);
  await grabbed(page);
  await page.screenshot({ path: 'screenshots/game-play.png' });
});

test.describe('on a phone', () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true });

  test('one thumb steers and the page stays still', async ({ page }) => {
    await page.goto(RIGHT);
    await page.evaluate(() => document.fonts.ready);
    await page.screenshot({ path: 'screenshots/game-start-phone.png' });
    await page.getByRole('button', { name: 'Play', exact: true }).tap();
    await state(page, 'playing');
    const canvas = page.locator('#view');
    const touch = (type: string, x: number) =>
      canvas.dispatchEvent(type, { pointerId: 5, pointerType: 'touch', isPrimary: true, clientX: x, clientY: 700, bubbles: true });
    await touch('pointerdown', 100);
    for (const x of [140, 200, 260, 320]) await touch('pointermove', x);
    await grabbed(page);
    await page.screenshot({ path: 'screenshots/game-play-phone.png' });
    expect(await page.evaluate(() => [scrollX, scrollY, document.documentElement.scrollWidth])).toEqual([0, 0, 390]);
    expect(await page.locator('main').evaluate((main) => getComputedStyle(main).touchAction)).toBe('none');
    await page.getByRole('button', { name: 'Pause' }).tap();
    await state(page, 'paused');
    await page.screenshot({ path: 'screenshots/game-paused-phone.png' });
  });
});

for (const [width, height] of [[360, 640], [740, 360]]) {
  test(`every start button can be reached at ${width}x${height}`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await page.goto(url);
    for (const target of [page.getByRole('heading', { name: 'Dragon Roll Rush' }), page.getByRole('link', { name: 'Back to restaurant' })]) {
      await target.scrollIntoViewIfNeeded();
      await expect(target).toBeInViewport({ ratio: 1 });
    }
    expect(await page.locator('#start').evaluate((start) => start.scrollWidth <= start.clientWidth)).toBe(true);
    await play(page);
    await state(page, 'playing');
    await expect(page.getByRole('button', { name: 'Pause' })).toBeInViewport({ ratio: 1 });
  });
}

for (const [width, height] of [[844, 390], [667, 331]]) {
  test(`Play and the controls show without scrolling at ${width}x${height}`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await page.goto(url);
    await page.evaluate(() => document.fonts.ready);
    await expect(page.getByRole('button', { name: 'Play', exact: true })).toBeInViewport({ ratio: 1 });
    await expect(page.locator('.rules')).toBeInViewport({ ratio: 1 });
    await expect(page.locator('.keys')).toBeInViewport({ ratio: 1 });
    await page.screenshot({ path: `screenshots/game-start-${width}.png` });
  });
}

test('the title comes to rest by itself, and resizing never leaves it empty', async ({ page }) => {
  const count = await countDraws(page);
  await page.goto(url);
  await expect.poll(async () => (await count()).frames).toBeGreaterThan(3);
  await expect
    .poll(async () => {
      const { frames } = await count();
      await page.evaluate(async () => {
        for (let i = 0; i < 20; i++) await new Promise(requestAnimationFrame);
      });
      return (await count()).frames - frames;
    })
    .toBe(0);

  // Looks at the canvas right after the game handled the resize, before the browser paints.
  const alpha = await page.evaluate(() => {
    const seen = new Promise<number>((done) => {
      window.addEventListener('resize', () => {
        const copy = document.createElement('canvas').getContext('2d')!;
        copy.drawImage(document.querySelector<HTMLCanvasElement>('#view')!, 0, 0);
        done(copy.getImageData(5, 5, 1, 1).data[3]);
      });
    });
    window.dispatchEvent(new Event('resize'));
    return seen;
  });
  expect(alpha).toBe(255);
  await expectNoFrames(page, count);
});

test('pausing stops drawing, and P, Esc and the buttons lead back', async ({ page }) => {
  const count = await countDraws(page);
  await page.goto(url);
  await play(page);
  await state(page, 'playing');
  await expect.poll(async () => (await count()).frames).toBeGreaterThan(5);
  await page.keyboard.press('Escape');
  await state(page, 'paused');
  await expect(page.getByRole('button', { name: 'Resume' })).toBeFocused();
  await expectNoFrames(page, count);
  await page.keyboard.press('p');
  await state(page, 'playing');
  await page.getByRole('button', { name: 'Pause' }).click();
  await page.getByRole('button', { name: 'Resume' }).click();
  await state(page, 'playing');
  await page.keyboard.press('p');
  await page.getByRole('button', { name: 'Start over' }).click();
  await state(page, 'playing');
  expect((await count()).most).toBeLessThan(60);
});

test('a hidden tab pauses the game', async ({ page }) => {
  const count = await countDraws(page);
  await page.goto(url);
  await play(page);
  await state(page, 'playing');
  const hide = (hidden: boolean) =>
    page.evaluate((value) => {
      Object.defineProperty(document, 'hidden', { value, configurable: true });
      document.dispatchEvent(new Event('visibilitychange'));
    }, hidden);
  await hide(true);
  await state(page, 'paused');
  await expectNoFrames(page, count);
  await hide(false);
  await expect(page.getByRole('button', { name: 'Resume' })).toBeVisible();
  await expectNoFrames(page, count);
});

test('reduced motion keeps the start screen still but the game playable', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const count = await countDraws(page);
  await page.goto(SHORT);
  await expect(page.getByRole('button', { name: 'Play', exact: true })).toBeVisible();
  await expect.poll(async () => (await count()).frames).toBeGreaterThan(0);
  await expectNoFrames(page, count);
  await play(page);
  await state(page, 'over');
});

test('damaged and blocked storage do no harm', async ({ page }) => {
  await page.addInitScript(() => {
    Storage.prototype.getItem = () => '{"broken';
    Storage.prototype.setItem = () => {
      throw new DOMException('denied', 'SecurityError');
    };
  });
  await page.goto(SHORT);
  await expect(page.locator('#start [data-best]')).toHaveText('0');
  await play(page);
  await state(page, 'over');
  await expect(page.locator('#over [data-best]')).toHaveText(await page.locator('#final').innerText());
});

test('lost graphics pause the game and come back', async ({ page }) => {
  await page.goto(url);
  await play(page);
  await state(page, 'playing');
  const lost = await page.evaluateHandle(() => {
    const canvas = document.querySelector('canvas')!;
    const extension = canvas.getContext('webgl2')!.getExtension('WEBGL_lose_context')!;
    extension.loseContext();
    return extension;
  });
  await expect(page.getByRole('alert')).toContainText('stopped the graphics');
  await lost.evaluate((extension) => extension.restoreContext());
  await state(page, 'paused');
  await page.getByRole('button', { name: 'Resume' }).click();
  await state(page, 'playing');
});

test('says so when WebGL is missing', async ({ page, errors }) => {
  await page.addInitScript(() => {
    HTMLCanvasElement.prototype.getContext = () => null;
  });
  await page.goto(url);
  await expect(page.getByRole('alert')).toContainText('needs WebGL');
  await expect(page.getByRole('link', { name: 'Back to restaurant' })).toBeVisible();
  // three reports the missing context itself.
  expect(errors.filter((text) => !text.includes('Error creating WebGL context'))).toEqual([]);
  errors.length = 0;
});
