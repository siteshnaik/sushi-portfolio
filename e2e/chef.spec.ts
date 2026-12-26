import { expect, type Page, test } from '@playwright/test';

const lines = {
  counter: /Irasshaimase|Welcome/,
  menu: /menu|take a look/,
  dish: /Salmon nigiri, douzo/,
  wall: /wall|frame/,
};
type View = keyof typeof lines;

let errors: string[];
test.beforeEach(({ page }) => {
  errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
});
test.afterEach(() => expect(errors).toEqual([]));

const bubble = (page: Page) => page.locator('.chef-bubble');

async function open(page: Page, view: View, time: string) {
  await page.goto(`/?stage=${view}&project=tasks&time=${time}`);
  await expect(bubble(page)).toBeVisible({ timeout: 20_000 });
  await expect(bubble(page)).toHaveText(lines[view]);
}

for (const time of ['day', 'night']) {
  for (const view of Object.keys(lines) as View[]) {
    test(`${view} by ${time}`, async ({ page }) => {
      await open(page, view, time);
      await page.screenshot({ path: `screenshots/chef-${view}-${time}.png` });
    });
  }
}

test.describe('phone', () => {
  test.use({ viewport: { width: 390, height: 844 } });
  for (const view of Object.keys(lines) as View[]) {
    test(`${view} bubble fits the screen`, async ({ page }) => {
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await open(page, view, 'day');
      await page.screenshot({ path: `screenshots/chef-${view}-phone.png` });
      const box = (await bubble(page).boundingBox())!;
      expect(box.width).toBeLessThanOrEqual(260);
      expect(box.x).toBeGreaterThanOrEqual(0);
      expect(box.x + box.width).toBeLessThanOrEqual(390);
      expect(box.y).toBeGreaterThanOrEqual(0);
    });
  }
});

test.describe('close up', () => {
  test.use({ viewport: { width: 1280, height: 1100 }, deviceScaleFactor: 1.5 });
  test('face', async ({ page }) => {
    await open(page, 'counter', 'day');
    const crop = { x: 400, y: 330, width: 480, height: 480 };
    await page.screenshot({ path: 'screenshots/chef-face-shout.png', clip: crop });
    await expect(bubble(page)).toBeHidden({ timeout: 15_000 });
    await page.screenshot({ path: 'screenshots/chef-face.png', clip: crop });
  });
});

test('the bubble stays off the street and changes with the stage', async ({ page }) => {
  await page.goto('/?time=day');
  await expect(bubble(page)).toBeAttached({ timeout: 20_000 });
  await expect(bubble(page)).toBeHidden();
  await page.getByRole('button', { name: 'Enter restaurant' }).click();
  await expect(bubble(page)).toHaveText(lines.counter);
  await page.getByRole('button', { name: 'See the menu' }).click();
  await expect(bubble(page)).toHaveText(lines.menu);
  await page.getByRole('button', { name: 'Back' }).click();
  await expect(bubble(page)).toHaveText(/Konnichiwa|Lunch/);
});

test('an order is sliced and then served', async ({ page }) => {
  await open(page, 'menu', 'day');
  await page.getByRole('button', { name: 'Order Task Board' }).click();
  await expect(bubble(page)).toHaveText(''); // he works in silence
  await page.screenshot({ path: 'screenshots/chef-slicing.png' });
  await expect(bubble(page)).toHaveText(lines.dish);
  await expect(bubble(page)).toBeVisible();
  await page.screenshot({ path: 'screenshots/chef-served.png' });
});
