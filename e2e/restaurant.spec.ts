import { expect, type Page, test } from '@playwright/test';

const views = { counter: '', menu: '', dish: '&project=game', wall: '' };

test.use({ contextOptions: { reducedMotion: 'reduce' } });

/** The fps counter first reports after real frames are drawn; hide it for the picture. */
async function shoot(page: Page, query: string, name: string) {
  await page.goto(`/?${query}&fps`);
  await expect(page.locator('output')).toContainText('calls', { timeout: 15_000 });
  await page.addStyleTag({ content: 'output { display: none }' });
  await page.screenshot({ path: `screenshots/restaurant-${name}.png` });
}

for (const time of ['day', 'night']) {
  test(`interior looks right from every inside view by ${time}`, async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));

    for (const [stage, extra] of Object.entries(views)) {
      await shoot(page, `stage=${stage}&time=${time}${extra}`, `${stage}-${time}`);
      await expect(page.locator('main')).toHaveAttribute('data-stage', stage);
    }

    await page.setViewportSize({ width: 390, height: 844 });
    await shoot(page, `stage=counter&time=${time}`, `phone-${time}`);
    expect(errors).toEqual([]);
  });
}
