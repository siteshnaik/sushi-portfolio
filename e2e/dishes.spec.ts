import { expect, type Page, test } from '@playwright/test';

const sizes = [
  { width: 1280, height: 720 },
  { width: 390, height: 844 },
];
const projects = ['tasks', 'game', 'weather', 'beats'];
const ingredients = ['rice', 'fish', 'nori', 'soy', 'wasabi'];

let errors: string[];
test.beforeEach(async ({ page }) => {
  errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  // three announces its scenes to this object, which lets the tests look inside.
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

const frames = (page: Page) =>
  page.evaluate(async () => {
    for (let i = 0; i < 3; i++) await new Promise((done) => requestAnimationFrame(done));
  });

async function open(page: Page, project: string, time = 'day') {
  await page.goto(`/?stage=dish&project=${project}&time=${time}&fps`);
  await expect(page.locator('output')).toContainText('calls');
  await frames(page);
}

/** Draws this folder alone to measure its own cost. */
const cost = (page: Page) =>
  page.evaluate(() => {
    const { scene } = window as any;
    const { gl, camera } = scene.__r3f.root.getState();
    const others = scene.children.filter((o: any) => o.name !== 'dishes' && o.visible);
    for (const o of others) o.visible = false;
    gl.render(scene, camera);
    const { calls, triangles } = gl.info.render;
    for (const o of others) o.visible = true;
    return { calls, triangles };
  });

/** For each ingredient, the pixels that would pick it up, and one of them near the middle. */
const targets = (page: Page) =>
  page.evaluate(() => {
    const { scene } = window as any;
    const { camera, raycaster } = scene.__r3f.root.getState();
    const boxes: any[] = [];
    scene.traverse((o: any) => o.name.startsWith('hit-') && boxes.push(o));
    const found: Record<string, [number, number][]> = {};
    const step = 5;
    for (let y = 100; y < innerHeight; y += step)
      for (let x = 0; x < innerWidth; x += step) {
        if (document.elementFromPoint(x, y)?.tagName !== 'CANVAS') continue;
        raycaster.setFromCamera({ x: (x / innerWidth) * 2 - 1, y: 1 - (y / innerHeight) * 2 }, camera);
        const [first] = raycaster.intersectObjects(boxes, false);
        if (first) (found[first.object.name.slice(4)] ??= []).push([x, y]);
      }
    return Object.fromEntries(
      Object.entries(found).map(([id, points]) => {
        const middle = [0, 1].map((i) => points.reduce((sum, p) => sum + p[i], 0) / points.length);
        const far = (p: [number, number]) => Math.hypot(p[0] - middle[0], p[1] - middle[1]);
        const [x, y] = [...points].sort((a, b) => far(a) - far(b))[0];
        return [id, { pixels: points.length * step * step, x, y }];
      }),
    );
  });

const height = (page: Page, id: string) =>
  page.evaluate((name) => (window as any).scene?.getObjectByName(name)?.parent.position.y as number | undefined, `hit-${id}`);

for (const size of sizes) {
  for (const project of projects) {
    test(`${project} at ${size.width}`, async ({ page }) => {
      await page.setViewportSize(size);
      await page.emulateMedia({ reducedMotion: 'reduce' });
      const time = project === 'game' || project === 'beats' ? 'night' : 'day';
      await open(page, project, time);
      await page.screenshot({ path: `screenshots/dishes-${project}-${size.width}.png` });
      const idle = await cost(page);
      console.log(project, size.width, idle);
      expect(idle.calls).toBeLessThanOrEqual(22);
      expect(idle.triangles).toBeLessThanOrEqual(55_000);

      const areas = await targets(page);
      console.log(areas);
      for (const id of ingredients) expect(areas[id]?.pixels ?? 0, `click area of ${id}`).toBeGreaterThan(900);
    });
  }
}

test('every part of every dish can be picked up and put back in 3D', async ({ page }) => {
  test.setTimeout(240_000);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  for (const project of projects) {
    await open(page, project);
    const spots = await targets(page);
    for (const id of ingredients) {
      const { x, y } = spots[id];
      await page.mouse.move(x, y);
      await expect(page.locator('body')).toHaveCSS('cursor', 'pointer');
      await page.mouse.click(x, y);
      await expect.poll(() => height(page, id), `${project} ${id} goes up`).toBeCloseTo(0.18, 3);
      expect((await cost(page)).calls).toBeLessThanOrEqual(22);
      const lifted = (await targets(page))[id];
      await page.mouse.click(lifted.x, lifted.y);
      await expect.poll(() => height(page, id), `${project} ${id} comes down`).toBeCloseTo(0, 3);
    }
    await page.mouse.move(200, 600);
    await expect(page.locator('body')).toHaveCSS('cursor', 'auto');
  }
});

test('lifting is animated, a skip finishes it and another part takes over', async ({ page }) => {
  await open(page, 'tasks');
  const { fish, soy } = await targets(page);
  await page.mouse.click(fish.x, fish.y);
  await expect.poll(() => height(page, 'fish')).toBeCloseTo(0.18, 3);
  await page.screenshot({ path: 'screenshots/dishes-lifted.png' });
  await page.mouse.click(soy.x, soy.y);
  await page.keyboard.press('Escape');
  await expect.poll(() => height(page, 'soy')).toBeCloseTo(0.18, 3);
  await expect.poll(() => height(page, 'fish')).toBeCloseTo(0, 3);
});

test('an order slides out, and viewed projects leave stacked plates', async ({ page }) => {
  test.setTimeout(120_000);
  await page.goto('/?stage=menu&time=day&fps');
  await expect(page.locator('output')).toContainText('calls');
  const groupSize = () => page.evaluate(() => (window as any).scene.getObjectByName('dishes').children.length as number);
  const served = () => height(page, 'rice').then((y) => y !== undefined);
  expect(await served()).toBe(false);
  expect(await groupSize()).toBe(1);
  await page.getByRole('button', { name: 'Order Task Board' }).click();
  // Watch every frame: the plate starts near the chef and ends on its anchor.
  const path = await page.evaluate(async () => {
    const z: number[] = [];
    while (z.length < 2 || z[z.length - 1] < 0) {
      await new Promise((done) => requestAnimationFrame(done));
      const hit = (window as any).scene.getObjectByName('hit-rice');
      if (hit) z.push(hit.parent.parent.parent.position.z);
    }
    return z;
  });
  expect(Math.min(...path)).toBeLessThan(-0.05);
  expect(await groupSize()).toBe(1); // still being eaten
  for (const next of ['Weather Dashboard', 'Beat Maker', 'Arcade Game']) {
    await page.getByRole('button', { name: 'Back', exact: true }).click();
    await expect.poll(served).toBe(false);
    expect(await groupSize()).toBe(2);
    await page.getByRole('button', { name: `Order ${next}` }).click();
    await expect.poll(served).toBe(true);
  }
  await page.keyboard.press('Escape');
  await frames(page);
  await page.screenshot({ path: 'screenshots/dishes-stack.png' });
  const total = await cost(page);
  console.log('with the stack', total);
  expect(total.calls).toBeLessThanOrEqual(22);
});
