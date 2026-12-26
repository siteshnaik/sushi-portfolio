import { expect, type Page, test } from '@playwright/test';
import { identity } from '../src/shared/identity';
import { ingredientMeaning, projects } from '../src/shared/projects';

const errors: string[] = [];

test.beforeEach(async ({ page }) => {
  errors.length = 0;
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  await page.emulateMedia({ reducedMotion: 'reduce' });
});
test.afterEach(() => expect(errors).toEqual([]));

const quick = (page: Page) => page.locator('.quick');
const bar = (page: Page) => page.getByRole('navigation', { name: 'Quick Menu' });

test('holds all the content of the restaurant', async ({ page }) => {
  await page.goto('/?time=day#/quick');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(`Sushi ${identity.name}`);
  for (const skill of identity.skills) {
    await expect(quick(page).getByRole('listitem').getByText(skill, { exact: true }).first()).toBeVisible();
  }
  for (const project of projects) {
    const card = page.getByRole('article', { name: project.title });
    for (const text of [project.dish, project.summary, project.problem, project.decision]) {
      await expect(card.getByText(text, { exact: true })).toBeVisible();
    }
    const parts = card.getByRole('listitem');
    await expect(parts).toHaveCount(5);
    for (const [i, id] of (Object.keys(ingredientMeaning) as (keyof typeof ingredientMeaning)[]).entries()) {
      await expect(parts.nth(i)).toContainText(ingredientMeaning[id]);
      await expect(parts.nth(i)).toContainText(project.ingredients[id].label);
      await expect(parts.nth(i)).toContainText(project.ingredients[id].note);
    }
    await expect(card.getByRole('link', { name: 'Open live project' })).toHaveAttribute('href', project.href);
  }
  for (const title of [identity.degree.title, ...identity.achievements.map((a) => a.title)]) {
    await expect(page.getByRole('heading', { name: title })).toBeVisible();
  }
  await expect(quick(page).getByText('Sample', { exact: true })).toHaveCount(6);
  await expect(page.locator('canvas')).toHaveCount(0);
});

test('jumps by keyboard and scrolls without changing the address', async ({ page }) => {
  await page.goto('/#/quick');
  await expect(bar(page)).toBeVisible();
  await page.keyboard.press('Tab');
  await expect(bar(page).getByRole('button', { name: 'Projects' })).toBeFocused();
  await page.keyboard.press('Enter');
  const heading = page.getByRole('heading', { name: 'Projects', exact: true });
  await expect(heading).toBeFocused();
  await expect(heading).toBeInViewport();
  await bar(page).getByRole('button', { name: 'Wall' }).click();
  await expect(page.getByRole('heading', { name: 'On the wall' })).toBeInViewport();
  await expect(page).toHaveURL(/#\/quick$/);
});

/** The lowest text contrast on the page, over the nearest solid background. */
const worstContrast = (page: Page) =>
  page.evaluate(() => {
    const rgb = (css: string) => css.match(/[\d.]+/g)!.map(Number);
    const light = (css: string) => {
      const [r, g, b] = rgb(css).map((v) => (v / 255 <= 0.04045 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4));
      return 0.2126 * r + 0.7152 * g + 0.0722 * b;
    };
    let worst = { ratio: 21, text: '' };
    for (const el of document.querySelectorAll<HTMLElement>('.quick *')) {
      const text = [...el.childNodes].filter((n) => n.nodeType === 3).map((n) => n.textContent).join('').trim();
      if (!text || el.closest('svg')) continue;
      let behind: HTMLElement = el;
      while (rgb(getComputedStyle(behind).backgroundColor)[3] === 0) behind = behind.parentElement!;
      const [a, b] = [light(getComputedStyle(el).color), light(getComputedStyle(behind).backgroundColor)];
      const ratio = (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
      if (ratio < worst.ratio) worst = { ratio, text };
    }
    return worst;
  });

test('day and night are both readable', async ({ page }) => {
  await page.goto('/?time=day#/quick');
  await expect(quick(page)).toHaveAttribute('data-time', 'day');
  expect((await worstContrast(page)).ratio).toBeGreaterThanOrEqual(4.5);
  await page.screenshot({ path: 'screenshots/quick-day.png', fullPage: true });
  await bar(page).getByRole('button', { name: 'Switch to Night' }).click();
  await expect(quick(page)).toHaveAttribute('data-time', 'night');
  expect((await worstContrast(page)).ratio).toBeGreaterThanOrEqual(4.5);
  await page.screenshot({ path: 'screenshots/quick-night.png', fullPage: true });
});

for (const width of [360, 390]) {
  test(`fits a ${width}px phone, even with the longest name`, async ({ page }) => {
    await page.addInitScript(() => localStorage.setItem('sushi.name', 'W'.repeat(24)));
    await page.setViewportSize({ width, height: 844 });
    await page.goto('/?time=night#/quick');
    await expect(page.getByRole('heading', { level: 1 })).toContainText('W'.repeat(24));
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
    for (const control of await quick(page).locator('button, a').all()) {
      const box = (await control.boundingBox())!;
      expect(box.height).toBeGreaterThanOrEqual(44);
      expect(box.width).toBeGreaterThanOrEqual(44);
    }
    await page.screenshot({ path: `screenshots/quick-phone-${width}.png`, fullPage: true });
    await bar(page).getByRole('button', { name: 'CV' }).click();
    const sheet = page.getByRole('dialog', { name: 'CV' });
    expect(await sheet.evaluate((el) => el.scrollWidth - el.clientWidth)).toBe(0);
    await page.screenshot({ path: `screenshots/quick-cv-phone-${width}.png` });
  });
}

test('opens the 3D restaurant', async ({ page }) => {
  await page.goto('/#/quick');
  await page.getByRole('button', { name: 'See the 3D restaurant' }).first().click();
  await expect(quick(page)).toHaveCount(0);
  await expect(page.locator('canvas')).toBeVisible();
});

test('without WebGL it is the whole site and offers no 3D', async ({ page }) => {
  await page.addInitScript(() => {
    HTMLCanvasElement.prototype.getContext = () => null;
  });
  await page.goto('/');
  await expect(quick(page)).toBeVisible();
  await expect(page.getByRole('button', { name: /3D/ })).toHaveCount(0);
});

test('the CV opens, prints on its own and gives focus back', async ({ page }) => {
  await page.addInitScript(() => {
    window.print = () => void (document.documentElement.dataset.printed = 'yes');
  });
  await page.goto('/?time=night#/quick');
  const opener = bar(page).getByRole('button', { name: 'CV' });
  await opener.click();
  const sheet = page.getByRole('dialog', { name: 'CV' });
  await expect(sheet.getByRole('heading', { name: identity.name })).toBeVisible();
  await expect(sheet.getByText('Sample', { exact: true })).toBeVisible();
  for (const project of projects) await expect(sheet.getByRole('link', { name: project.title })).toBeVisible();
  await page.screenshot({ path: 'screenshots/quick-cv.png' });

  const print = sheet.getByRole('button', { name: 'Print this page' });
  await print.click();
  await expect(page.locator('html')).toHaveAttribute('data-printed', 'yes');

  await page.setViewportSize({ width: 688, height: 1016 }); // A4 inside 14 mm margins
  await page.emulateMedia({ media: 'print' });
  await expect(print).toBeHidden();
  await expect(sheet.getByRole('button', { name: 'Close' })).toBeHidden();
  await expect(quick(page)).toBeHidden();
  await expect(sheet.getByText('Sample', { exact: true })).toBeVisible();
  const paper = (await sheet.boundingBox())!;
  expect(paper.y).toBe(0);
  expect(paper.height).toBeLessThanOrEqual(1016);
  await page.screenshot({ path: 'screenshots/quick-cv-print.png' });

  await page.emulateMedia({ media: 'screen' });
  await page.keyboard.press('Escape');
  await expect(sheet).toHaveCount(0);
  await expect(opener).toBeFocused();
  await expect(page).toHaveURL(/#\/quick$/);
});

test('the CV address works over the 3D view', async ({ page }) => {
  await page.goto('/#/cv');
  const sheet = page.getByRole('dialog', { name: 'CV' });
  await expect(sheet).toBeVisible();
  await page.emulateMedia({ media: 'print' });
  await expect(page.locator('.stage')).toBeHidden();
  await page.emulateMedia({ media: 'screen' });
  await sheet.getByRole('button', { name: 'Close' }).click();
  await expect(sheet).toHaveCount(0);
  await expect(page).toHaveURL(/#\/$/);
});
