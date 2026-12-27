import { expect, type Page, type Route, test } from '@playwright/test';

const APP = '/projects/weather/index.html';
const SEARCH = 'https://geocoding-api.open-meteo.com/v1/search**';
const FORECAST = 'https://api.open-meteo.com/v1/forecast**';
const headers = { 'access-control-allow-origin': '*' };

const json = (route: Route, body: unknown, status = 200) =>
  route.fulfill({ status, headers, contentType: 'application/json', body: JSON.stringify(body) });

const places = (...names: string[]) => ({
  results: names.map((name, i) => ({
    id: i + 1,
    name,
    latitude: 60.39 + i,
    longitude: 5.32,
    elevation: 12,
    feature_code: 'PPLA',
    country_code: 'NO',
    timezone: 'Europe/Oslo',
    country: 'Norway',
    admin1: 'Vestland',
  })),
  generationtime_ms: 0.8,
});

const pad = (n: number) => String(n).padStart(2, '0');
const dates = Array.from({ length: 7 }, (_, i) => new Date(Date.UTC(2026, 11, 26 + i)).toISOString().slice(0, 10));
const hours = dates.flatMap((date) => Array.from({ length: 24 }, (_, h) => `${date}T${pad(h)}:00`));

/** The documented shape of a forecast reply with timezone=auto. */
const forecast = (isDay = 1, time = '2026-12-26T14:15') => ({
  latitude: 60.39,
  longitude: 5.32,
  generationtime_ms: 0.1,
  utc_offset_seconds: 3600,
  timezone: 'Europe/Oslo',
  timezone_abbreviation: 'GMT+1',
  elevation: 12,
  current_units: { time: 'iso8601', temperature_2m: '°C' },
  current: {
    time,
    interval: 900,
    temperature_2m: 4.4,
    relative_humidity_2m: 81,
    apparent_temperature: 0.8,
    is_day: isDay,
    weather_code: isDay ? 2 : 0,
    wind_speed_10m: 16.1,
  },
  hourly: {
    time: hours,
    temperature_2m: hours.map((_, i) => Math.round(30 + 30 * Math.sin((i - 8) / 4)) / 10 + 1),
    weather_code: hours.map((_, i) => [2, 3, 61, 63, 80, 3, 1, 0, 71, 95, 45, 51][Math.floor(i / 2) % 12]),
    precipitation_probability: hours.map((_, i) => (i * 7) % 90),
    is_day: hours.map((_, i) => (isDay && i % 24 >= 9 && i % 24 < 17 ? 1 : 0)),
  },
  daily: {
    time: dates,
    weather_code: [2, 61, 3, 71, 0, 95, 80],
    temperature_2m_max: [6.2, 7.5, 4, 1.3, 3, 8.4, 6],
    temperature_2m_min: [1.1, 3.2, 0.5, -4.6, -6, 2, 2.5],
    precipitation_probability_max: [20, 85, 35, 60, 0, 90, null],
  },
});

/** Answers both endpoints well unless a test replaces one. */
async function mock(page: Page, reply = forecast()) {
  await page.route(SEARCH, (route) => json(route, places('Bergen', 'Bergen op Zoom')));
  await page.route(FORECAST, (route) => json(route, reply));
}

let errors: string[];
test.beforeEach(({ page }) => {
  errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  // The browser logs the failing replies that some tests send on purpose.
  page.on('console', (m) => m.type() === 'error' && !/Failed to load resource|open-meteo/.test(m.text()) && errors.push(m.text()));
});
test.afterEach(() => expect(errors).toEqual([]));

const search = async (page: Page, name: string) => {
  await page.getByRole('textbox', { name: 'City name' }).fill(name);
  await page.getByRole('textbox', { name: 'City name' }).press('Enter');
};
const heading = (page: Page, name: string | RegExp) => page.getByRole('heading', { name });

test('first visit, keyboard search, forecast and units', async ({ page }) => {
  await mock(page);
  await page.goto(APP);
  await expect(heading(page, 'How is the sea air today?')).toBeVisible();
  await expect(page.getByRole('list', { name: 'Suggested cities' }).getByRole('button')).toHaveCount(4);
  await expect(page.getByRole('link', { name: 'Weather data by Open-Meteo.com' })).toHaveAttribute('href', 'https://open-meteo.com/');
  await expect(page.getByRole('link', { name: 'Back to restaurant' })).toHaveAttribute('href', '../../index.html#/project/weather');

  await search(page, 'Bergen');
  await expect(heading(page, 'Which “Bergen”?')).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(page.getByRole('button', { name: 'Bergen Vestland, Norway' })).toBeFocused();
  await page.keyboard.press('Enter');

  await expect(heading(page, 'Bergen')).toBeFocused();
  const now = page.getByRole('region', { name: 'Bergen' });
  await expect(now).toContainText('Saturday 14:15 local time');
  await expect(now).toContainText('Partly cloudy');
  await expect(now).toContainText('16 km/h');
  const hourly = page.getByRole('region', { name: 'Next hours' }).getByRole('listitem');
  await expect(hourly).toHaveCount(12);
  await expect(hourly.nth(0)).toContainText('Now');
  await expect(hourly.nth(1)).toContainText('15:00');
  await expect(page.getByRole('region', { name: 'This week' }).getByRole('listitem')).toHaveCount(7);

  const fahrenheit = page.getByRole('button', { name: '°F · mph' });
  await fahrenheit.click();
  await expect(fahrenheit).toHaveAttribute('aria-pressed', 'true');
  await expect(fahrenheit).toBeFocused();
  await expect(now).toContainText('10 mph');
  await expect(now).toContainText('40°F');

  await page.reload();
  await expect(heading(page, 'Bergen')).toBeVisible();
  await expect(fahrenheit).toHaveAttribute('aria-pressed', 'true');
});

test("shows the city's clock, not the visitor's", async ({ browser }) => {
  const page = await browser.newPage({ timezoneId: 'Pacific/Auckland' });
  await mock(page, forecast(0, '2026-12-26T23:45'));
  await page.goto(APP);
  await page.getByRole('button', { name: 'Tokyo' }).click();
  await expect(page.getByRole('region', { name: 'Tokyo' })).toContainText('Saturday 23:45 local time');
  await expect(page.getByRole('region', { name: 'Next hours' }).getByRole('listitem').nth(1)).toContainText('00:00');
  await page.close();
});

test('corrupt saved data falls back to the first visit', async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem('weather.city', '{oops');
    localStorage.setItem('weather.unit', 'kelvin');
  });
  await page.goto(APP);
  await expect(heading(page, 'How is the sea air today?')).toBeVisible();
  await expect(page.getByRole('button', { name: '°C · km/h' })).toHaveAttribute('aria-pressed', 'true');
});

test('loading, then no city found, with a retry', async ({ page }) => {
  let found = false;
  let release = () => {};
  const gate = new Promise<void>((resolve) => (release = resolve));
  await page.route(SEARCH, async (route) => {
    await gate;
    // Open-Meteo leaves `results` out when nothing matches.
    await json(route, found ? places('Qwerty') : { generationtime_ms: 0.4 });
  });
  await page.goto(APP);
  await search(page, 'Qwerty');
  await expect(page.getByRole('status')).toHaveText('Looking for “Qwerty”…');
  release();
  await expect(heading(page, 'No city found')).toBeVisible();
  found = true;
  await page.getByRole('button', { name: 'Retry' }).click();
  await expect(heading(page, 'Which “Qwerty”?')).toBeVisible();
});

const failures: [name: string, title: string, fail: (route: Route) => Promise<void>][] = [
  ['network failure', "Can't reach the weather service", (route) => route.abort('failed')],
  ['HTTP error', 'The weather service returned an error', (route) => json(route, { error: true, reason: 'x' }, 500)],
  ['malformed reply', 'The reply made no sense', (route) => json(route, { current: {} })],
  ['reply that is not JSON', 'The reply made no sense', (route) => route.fulfill({ headers, body: '<html>' })],
];

for (const [name, title, fail] of failures) {
  test(`${name} can be retried`, async ({ page }) => {
    await mock(page);
    await page.route(FORECAST, fail, { times: 1 });
    await page.goto(APP);
    await page.getByRole('button', { name: 'Lisbon' }).click();
    await expect(page.getByRole('alert')).toContainText(title);
    await page.getByRole('button', { name: 'Retry' }).click();
    await expect(heading(page, 'Lisbon')).toBeVisible();
  });
}

test('gives up on a silent service, and retry works', async ({ page }) => {
  await page.clock.install();
  await mock(page);
  let asked = 0;
  await page.route(SEARCH, (route) => (asked++ ? json(route, places('Bergen')) : undefined));
  await page.goto(APP);
  await search(page, 'Bergen');
  await expect.poll(() => asked).toBe(1);
  await page.clock.fastForward(9000);
  await expect(page.getByRole('alert')).toContainText('The weather service is too slow');
  await page.getByRole('button', { name: 'Retry' }).click();
  await expect(heading(page, 'Which “Bergen”?')).toBeVisible();
});

test('a slow old reply does not replace a newer one', async ({ page }) => {
  let release = () => {};
  const gate = new Promise<void>((resolve) => (release = resolve));
  let answeredSlow = false;
  await page.route(SEARCH, async (route) => {
    const name = new URL(route.request().url()).searchParams.get('name')!;
    if (name === 'Slow') await gate;
    await json(route, places(`${name} Town`)).catch(() => {}); // the page has cancelled it
    if (name === 'Slow') answeredSlow = true;
  });
  await page.goto(APP);
  await search(page, 'Slow');
  await expect(page.getByRole('status')).toContainText('Slow');
  await search(page, 'Fast');
  await expect(page.getByRole('button', { name: /Fast Town/ })).toBeVisible();
  release();
  await expect.poll(() => answeredSlow).toBe(true);
  await expect(page.getByRole('button', { name: /Fast Town/ })).toBeVisible();
  await expect(page.getByRole('button', { name: /Slow Town/ })).toHaveCount(0);
  await expect(page.getByRole('alert')).toHaveCount(0);
});

test('the unit switch is never clipped', async ({ page }) => {
  await mock(page);
  await page.goto(APP);
  const measure = () =>
    page.locator('.units').evaluate((box) => {
      const outer = box.getBoundingClientRect();
      const inner = [...box.querySelectorAll('button')].map((b) => b.getBoundingClientRect());
      return {
        // Only the box's own 2.5px borders may be left over.
        spare: outer.width - inner.reduce((sum, b) => sum + b.width, 0),
        inside: inner.every((b) => b.left >= outer.left && b.right <= outer.right),
        onScreen: outer.left >= 0 && outer.right <= window.innerWidth,
        cut: [...box.querySelectorAll('button')].some((b) => b.scrollWidth > b.clientWidth),
      };
    });
  const check = async (label: string) => {
    await page.evaluate(() => document.fonts.ready);
    const { spare, ...fit } = await measure();
    expect(fit, label).toEqual({ inside: true, onScreen: true, cut: false });
    expect(spare, label).toBeGreaterThanOrEqual(0);
    expect(spare, label).toBeLessThan(6);
  };
  const widths = [320, 390, 768, 960, 1024, 1100, 1199, 1200, 1280, 1920];
  for (const width of widths) {
    await page.setViewportSize({ width, height: 800 });
    await check(`${width}px`);
  }
  // WCAG 1.4.12 text spacing
  await page.addStyleTag({
    content: '* { line-height: 1.5 !important; letter-spacing: 0.12em !important; word-spacing: 0.16em !important; }',
  });
  for (const width of widths) {
    await page.setViewportSize({ width, height: 800 });
    await check(`${width}px with text spacing`);
  }
});

test('an empty search says what is missing', async ({ page }) => {
  await page.goto(APP);
  const field = page.getByRole('textbox', { name: 'City name' });
  await expect(field).not.toHaveAttribute('aria-invalid');
  await page.getByRole('button', { name: 'Search' }).click();
  await expect(page.getByRole('alert')).toHaveText('Type a city name first');
  await expect(field).toBeFocused();
  await expect(field).toHaveAttribute('aria-invalid', 'true');
  await expect(field).toHaveAccessibleDescription('Type a city name first');
  await page.keyboard.type('B');
  await expect(page.getByRole('alert')).toHaveCount(0);
  await expect(field).not.toHaveAttribute('aria-invalid');
  await expect(field).not.toHaveAttribute('aria-describedby');
  await field.fill('   ');
  await field.press('Enter');
  await expect(page.getByRole('alert')).toHaveText('Type a city name first');
});

test('the chosen unit shows in forced colors', async ({ page }) => {
  await page.emulateMedia({ forcedColors: 'active' });
  await page.goto(APP);
  const background = (name: string) => page.getByRole('button', { name }).evaluate((el) => getComputedStyle(el).backgroundColor);
  expect(await background('°C · km/h')).not.toBe(await background('°F · mph'));
});

const sizes = [
  ['desktop', 1280, 720],
  ['phone', 390, 844],
  ['small', 360, 740],
] as const;

for (const [label, width, height] of sizes) {
  test(`fits and looks right on ${label}`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    const fits = () => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth);
    const shot = async (name: string) => {
      await page.evaluate(() => document.fonts.ready);
      expect(await fits(), `${name} is wider than the screen`).toBe(true);
      await page.screenshot({ path: `screenshots/weather-${label}-${name}.png`, fullPage: true });
    };
    await mock(page);
    await page.goto(APP);
    await expect(heading(page, 'How is the sea air today?')).toBeVisible();
    await shot('welcome');
    await search(page, 'Bergen');
    await expect(heading(page, 'Which “Bergen”?')).toBeVisible();
    await shot('results');
    await page.getByRole('button', { name: /^Bergen Vestland/ }).click();
    await expect(heading(page, 'Bergen')).toBeVisible();
    await shot('day');
    await page.route(FORECAST, (route) => json(route, forecast(0, '2026-12-26T21:15')));
    await page.reload();
    await expect(heading(page, 'Bergen')).toBeVisible();
    await shot('night');
    await page.route(FORECAST, (route) => route.abort('failed'));
    await page.reload();
    await expect(page.getByRole('alert')).toBeVisible();
    await shot('error');
  });
}
