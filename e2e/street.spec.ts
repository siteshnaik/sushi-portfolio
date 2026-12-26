import { expect, type Page, test } from '@playwright/test';

const sizes = [
  { width: 1280, height: 720 },
  { width: 390, height: 844 },
];

let errors: string[];
test.beforeEach(async ({ page }) => {
  errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  // three announces its scenes to this object, which lets the tests read the camera.
  await page.addInitScript(() => {
    const hub = new EventTarget();
    hub.addEventListener('observe', (e) => {
      const { detail } = e as CustomEvent;
      if (detail.isScene) Object.assign(window, { scene: detail });
    });
    Object.assign(window, { __THREE_DEVTOOLS__: hub });
  });
});
test.afterEach(() => expect(errors).toEqual([]));

const cameraZ = (page: Page) =>
  page.evaluate(() => (window as any).scene?.__r3f?.root.getState().camera.position.z as number);

/** Waits until the sign and noren textures are up and the counter shows figures. */
async function ready(page: Page) {
  await expect(page.locator('output')).toContainText('calls');
  await page.waitForFunction(() => {
    let maps = 0;
    (window as any).scene?.traverse((o: any) => o.material?.map && maps++);
    return maps >= 5;
  });
  await page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))));
}

for (const size of sizes) {
  for (const time of ['day', 'night']) {
    test(`street by ${time} at ${size.width}`, async ({ page }) => {
      await page.setViewportSize(size);
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await page.goto(`/?time=${time}&fps`);
      await ready(page);
      console.log(size.width, time, await page.locator('output').textContent());
      // Draw the street alone to measure its own cost.
      const cost = await page.evaluate(async () => {
        const { scene } = window as any;
        const { gl, camera } = scene.__r3f.root.getState();
        const others = scene.children.filter((o: any) => o.name !== 'street' && o.visible);
        for (const o of others) o.visible = false;
        gl.render(scene, camera);
        const { calls, triangles } = gl.info.render;
        for (const o of others) o.visible = true;
        return { calls, triangles };
      });
      console.log(cost);
      expect(cost.calls).toBeLessThanOrEqual(40);
      expect(cost.triangles).toBeLessThanOrEqual(50_000);
      await page.screenshot({ path: `screenshots/street-${time}-${size.width}.png` });
    });
  }
}

test('the longest name fits on the sign', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.addInitScript(() => localStorage.setItem('sushi.name', 'Maximiliana Wolfeschlege'));
  await page.goto('/?time=day&fps');
  await ready(page);
  await page.screenshot({ path: 'screenshots/street-long-name.png' });
});

test('clicking the shop flies through the door', async ({ page }) => {
  await page.goto('/?time=night&fps');
  await ready(page);
  await page.mouse.move(700, 330);
  await expect(page.locator('body')).toHaveCSS('cursor', 'pointer');
  await page.screenshot({ path: 'screenshots/street-hover.png' });
  await page.mouse.click(700, 330);
  await expect(page.locator('main')).toHaveAttribute('data-stage', 'counter');
  await expect.poll(() => cameraZ(page), { intervals: [30] }).toBeLessThan(4);
  await page.screenshot({ path: 'screenshots/street-flight.png' });
  await expect.poll(() => cameraZ(page)).toBeCloseTo(-0.7, 2);
  await expect(page.locator('body')).toHaveCSS('cursor', 'auto');
  await page.screenshot({ path: 'screenshots/street-arrived.png' });
});

test('skipping finishes the flight at once', async ({ page }) => {
  await page.goto('/?time=day&fps');
  await ready(page);
  await page.mouse.click(640, 330);
  const { before, after } = await page.evaluate(async () => {
    const z = () => (window as any).scene.__r3f.root.getState().camera.position.z as number;
    const frame = () => new Promise((done) => requestAnimationFrame(done));
    while (z() > 10.5) await frame();
    const before = z();
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    for (let i = 0; i < 3; i++) await frame();
    return { before, after: z() };
  });
  expect(before).toBeGreaterThan(-0.6);
  expect(after).toBeCloseTo(-0.7, 2);
});
test('turning back halfway returns to the street', async ({ page }) => {
  await page.goto('/?time=day&fps');
  await ready(page);
  await page.mouse.click(640, 330);
  await expect.poll(() => cameraZ(page), { intervals: [30] }).toBeLessThan(9);
  await page.getByRole('button', { name: 'Back' }).click();
  await expect.poll(() => cameraZ(page)).toBeCloseTo(11, 2);
});

test('indoor shots stay framed on a phone', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  for (const stage of ['counter', 'menu', 'dish', 'wall']) {
    await page.goto(`/?time=night&project=tasks&stage=${stage}&fps`);
    await expect(page.locator('output')).toContainText('calls');
    await page.screenshot({ path: `screenshots/street-phone-${stage}.png` });
  }
});