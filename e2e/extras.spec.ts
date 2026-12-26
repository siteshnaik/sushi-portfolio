import { expect, type Page, test } from '@playwright/test';

const desktop = { width: 1280, height: 720 };
const phone = { width: 390, height: 844 };

let errors: string[];
test.beforeEach(async ({ page }) => {
  errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  await page.addInitScript(() => {
    // three announces its scenes to this object, which lets the tests look inside.
    const hub = new EventTarget();
    hub.addEventListener('observe', (e) => {
      const { detail } = e as CustomEvent;
      if (detail.isScene) Object.assign(window, { scene: detail });
    });
    // Counts what the site does with Web Audio.
    const audio = { contexts: [] as AudioContext[], started: 0 };
    const Real = window.AudioContext;
    const start = AudioScheduledSourceNode.prototype.start;
    AudioScheduledSourceNode.prototype.start = function (...args) {
      audio.started++;
      return start.apply(this, args);
    };
    class Counted extends Real {
      constructor() {
        super();
        audio.contexts.push(this);
      }
    }
    Object.assign(window, { __THREE_DEVTOOLS__: hub, audio, AudioContext: Counted });
  });
});
test.afterEach(() => expect(errors).toEqual([]));

/** Waits for the first frames, including the belt's texture where it is in view. */
async function ready(page: Page, stage: string) {
  await expect(page.locator('output')).toContainText('calls');
  await page.waitForFunction((stage) => {
    const extras = (window as any).scene?.getObjectByName('extras');
    let maps = 0;
    extras?.children[1]?.traverse((o: any) => o.material?.map && maps++);
    return extras && (stage !== 'wall' || maps === 1);
  }, stage);
  await page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))));
}

/** Draws the extras alone. */
const cost = (page: Page) =>
  page.evaluate(() => {
    const { scene } = window as any;
    const { gl, camera } = scene.__r3f.root.getState();
    const others = scene.children.filter((o: any) => o.name !== 'extras' && o.visible);
    for (const o of others) o.visible = false;
    gl.render(scene, camera);
    const { calls, triangles } = gl.info.render;
    for (const o of others) o.visible = true;
    return { calls, triangles };
  });

/** Where a prop is on the page: 0 is the bell, 1 is the cat. */
const spot = (page: Page, index: number, height: number) =>
  page.evaluate(
    ([index, height]) => {
      const { scene } = window as any;
      const { camera } = scene.__r3f.root.getState();
      const at = scene.getObjectByName('extras').children[0].children[index].position.clone();
      at.y += height;
      at.project(camera);
      return { x: ((at.x + 1) / 2) * innerWidth, y: ((1 - at.y) / 2) * innerHeight };
    },
    [index, height],
  );

const beltAt = (page: Page) =>
  page.evaluate(() => {
    const belt = (window as any).scene.getObjectByName('extras').children[1];
    let plates: any;
    belt.traverse((o: any) => (plates ??= o.isInstancedMesh ? o : undefined));
    return plates.instanceMatrix.array[12] as number;
  });

for (const size of [desktop, phone]) {
  for (const time of ['day', 'night']) {
    for (const stage of ['counter', 'menu', 'wall']) {
      test(`${stage} by ${time} at ${size.width}`, async ({ page }) => {
        await page.setViewportSize(size);
        await page.emulateMedia({ reducedMotion: 'reduce' });
        await page.goto(`/?stage=${stage}&time=${time}&fps`);
        await ready(page, stage);
        const { calls, triangles } = await cost(page);
        console.log(stage, size.width, calls, triangles);
        expect(calls).toBeGreaterThan(5);
        expect(calls).toBeLessThanOrEqual(14);
        expect(triangles).toBeLessThanOrEqual(25_000);
        await page.screenshot({ path: `screenshots/extras-${stage}-${time}-${size.width}.png` });
      });
    }
  }
}

test('nothing is drawn where it cannot be seen', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/?stage=street&time=day&fps');
  await ready(page, 'street');
  expect((await cost(page)).calls).toBe(0);
  await page.goto('/?stage=dish&project=tasks&time=day&fps');
  await ready(page, 'dish');
  expect((await cost(page)).calls).toBe(0);
});

test('the bell and the cat answer to a click in the 3D view', async ({ page }) => {
  await page.goto('/?stage=counter&time=day&fps');
  await ready(page, 'counter');
  const bubble = page.locator('.chef-bubble');
  const bell = await spot(page, 0, 0.1);
  await page.mouse.move(bell.x, bell.y);
  await expect(page.locator('body')).toHaveCSS('cursor', 'pointer');
  await page.mouse.click(bell.x, bell.y);
  await expect(bubble).toHaveText('Hai! I heard you the first time.');
  await page.screenshot({ path: 'screenshots/extras-ring.png' });

  const cat = await spot(page, 1, 0.3);
  for (let i = 0; i < 4; i++) await page.mouse.click(cat.x, cat.y);
  await expect(bubble).not.toContainText('secret');
  await page.mouse.click(cat.x, cat.y);
  await expect(bubble).toContainText("You found the cat's secret!");
  // The coins fly once and are gone again; the glasses stay on.
  const coins = () =>
    page.evaluate(() => {
      const cat = (window as any).scene.getObjectByName('extras').children[0].children[1];
      let coins: any;
      cat.traverse((o: any) => (coins ??= o.isInstancedMesh ? o : undefined));
      return { visible: coins.visible, highest: Math.max(...Array.from({ length: coins.count }, (_, i) => coins.instanceMatrix.array[i * 16 + 13])) };
    });
  await expect.poll(async () => (await coins()).highest, { intervals: [50] }).toBeGreaterThan(0.55);
  const drawn = await cost(page);
  console.log('everything at once', drawn.calls);
  expect(drawn.calls).toBeLessThanOrEqual(14);
  await page.screenshot({ path: 'screenshots/extras-secret.png' });
  await expect.poll(async () => (await coins()).visible).toBe(false);
  await page.screenshot({ path: 'screenshots/extras-glasses.png' });
});

test('the bell and the cat work from the keyboard', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/?stage=counter&time=day&fps');
  await ready(page, 'counter');
  const extras = page.getByRole('group', { name: 'Little extras' });
  await extras.getByRole('button', { name: 'Ring the bell' }).focus();
  await page.keyboard.press('Enter');
  await expect(page.locator('.chef-bubble')).toHaveText('Hai! I heard you the first time.');
  await page.keyboard.press('Enter');
  await expect(page.locator('.chef-bubble')).toHaveText('Ding! Best sound in the whole restaurant.');
  await extras.getByRole('button', { name: 'Pet the lucky cat' }).focus();
  await page.keyboard.press('Space');
  await expect(extras.getByRole('status')).toHaveText('The cat blinks slowly.');
  for (let i = 0; i < 4; i++) await page.keyboard.press('Space');
  await expect(extras.getByRole('status')).toContainText('sunglasses');
  await expect(page.locator('.chef-bubble')).toContainText("You found the cat's secret!");
});

test('the skill belt moves, stops on request and lists every skill', async ({ page }) => {
  await page.goto('/?stage=wall&time=day&fps');
  await ready(page, 'wall');
  const list = page.getByRole('region', { name: 'Skills on the conveyor belt' }).getByRole('listitem');
  await expect(list).toHaveCount(8);
  const start = await beltAt(page);
  await expect.poll(() => beltAt(page)).not.toBe(start);
  await page.getByRole('button', { name: 'Stop the skill belt' }).click();
  await expect(page.getByRole('button', { name: 'Start the skill belt' })).toBeVisible();
  const stopped = await page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)))).then(() => beltAt(page));
  await page.evaluate(() => new Promise((done) => setTimeout(() => requestAnimationFrame(done), 300)));
  expect(await beltAt(page)).toBe(stopped);
});

test('with reduced motion the belt waits for a click', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/?stage=wall&time=day&fps');
  await ready(page, 'wall');
  const start = await beltAt(page);
  await page.evaluate(() => new Promise((done) => setTimeout(() => requestAnimationFrame(done), 300)));
  expect(await beltAt(page)).toBe(start);
  await page.getByRole('button', { name: 'Start the skill belt' }).click();
  await expect.poll(() => beltAt(page)).not.toBe(start);
});

for (const [place, address] of [
  ['the counter', '/?stage=counter&time=day&fps'],
  ['the Quick Menu', '/#/quick'],
]) {
  test(`the order ticket works over ${place}`, async ({ page }) => {
    await page.goto(address);
    const in3d = place === 'the counter';
    if (in3d) await ready(page, 'counter');
    await page.evaluate(() => (location.hash = '#/contact'));
    const ticket = page.getByRole('dialog', { name: 'Order Ticket' });
    const button = ticket.getByRole('button', { name: 'Ring the bell' });
    const notice = ticket.getByText('This is a demo. Nothing you type here is sent or saved.');
    expect((await notice.boundingBox())!.y).toBeLessThan((await button.boundingBox())!.y);
    const requests: string[] = [];
    page.on('request', (r) => r.resourceType() !== 'font' && requests.push(r.url())); // the page may still be loading its own fonts

    await button.click();
    const name = ticket.getByLabel('Your name');
    const email = ticket.getByLabel('Your email');
    await expect(name).toBeFocused();
    await expect(name).toHaveAccessibleDescription('Please fill in this line of the ticket.');
    await expect(ticket.getByRole('radiogroup')).toHaveAccessibleDescription('Please fill in this line of the ticket.');
    await page.screenshot({ path: `screenshots/extras-ticket-errors-${in3d ? '3d' : 'quick'}.png` });

    await name.fill('<b>Ana</b>');
    await email.fill('ana@example');
    await ticket.getByLabel('Something in 3D').check();
    await button.click();
    await expect(email).toBeFocused();
    await expect(email).toHaveAccessibleDescription("That email doesn't look complete. Please check it.");

    await email.fill('ana@example.com');
    await page.keyboard.press('Enter');
    await expect(ticket.getByRole('status')).toContainText('Your message was not sent');
    await expect(ticket.getByText('<b>Ana</b>')).toBeVisible();
    await expect(ticket.getByRole('button', { name: 'Read the CV' })).toBeFocused();
    await page.screenshot({ path: `screenshots/extras-receipt-${in3d ? '3d' : 'quick'}.png` });
    expect(requests).toEqual([]);
    expect(await page.evaluate(() => JSON.stringify([{ ...localStorage }, { ...sessionStorage }]))).not.toContain('Ana');

    if (in3d) {
      await ticket.getByRole('button', { name: 'Close' }).click();
      await expect(ticket).toHaveCount(0);
      await expect(page.locator('.chef-bubble')).toContainText('Arigatou gozaimashita!');
    } else {
      await ticket.getByRole('button', { name: 'Read the CV' }).click();
      await expect(page).toHaveURL(/#\/cv$/);
      await expect(ticket).toHaveCount(0);
    }
  });
}

test('the ticket fits a 360 px phone', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await page.goto('/#/contact');
  const ticket = page.getByRole('dialog', { name: 'Order Ticket' });
  await expect(ticket).toBeVisible();
  expect(await ticket.evaluate((el) => el.scrollWidth - el.clientWidth)).toBe(0);
  await ticket.getByRole('button', { name: 'Ring the bell' }).click();
  await page.screenshot({ path: 'screenshots/extras-ticket-360.png' });
});

test('sound is off until asked for, and rests with the tab', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/?stage=counter&time=day&fps');
  await ready(page, 'counter');
  const audio = () => page.evaluate(() => {
    const { contexts, started } = (window as any).audio;
    return { contexts: contexts.length, state: contexts[0]?.state, started };
  });
  const extras = page.getByRole('group', { name: 'Little extras' });
  const ring = extras.getByRole('button', { name: 'Ring the bell' });
  const toggle = extras.getByRole('button', { name: 'Sound' });
  await ring.click();
  await expect(toggle).toHaveAttribute('aria-pressed', 'false');
  expect(await audio()).toEqual({ contexts: 0, state: undefined, started: 0 });

  await toggle.click();
  await expect(toggle).toHaveAttribute('aria-pressed', 'true');
  await expect.poll(async () => (await audio()).state).toBe('running');
  const before = (await audio()).started;
  expect(before).toBeGreaterThan(0);
  await ring.click();
  await expect.poll(async () => (await audio()).started).toBeGreaterThan(before);

  const hide = (hidden: boolean) =>
    page.evaluate((hidden) => {
      Object.defineProperty(document, 'hidden', { configurable: true, get: () => hidden });
      document.dispatchEvent(new Event('visibilitychange'));
    }, hidden);
  await hide(true);
  await expect.poll(async () => (await audio()).state).toBe('suspended');
  await hide(false);
  await expect.poll(async () => (await audio()).state).toBe('running');

  await toggle.click();
  await expect.poll(async () => (await audio()).state).toBe('suspended');
  const silent = (await audio()).started;
  await ring.click();
  expect((await audio()).started).toBe(silent);
  expect((await audio()).contexts).toBe(1);
});
