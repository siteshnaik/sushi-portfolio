import { expect, test } from '@playwright/test';

test('visitor can enter, reach the menu and walk back out', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));

  await page.goto('/');
  await expect(page.locator('canvas')).toBeVisible();
  await page.screenshot({ path: 'screenshots/street.png' });

  const main = page.locator('main');
  await page.getByRole('button', { name: 'Enter restaurant' }).click();
  await expect(main).toHaveAttribute('data-stage', 'counter');
  await page.screenshot({ path: 'screenshots/counter.png' });
  await page.getByRole('button', { name: 'See the menu' }).click();
  await expect(main).toHaveAttribute('data-stage', 'menu');
  await page.getByRole('button', { name: 'Back' }).click();
  await page.getByRole('button', { name: 'Back' }).click();
  await expect(main).toHaveAttribute('data-stage', 'street');
  expect(errors).toEqual([]);
});
