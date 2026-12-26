import { expect, type Page, test } from '@playwright/test';

const sizes = [
  { width: 1280, height: 720 },
  { width: 390, height: 844 },
];
const labels = [
  'Degree',
  'First Website Launched',
  'Hackathon Finalist',
  'Open Source Contributor',
  'Web Development Certificate',
  'Community Speaker',
  'How this shop was built',
];
const notice = 'Sample content. The degree and achievements here are placeholders.';

let errors: string[];
test.beforeEach(async ({ page }) => {
  errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  // three announces its scenes to this object, which lets the tests read the frames.
  await page.addInitScript(() => {
    const hub = new EventTarget();
    hub.addEventListener('observe', (e) => {
      const { detail } = e as CustomEvent;
      if (detail.isScene) Object.assign(window, { scene: detail });
    });
    Object.assign(window, { __THREE_DEVTOOLS__: hub });
  });
  await page.emulateMedia({ reducedMotion: 'reduce' });
});
test.afterEach(() => expect(errors).toEqual([]));

/** Waits until the frames are painted and drawn. */
async function ready(page: Page) {
  await expect(page.locator('output')).toContainText('calls');
  await page.waitForFunction(() => (window as any).scene?.getObjectByName('wall')?.children.length === 8);
  await page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))));
}

/** Where the middle of a frame is on screen. The first child of the wall is the shadows. */
const spotOf = (page: Page, index: number) =>
  page.evaluate((i) => {
    const { scene } = window as any;
    const { camera, size } = scene.__r3f.root.getState();
    const mesh = scene.getObjectByName('wall').children[i + 1].children[0];
    mesh.geometry.computeBoundingBox();
    const at = mesh.geometry.boundingBox.getCenter(camera.position.clone());
    mesh.localToWorld(at).project(camera);
    return { x: ((at.x + 1) / 2) * size.width, y: ((1 - at.y) / 2) * size.height };
  }, index);

/** Which frame is lifted off the wall. */
const lifted = (page: Page) =>
  page.evaluate(() =>
    (window as any).scene
      .getObjectByName('wall')
      .children.slice(1)
      .findIndex((o: any) => o.position.z > 0.05),
  );

for (const size of sizes) {
  for (const time of ['day', 'night']) {
    test(`wall by ${time} at ${size.width}`, async ({ page }) => {
      await page.setViewportSize(size);
      await page.goto(`/?stage=wall&time=${time}&fps`);
      await ready(page);
      await expect(page.getByText(notice)).toBeInViewport({ ratio: 1 });
      for (const i of labels.keys()) {
        const { x, y } = await spotOf(page, i);
        expect(x).toBeGreaterThan(0);
        expect(x).toBeLessThan(size.width);
        expect(y).toBeGreaterThan(68);
        expect(y).toBeLessThan(size.height);
      }

      // The most expensive moment is with one frame lit up.
      await page.getByRole('button', { name: 'Degree' }).focus();
      await expect.poll(() => lifted(page)).toBe(0);
      const cost = await page.evaluate(() => {
        const { scene } = window as any;
        const { gl, camera } = scene.__r3f.root.getState();
        const others = scene.children.filter((o: any) => o.name !== 'wall' && o.visible);
        for (const o of others) o.visible = false;
        gl.render(scene, camera);
        const { calls, triangles } = gl.info.render;
        for (const o of others) o.visible = true;
        return { calls, triangles };
      });
      console.log(size.width, time, cost, await page.locator('output').textContent());
      expect(cost.calls).toBeGreaterThan(7);
      expect(cost.calls).toBeLessThanOrEqual(12);
      expect(cost.triangles).toBeLessThanOrEqual(20_000);
      await page.screenshot({ path: `screenshots/wall-${time}-${size.width}.png` });
    });
  }
}

test('every frame opens by keyboard and gives focus back', async ({ page }) => {
  await page.goto('/?stage=wall&time=day&fps');
  await ready(page);
  const list = page.getByRole('region', { name: 'Achievements wall' }).getByRole('button');
  await expect(list).toHaveText(labels);
  await list.first().focus();
  for (const [i, label] of labels.entries()) {
    const button = list.nth(i);
    await expect(button).toBeFocused();
    await expect.poll(() => lifted(page)).toBe(i);
    await page.keyboard.press('Enter');
    const sheet = page.getByRole('dialog');
    await expect(sheet.getByRole('heading')).toHaveText(i === 0 ? 'Bachelor of Engineering in Computer Science' : label);
    const built = i === labels.length - 1;
    await expect(sheet.getByText('Sample', { exact: true })).toHaveCount(built ? 0 : 1);
    if (built) {
      await expect(sheet).toContainText('Claude Code');
      await page.screenshot({ path: 'screenshots/wall-built.png' });
    }
    await page.keyboard.press('Escape');
    await expect(sheet).toHaveCount(0);
    await expect(button).toBeFocused();
    if (!built) await page.keyboard.press('Tab');
  }
  await expect(page.locator('main')).toHaveAttribute('data-stage', 'wall');
});

test('pointing at a frame lifts it and a click opens it', async ({ page }) => {
  await page.goto('/?stage=wall&time=night&fps');
  await ready(page);
  const { x, y } = await spotOf(page, 3);
  await page.mouse.move(x, y);
  await expect(page.locator('body')).toHaveCSS('cursor', 'pointer');
  await expect.poll(() => lifted(page)).toBe(3);
  await page.screenshot({ path: 'screenshots/wall-hover.png' });
  await page.mouse.click(x, y);
  await expect(page.getByRole('dialog').getByRole('heading')).toHaveText('Open Source Contributor');
  await page.getByRole('button', { name: 'Close' }).click();
  await expect(page.getByRole('dialog')).toHaveCount(0);
});

test('the degree carries the chosen name, as plain text', async ({ page }) => {
  await page.setViewportSize(sizes[1]);
  await page.addInitScript(() => localStorage.setItem('sushi.name', '<b>Maximiliana Wolfesch</b>'));
  await page.goto('/?stage=wall&time=day&fps');
  await ready(page);
  await page.getByRole('button', { name: 'Degree' }).click();
  await expect(page.getByRole('dialog')).toContainText('Awarded to <b>Maximiliana Wolfesch');
  await page.screenshot({ path: 'screenshots/wall-degree-390.png' });
});

test('leaving the wall closes the sheet and hides the frames', async ({ page }) => {
  await page.goto('/?stage=counter&time=day&fps#/counter');
  await ready(page);
  const visible = () => page.evaluate(() => (window as any).scene.getObjectByName('wall').visible);
  await expect.poll(visible).toBe(false);
  await page.evaluate(() => (location.hash = '#/wall'));
  await page.getByRole('button', { name: 'Hackathon Finalist' }).click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await expect.poll(visible).toBe(true);
  await page.goBack();
  await expect(page.locator('main')).toHaveAttribute('data-stage', 'counter');
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(page.getByText(notice)).toHaveCount(0);
  await expect.poll(visible).toBe(false);
});

test('the frames swing on arrival, and Esc makes them hang still', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/?stage=counter&time=day&fps#/counter');
  await ready(page);
  const tilts = await page.evaluate(async () => {
    const pieces = (window as any).scene.getObjectByName('wall').children.slice(1);
    const read = () => pieces.map((o: any) => o.rotation.z as number);
    const frame = () => new Promise((done) => requestAnimationFrame(done));
    const rest = read();
    location.hash = '#/wall';
    while (read().every((z: number, i: number) => z === rest[i])) await frame();
    const swinging = read();
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    for (let i = 0; i < 3; i++) await frame();
    return { rest, swinging, after: read() };
  });
  expect(tilts.swinging).not.toEqual(tilts.rest);
  tilts.after.forEach((z: number, i: number) => expect(z).toBeCloseTo(tilts.rest[i], 5));
});
