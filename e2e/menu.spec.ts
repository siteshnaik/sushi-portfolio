import { expect, type Page, test } from '@playwright/test';

let errors: string[];
test.beforeEach(async ({ page }) => {
  errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  await page.emulateMedia({ reducedMotion: 'reduce' });
});
test.afterEach(() => expect(errors).toEqual([]));

const button = (page: Page, name: string | RegExp) => page.getByRole('button', { name });
const stageIs = (page: Page, stage: string) => expect(page.locator('main')).toHaveAttribute('data-stage', stage);
const card = (page: Page) => page.getByRole('region', { name: 'Task Board' });
const drawn = (page: Page) =>
  expect(page.locator('.menu-backdrop')).toHaveAttribute('data-hidden', 'true', { timeout: 40_000 });
const noSideScroll = async (page: Page) =>
  expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0);

/** Holds back the 3D code for good, as on a very slow connection. */
const without3d = (page: Page) => page.route(/assets\/Scene-.*\.js/, () => {});

const phone = { width: 390, height: 844 };

for (const size of [{ width: 1280, height: 720 }, phone]) {
  for (const time of ['day', 'night']) {
    test(`every view by ${time} at ${size.width}`, async ({ page }) => {
      test.setTimeout(120_000);
      await page.setViewportSize(size);
      for (const [stage, name] of [
        ['street', 'Enter restaurant'],
        ['counter', 'See the menu'],
        ['menu', 'Order Task Board'],
        ['dish', 'Copy link'],
      ]) {
        await page.goto(`/?stage=${stage}&project=tasks&time=${time}`);
        await drawn(page);
        await expect(button(page, name)).toHaveCount(1);
        await noSideScroll(page);
        await page.screenshot({ path: `screenshots/menu-${stage}-${time}-${size.width}.png` });
      }
    });
  }
}

test('the whole visit works before any 3D arrives', async ({ page }) => {
  await without3d(page);
  await page.goto('/?time=day');
  await expect(page.getByRole('heading', { level: 1, name: 'Rohan' })).toBeVisible();
  await expect(page.getByText('Web Developer', { exact: true })).toBeVisible();
  await expect(page.getByText('Setting up the 3D restaurant')).toBeVisible();
  await expect(button(page, 'Quick Menu')).toHaveCount(1);
  await page.screenshot({ path: 'screenshots/menu-loading.png' });

  await button(page, 'Enter restaurant').click();
  await button(page, 'See the menu').click();
  await button(page, 'Order Task Board').click();
  await expect(card(page).getByRole('link', { name: 'Open live project' })).toHaveAttribute(
    'href',
    'projects/tasks/index.html',
  );
  await page.screenshot({ path: 'screenshots/menu-loading-card.png' });
  for (const stage of ['menu', 'counter', 'street']) {
    await button(page, 'Back').click();
    await stageIs(page, stage);
  }
  await expect(button(page, 'Back')).toHaveCount(0);
});

test('the card explains the project and lifts ingredients by keyboard', async ({ page }) => {
  await without3d(page);
  await page.goto('/#/project/tasks');
  const panel = card(page);
  for (const text of [
    'Small to-do lists get lost',
    'Everything stays in the browser',
    'Hardest problem solved',
    'Drag and drop had to work with a mouse',
    'Main library or API',
  ])
    await expect(panel.getByText(text)).toHaveCount(1);

  const storage = panel.getByRole('button', { name: /Data storage/ });
  await expect(panel.getByText('There is no account or server')).toHaveCount(0);
  await storage.focus();
  await page.keyboard.press('Enter');
  await expect(storage).toHaveAttribute('aria-pressed', 'true');
  await expect(panel.getByText('There is no account or server')).toBeInViewport();
  await panel.getByRole('button', { name: /Language/ }).click();
  await expect(storage).toHaveAttribute('aria-pressed', 'false');

  await button(page, 'Back').click(); // puts the ingredient down first
  await stageIs(page, 'dish');
  await button(page, 'Back').click();
  await stageIs(page, 'menu');
});

test('copy link reports success, and offers the link when copying is refused', async ({ page }) => {
  await without3d(page);
  await page.addInitScript(() => {
    const writeText = async (text: string) => {
      if ((window as any).refuse) throw new Error('refused');
      (window as any).copied = text;
    };
    Object.defineProperty(navigator, 'clipboard', { value: { writeText } });
  });
  await page.goto('/?stage=dish&project=tasks');
  await button(page, 'Copy link').click();
  await expect(page.getByText('Link copied.')).toBeVisible();
  const link = await page.evaluate(() => (window as any).copied);
  expect(link).toBe(`${new URL(page.url()).origin}/#/project/tasks`);

  await page.evaluate(() => Object.assign(window, { refuse: true }));
  await button(page, 'Copy link').click();
  await expect(page.getByLabel(/blocked copying/)).toHaveValue(link);
  await page.goto(link);
  await expect(card(page)).toBeVisible();
});

test('the bar reaches every part from anywhere', async ({ page }) => {
  await without3d(page);
  await page.goto('/?stage=dish&project=game&time=day');
  const bar = page.getByRole('navigation', { name: 'Main' });
  const flap = (name: string) => bar.getByRole('button', { name });
  await flap('Wall').click();
  await stageIs(page, 'wall');
  await expect(flap('Wall')).toHaveAttribute('aria-current', 'true');
  await flap('Projects').click();
  await stageIs(page, 'menu');
  await flap('Switch to night').click();
  await expect(flap('Switch to day')).toBeVisible();
  await flap('Quick Menu').click();
  await expect(page).toHaveURL(/#\/quick$/);
  await page.goBack();
  await stageIs(page, 'menu');
  await flap('CV').click();
  await expect(page).toHaveURL(/#\/cv$/);
  await page.goBack();
  await flap('Contact').click();
  await expect(page).toHaveURL(/#\/contact$/);
});

test('focus follows the view, but not on the first load', async ({ page }) => {
  await without3d(page);
  await page.goto('/');
  await expect(button(page, 'Enter restaurant')).toBeVisible();
  await expect(page.locator('body')).toBeFocused();
  await button(page, 'Enter restaurant').press('Enter');
  await expect(page.getByRole('heading', { name: 'At the counter' })).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(button(page, 'See the menu')).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('heading', { name: 'Projects' })).toBeFocused();
  await page.keyboard.press('Escape'); // only skips animations
  await stageIs(page, 'menu');
});

test('a direct link arrives without a focus frame', async ({ page }) => {
  await without3d(page);
  for (const address of ['menu', 'counter', 'project/tasks']) {
    await page.goto('about:blank');
    await page.goto(`/#/${address}`);
    await expect(button(page, 'Back')).toBeVisible();
    await expect(page.locator('body')).toBeFocused();
  }
});

test('all movement can be paused', async ({ page }) => {
  await without3d(page);
  await page.setViewportSize({ width: 900, height: 600 });
  await page.addInitScript(() => localStorage.setItem('sushi.name', 'Maximiliana Wolfeschlege'));
  await page.goto('/?stage=menu&time=day');
  await noSideScroll(page);
  await expect(button(page, 'Quick Menu')).toBeInViewport({ ratio: 1 });
  await button(page, 'Pause motion').click();
  await expect(button(page, 'Pause motion')).toHaveCount(0);
  await button(page, 'Resume motion').click();
  await page.setViewportSize(phone);
  await button(page, 'More').click();
  await expect(page.getByText('Pause motion')).toBeVisible();
});

test('the landing keeps the name on one line beside the buttons', async ({ page }) => {
  for (const [width, height] of [[740, 360], [760, 331], [700, 900]]) {
    await page.setViewportSize({ width, height });
    await page.goto('/?time=day');
    const name = page.getByRole('heading', { level: 1 });
    await expect(name).toBeInViewport({ ratio: 1 });
    expect((await name.boundingBox())!.height).toBeLessThan(50);
  }
});

test('nothing is out of reach on very low screens', async ({ page }) => {
  await without3d(page);
  for (const [width, height] of [[844, 390], [667, 331], [640, 300], [320, 256]]) {
    await page.setViewportSize({ width, height });
    await page.goto('about:blank');
    await page.goto('/?time=day');
    const landing = page.getByRole('region', { name: 'Rohan' });
    const top = (await landing.boundingBox())!.y;
    const sign = (await button(page, /change the name/).boundingBox())!;
    expect(top).toBeGreaterThanOrEqual(sign.y + sign.height);
    await expect(page.getByRole('heading', { level: 1 })).toBeInViewport({ ratio: 1 });
    await page.getByText('Demo portfolio').scrollIntoViewIfNeeded();
    await expect(page.getByText('Demo portfolio')).toBeInViewport({ ratio: 0.95 });

    await page.goto('about:blank');
    await page.goto('/#/project/tasks');
    // the scrolling part is tall enough to read in
    const room = await card(page).evaluate((el) => {
      const body = el.querySelector('.menu-side-body')!;
      return el.scrollHeight > el.clientHeight + 4 ? el.clientHeight : body.clientHeight;
    });
    expect(room).toBeGreaterThan(130);
    await button(page, 'Copy link').focus();
    await expect(button(page, 'Copy link')).toBeInViewport({ ratio: 0.95 });

    await page.goto('about:blank');
    await page.goto('/?stage=counter');
    for (const name of ['See the menu', 'Look at the wall', 'Ring the bell'])
      await button(page, name).click({ trial: true }); // fails if something covers it

    await button(page, 'More').click();
    const last = page.locator('.flap-quick');
    await last.focus();
    await expect(last).toBeInViewport({ ratio: 0.95 });
  }
});

test('the name can be changed, cancelled and reset', async ({ page }) => {
  await without3d(page);
  await page.goto('/?time=day');
  const sign = button(page, /change the name/);
  const dialog = page.getByRole('dialog', { name: 'Whose restaurant is it?' });

  await sign.click();
  await expect(dialog).toBeVisible();
  await page.screenshot({ path: 'screenshots/menu-name.png' });
  await dialog.getByLabel('Or type any name').fill('Nobody');
  await page.keyboard.press('Escape');
  await expect(dialog).toHaveCount(0);
  await expect(sign).toBeFocused();
  await expect(sign).toContainText('Sushi Rohan');

  await sign.click();
  await button(page, 'Souta-kun').click();
  await expect(button(page, 'Souta-kun').locator('svg')).toBeVisible();
  await expect(dialog.getByRole('button', { name: 'Rohan' }).locator('svg')).toHaveCount(0);
  await button(page, 'Hang the new sign').click();
  await expect(sign).toContainText('Sushi Souta-kun');

  await sign.click();
  await dialog.getByLabel('Or type any name').fill('<b>Maximiliana</b> Wolfeschlegelstein');
  await page.keyboard.press('Enter');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('<b>Maximiliana</b> Wolfe');
  await page.reload();
  await expect(sign).toContainText('Sushi <b>Maximiliana</b> Wolfe');

  await sign.click();
  await button(page, 'Reset the name').click();
  await expect(sign).toContainText('Sushi Rohan');
});

test.describe('phone', () => {
  test.use({ viewport: phone });

  test('3D is a choice, and no bar button leads to an empty view', async ({ page }) => {
    const scenes: string[] = [];
    page.on('request', (r) => /assets\/Scene-.*\.js/.test(r.url()) && scenes.push(r.url()));
    await page.goto('/?time=day');
    await expect(button(page, 'Quick Menu')).toHaveClass(/primary/);
    await page.screenshot({ path: 'screenshots/menu-landing-phone.png' });
    for (const [name, heading] of [['Projects', 'Projects'], ['Wall', 'On the wall']]) {
      await button(page, 'More').click();
      await button(page, name).click();
      await expect(page).toHaveURL(/#\/quick$/);
      await expect(page.getByRole('heading', { name: heading, exact: true })).toBeFocused();
      await page.goBack();
      await expect(button(page, 'Enter restaurant')).toBeVisible();
    }
    expect(scenes).toEqual([]);
    await button(page, 'Enter restaurant').click();
    await stageIs(page, 'counter');
    await expect.poll(() => scenes.length).toBe(1);
  });

  test('the small bar closes on Esc, outside and after a choice', async ({ page }) => {
    await without3d(page);
    await page.setViewportSize({ width: 360, height: 640 });
    await page.goto('/?stage=counter&time=day');
    await noSideScroll(page);
    const more = button(page, 'More');
    const wall = button(page, 'Wall').and(page.locator('.flap'));
    await expect(wall).toBeHidden();
    await more.click();
    await expect(wall).toBeVisible();
    await page.screenshot({ path: 'screenshots/menu-more-360.png' });
    await page.keyboard.press('Escape');
    await expect(wall).toBeHidden();
    await expect(more).toBeFocused();
    await more.click();
    await page.mouse.click(60, 300);
    await expect(wall).toBeHidden();
    await more.click();
    await wall.click();
    await stageIs(page, 'wall');
    await expect(wall).toBeHidden();
  });

  test('the card is a low sheet that folds away', async ({ page }) => {
    await without3d(page);
    await page.goto('/?stage=dish&project=tasks&time=day');
    const height = async () => (await card(page).boundingBox())!.height;
    expect(await height()).toBeLessThanOrEqual(phone.height / 2);
    await card(page).getByRole('button', { name: /Data storage/ }).click();
    await button(page, 'Less about Task Board').click();
    expect(await height()).toBeLessThan(phone.height / 3);
    await expect(page.getByText('There is no account or server').locator('visible=true')).toHaveCount(1);
    await expect(page.getByRole('link', { name: 'Open live project' })).toBeVisible();
    await page.screenshot({ path: 'screenshots/menu-folded.png' });
    await button(page, 'More about Task Board').click();
    await expect(card(page).getByRole('heading', { name: 'Built with' })).toBeVisible();
    await page.setViewportSize({ width: 360, height: 640 });
    expect(await height()).toBeLessThanOrEqual(270); // the plate ends at about 365 px
  });
});
