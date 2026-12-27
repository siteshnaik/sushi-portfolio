import { expect, type Page, test } from '@playwright/test';

const hash = (page: Page) => page.evaluate(() => location.hash);
const at = (page: Page, address: string) => expect.poll(() => hash(page)).toBe(address);
const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });

test.use({ contextOptions: { reducedMotion: 'reduce' } });

test('the browser Back button never reopens a closed sheet or dish', async ({ page }) => {
  await page.goto('/#/counter');
  await button(page, 'See the menu').click();
  await at(page, '#/menu');
  for (const [name, address] of [['CV', '#/cv'], ['Contact', '#/contact']]) {
    await button(page, name).click();
    await at(page, address);
    await page.getByRole('dialog').getByRole('button', { name: 'Close' }).first().click();
    await at(page, '#/menu');
  }
  await button(page, 'Order Task Board').click();
  await at(page, '#/project/tasks');
  await button(page, 'Back').click();
  await at(page, '#/menu');
  await page.goBack();
  await at(page, '#/counter');
  await expect(page.locator('main')).toHaveAttribute('data-stage', 'counter');
  await page.goForward();
  await at(page, '#/menu');
});

test('quick clicks leave the address and the view in step', async ({ page }) => {
  await page.goto('/#/menu');
  await expect(button(page, 'Order Task Board')).toBeVisible();
  // Closes a dish and moves on before the browser has finished stepping back.
  await page.evaluate(() => {
    const press = (name: string) =>
      [...document.querySelectorAll('button')].find((b) => (b.ariaLabel ?? b.textContent)!.trim().startsWith(name))!.click();
    press('Order');
    return new Promise<void>((done) =>
      requestAnimationFrame(() => {
        press('Back');
        requestAnimationFrame(() => (press('Wall'), done()));
      }),
    );
  });
  await expect(page.locator('main')).toHaveAttribute('data-stage', 'wall');
  await at(page, '#/wall');
});

test('a mistyped address is corrected', async ({ page }) => {
  await page.goto('/#/menu');
  await expect(page.locator('main')).toHaveAttribute('data-stage', 'menu');
  await page.evaluate(() => (location.hash = '#/project/typo'));
  await at(page, '#/menu');
});

test('if the 3D cannot load, the Quick Menu takes over and Back still leaves', async ({ page }) => {
  await page.route('**/assets/Scene-*.js', (route) => route.abort());
  await page.goto('/favicon.svg');
  await page.goto('/#/project/weather');
  await at(page, '#/quick');
  await expect(page.getByRole('button', { name: 'See the 3D restaurant' })).toHaveCount(0);
  await expect(page.getByRole('heading', { name: 'Weather Dashboard' })).toBeFocused();
  await page.goBack();
  await expect(page).toHaveURL(/favicon\.svg$/);
});

test('a phone without the 3D still gets finished dishes', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const scripts: string[] = [];
  page.on('request', (r) => r.url().includes('Scene-') && scripts.push(r.url()));
  await page.goto('/#/project/tasks');
  await button(page, 'Back').click();
  await button(page, 'Order Weather Dashboard').click();
  await expect(page.getByRole('heading', { name: 'Weather Dashboard' })).toBeVisible();
  await expect(page.getByText('On its way')).toHaveCount(0);
  await button(page, 'Back').click();
  await expect(page.getByText('Served')).toHaveCount(2);
  await page.reload();
  await expect(page.getByText('Served')).toHaveCount(2);
  expect(scripts).toEqual([]);
});

test('losing the graphics shows the drawn backdrop until they return', async ({ page }) => {
  await page.goto('/?stage=menu&fps');
  await expect(page.locator('output')).toContainText('calls');
  const loading = page.getByText('Setting up the 3D restaurant');
  await expect(loading).toHaveCount(0);
  await page.evaluate(() => {
    const extension = document.querySelector('canvas')!.getContext('webgl2')!.getExtension('WEBGL_lose_context')!;
    Object.assign(window, { extension });
    extension.loseContext();
  });
  await expect(loading).toBeVisible();
  await page.screenshot({ path: 'screenshots/routes-lost.png' });
  await page.evaluate(() => (window as any).extension.restoreContext());
  await expect(loading).toHaveCount(0);
  await page.screenshot({ path: 'screenshots/routes-restored.png' });
});

test('a phone that asked for the 3D gets it again after a project', async ({ page }) => {
  await page.setViewportSize({ width: 844, height: 390 });
  await page.goto('/');
  await expect(button(page, 'Enter restaurant')).toBeVisible();
  await expect(page.locator('canvas')).toHaveCount(0);
  await button(page, 'Enter restaurant').click();
  await expect(page.locator('canvas')).toBeVisible();
  await page.goto('/projects/tasks/index.html');
  await page.getByRole('link', { name: 'Back to restaurant' }).click();
  await expect(page.locator('canvas')).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Task Board' })).not.toBeFocused();
});

test('a reloaded sheet closes to the view it was opened from', async ({ page }) => {
  await page.goto('/#/project/game');
  await button(page, 'Contact').click();
  await page.getByRole('dialog').getByRole('button', { name: 'Close' }).first().waitFor();
  await page.reload();
  await page.getByRole('dialog').getByRole('button', { name: 'Close' }).first().click();
  await at(page, '#/project/game');
  await expect(page.getByRole('heading', { name: 'Arcade Game' })).toBeFocused();
  await expect(page.locator('main')).toHaveAttribute('data-stage', 'dish');
});

test('day and night stay as chosen after a reload', async ({ page }) => {
  await page.goto('/#/menu');
  const toggle = page.getByRole('button', { name: /^Switch to/ });
  const before = await toggle.getAttribute('aria-label');
  await toggle.click();
  await expect(toggle).not.toHaveAccessibleName(before!);
  await page.reload();
  await expect(toggle).not.toHaveAccessibleName(before!);
});

test('leaving the 3D lets go of the old renderer, and sheets let it rest', async ({ page }) => {
  await page.addInitScript(() => {
    const hub = new EventTarget();
    hub.addEventListener('observe', (e) => {
      const { detail } = e as CustomEvent;
      if (detail.isScene) Object.assign(window, { scene: detail });
    });
    Object.assign(window, { __THREE_DEVTOOLS__: hub });
  });
  await page.goto('/?stage=wall&fps');
  const listeners = () =>
    page.evaluate(() => {
      let most = 0;
      (window as any).scene.traverse((o: any) => {
        for (const part of [o.geometry, o.material].flat()) most = Math.max(most, part?._listeners?.dispose?.length ?? 0);
      });
      return most;
    });
  const drawn = () => expect(page.locator('output')).toContainText('calls');
  await drawn();
  const first = await listeners();
  expect(first).toBeGreaterThan(0);
  for (let i = 0; i < 3; i++) {
    await button(page, 'Quick Menu').click();
    await expect(page.locator('canvas')).toHaveCount(0);
    await expect(page.getByRole('heading', { level: 1 })).toBeFocused();
    await page.getByRole('button', { name: 'See the 3D restaurant' }).first().click();
    await drawn();
  }
  expect(await listeners()).toBe(first);

  const frame = () => page.evaluate(() => (window as any).scene.__r3f.root.getState().gl.info.render.frame as number);
  await button(page, 'CV').click();
  await page.getByRole('dialog').waitFor();
  await page.evaluate(() => new Promise((done) => setTimeout(done, 300)));
  const resting = await frame();
  await page.evaluate(() => new Promise((done) => setTimeout(done, 500)));
  expect(await frame()).toBe(resting);
  await page.getByRole('dialog').getByRole('button', { name: 'Close' }).click();
  await expect.poll(frame).toBeGreaterThan(resting + 2);
});

test('the wall address on a phone opens the wall part of the Quick Menu', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/#/wall');
  await expect(page.getByRole('heading', { name: 'On the wall' })).toBeFocused();
  await expect(page.getByRole('heading', { name: 'On the wall' })).toBeInViewport();
  await at(page, '#/quick');
});

test('without WebGL a project link opens that project in the Quick Menu', async ({ page }) => {
  await page.addInitScript(() => {
    HTMLCanvasElement.prototype.getContext = () => null;
  });
  await page.goto('/#/project/beats');
  await expect(page.getByRole('heading', { name: 'Beat Maker' })).toBeFocused();
  await expect(page.getByRole('heading', { name: 'Beat Maker' })).toBeInViewport();
});

test('a CV opened from the ticket closes to the view, and Back does not reopen it', async ({ page }) => {
  await page.goto('/#/counter');
  await button(page, 'See the menu').click();
  await button(page, 'Contact').click();
  const ticket = page.getByRole('dialog', { name: 'Order Ticket' });
  await ticket.getByLabel('Your name').fill('Ana');
  await ticket.getByLabel('Your email').fill('ana@example.com');
  await ticket.getByLabel('A website').check();
  await ticket.getByRole('button', { name: 'Ring the bell' }).click();
  await ticket.getByRole('button', { name: 'Read the CV' }).click();
  await at(page, '#/cv');
  await page.keyboard.press('Escape');
  await at(page, '#/menu');
  await expect(button(page, 'Contact')).toBeFocused();
  await page.goBack();
  await at(page, '#/counter');
});
