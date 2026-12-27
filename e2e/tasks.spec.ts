import { expect, type Locator, type Page, test } from '@playwright/test';

const URL = '/projects/tasks/index.html';
let errors: string[];

test.beforeEach(async ({ page }) => {
  errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
});
test.afterEach(() => expect(errors).toEqual([]));

const column = (page: Page, name: 'To do' | 'Doing' | 'Done') => page.getByRole('region', { name });
const titles = (page: Page, name: 'To do' | 'Doing' | 'Done') => column(page, name).locator('.card-title');
const handle = (page: Page, title: string) => page.getByRole('button', { name: `Move “${title}”` });
const live = (page: Page) => page.getByRole('status');

async function addTask(page: Page, name: 'To do' | 'Doing' | 'Done', title: string) {
  const input = page.getByRole('textbox', { name: `New task in ${name}` });
  await input.fill(title);
  await input.press('Enter');
}

async function centre(target: Locator) {
  const box = (await target.boundingBox())!;
  return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
}

const DRAG = 'Drag this card to Doing';
const NORI = 'Order more nori';
const SALMON = 'Slice the salmon for the lunch rush';

test('shows examples first, then keeps what the visitor does', async ({ page }) => {
  await page.goto(URL);
  await expect(titles(page, 'To do')).toHaveText([`${DRAG}Sample`, `${NORI}Sample`]);
  await expect(page.getByRole('link', { name: 'Back to restaurant' })).toHaveAttribute(
    'href',
    '../../index.html#/project/tasks',
  );
  await page.screenshot({ path: 'screenshots/tasks-desktop.png', fullPage: true });

  await addTask(page, 'Doing', '  Grate   the wasabi ');
  await expect(titles(page, 'Doing')).toHaveText([`${SALMON}Sample`, 'Grate the wasabi']);
  await addTask(page, 'Doing', '   ');
  await expect(column(page, 'Doing').getByRole('alert')).toHaveText('Write a few words first, then add it.');
  await expect(titles(page, 'Doing')).toHaveCount(2);

  await page.reload();
  await expect(titles(page, 'Doing')).toHaveText([`${SALMON}Sample`, 'Grate the wasabi']);

  const remove = page.getByRole('button', { name: /^Delete/ });
  for (let left = await remove.count(); left > 0; left--) await remove.first().click();
  await expect(page.locator('.card')).toHaveCount(0);
  await page.reload();
  await expect(page.getByText('Finished tasks are served here.', { exact: false })).toBeVisible();
  await expect(page.locator('.card')).toHaveCount(0);
  await page.screenshot({ path: 'screenshots/tasks-empty.png', fullPage: true });
});

test('edits inline: Enter saves, Esc cancels, empty is refused', async ({ page }) => {
  await page.goto(URL);
  const edit = page.getByRole('button', { name: `Edit “${NORI}”` });
  const input = page.getByRole('textbox', { name: 'Task title' });

  await edit.click();
  await expect(input).toBeFocused();
  await expect(input).toHaveAttribute('maxlength', '120');
  await input.fill('Something else');
  await input.press('Escape');
  await expect(titles(page, 'To do').nth(1)).toHaveText(`${NORI}Sample`);
  await expect(edit).toBeFocused();

  await edit.click();
  await input.fill('   ');
  await input.press('Enter');
  await expect(page.getByRole('alert')).toContainText('A task needs a few words.');
  await input.fill('Order nori and tea');
  await input.press('Enter');
  await expect(titles(page, 'To do').nth(1)).toHaveText('Order nori and tea');
  await expect(page.getByRole('button', { name: 'Edit “Order nori and tea”' })).toBeFocused();
});

test('delete can be undone', async ({ page }) => {
  await page.goto(URL);
  await page.getByRole('button', { name: `Delete “${DRAG}”` }).click();
  await expect(titles(page, 'To do')).toHaveText([`${NORI}Sample`]);
  const undo = page.getByRole('button', { name: 'Undo' });
  await expect(undo).toBeFocused();
  await page.screenshot({ path: 'screenshots/tasks-undo.png' });
  await undo.press('Enter');
  await expect(titles(page, 'To do')).toHaveText([`${DRAG}Sample`, `${NORI}Sample`]);
  await expect(handle(page, DRAG)).toBeFocused();
});

test('moves by keyboard with announcements, and Esc restores', async ({ page }) => {
  await page.goto(URL);
  const grip = handle(page, DRAG);
  await grip.focus();
  await grip.press('Space');
  await expect(live(page)).toContainText('Picked up');
  await expect(live(page)).toContainText('To do, position 1 of 2');
  await page.keyboard.press('ArrowDown');
  await expect(live(page)).toContainText('To do, position 2 of 2');
  await page.keyboard.press('ArrowRight');
  await expect(live(page)).toContainText('Doing, position 2 of 2');
  await expect(grip).toBeFocused();
  await page.screenshot({ path: 'screenshots/tasks-keyboard.png' });
  await page.keyboard.press('Escape');
  await expect(live(page)).toContainText('Move cancelled.');
  await expect(titles(page, 'To do')).toHaveText([`${DRAG}Sample`, `${NORI}Sample`]);
  await expect(grip).toBeFocused();

  await grip.press('Enter');
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('ArrowRight'); // already in the last column
  await page.keyboard.press('ArrowUp');
  await page.keyboard.press('Enter');
  await expect(live(page)).toContainText('Dropped');
  await expect(titles(page, 'Done').first()).toHaveText(`${DRAG}Sample`);
  await expect(grip).toBeFocused();
  await expect(grip).toHaveAttribute('aria-pressed', 'false');

  // Tabbing away gives the card back.
  await grip.press('Enter');
  await page.keyboard.press('ArrowLeft');
  await page.keyboard.press('Tab');
  await expect(titles(page, 'Done').first()).toHaveText(`${DRAG}Sample`);
});

test('moves with the "Move to" buttons', async ({ page }) => {
  await page.goto(URL);
  const toggle = page.getByRole('button', { name: `Move to… “${NORI}”` });
  await toggle.click();
  await page.getByRole('button', { name: 'Up', exact: true }).click();
  await expect(titles(page, 'To do')).toHaveText([`${NORI}Sample`, `${DRAG}Sample`]);
  await toggle.click();
  await page.getByRole('group').getByRole('button', { name: 'Done' }).click();
  await expect(titles(page, 'Done').last()).toHaveText(`${NORI}Sample`);
  await expect(toggle).toBeFocused();
  await toggle.click();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('group')).toHaveCount(0);
});

test('two open tabs keep each other’s changes', async ({ page, context }) => {
  await page.goto(URL);
  const other = await context.newPage();
  other.on('pageerror', (e) => errors.push(e.message));
  other.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  await other.goto(URL);

  await addTask(page, 'To do', 'From tab A');
  await expect(titles(other, 'To do').last()).toHaveText('From tab A');
  await addTask(other, 'To do', 'From tab B');
  await expect(titles(page, 'To do').last()).toHaveText('From tab B');
  await page.reload();
  await expect(titles(page, 'To do')).toHaveText([`${DRAG}Sample`, `${NORI}Sample`, 'From tab A', 'From tab B']);

  // An edit under way keeps its text while the other tab moves or deletes the card.
  await page.getByRole('button', { name: `Edit “${NORI}”` }).click();
  const input = page.getByRole('textbox', { name: 'Task title' });
  await input.fill('Half typed');
  await other.getByRole('button', { name: `Move to… “${NORI}”` }).click();
  await other.getByRole('group').getByRole('button', { name: 'Done' }).click();
  await expect(column(page, 'Done').locator('.editor')).toBeVisible();
  await expect(input).toHaveValue('Half typed');
  await other.getByRole('button', { name: `Delete “${NORI}”` }).click();
  await expect(column(other, 'Done').locator('.card')).toHaveCount(1);
  await expect(input).toHaveValue('Half typed');
  await input.press('Enter');
  await expect(titles(other, 'Done').last()).toHaveText('Half typed');

  // A card carried by keyboard stays carried, and drops into the newest board.
  const grip = handle(page, DRAG);
  await grip.press('Enter');
  await page.keyboard.press('ArrowRight');
  await addTask(other, 'Doing', 'Added meanwhile');
  await expect(titles(page, 'Doing')).toContainText(['Added meanwhile']);
  await expect(grip).toHaveAttribute('aria-pressed', 'true');
  await expect(grip).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(titles(other, 'Doing')).toContainText([DRAG, 'Added meanwhile']);

  // Carried here, deleted there.
  await grip.press('Enter');
  await other.getByRole('button', { name: `Delete “${DRAG}”` }).click();
  await expect(grip).toHaveCount(0);
  await expect(page.locator('.keys')).toHaveCount(0);
  await page.locator('h1').click();
});

test('editing a second card saves the first', async ({ page }) => {
  await page.goto(URL);
  await page.getByRole('button', { name: `Edit “${DRAG}”` }).click();
  await page.getByRole('textbox', { name: 'Task title' }).fill('Typed and left');
  await page.getByRole('button', { name: `Edit “${NORI}”` }).click();
  await expect(page.getByRole('textbox', { name: 'Task title' })).toHaveValue(NORI);
  await expect(page.getByRole('textbox', { name: 'Task title' })).toBeFocused();
  await expect(titles(page, 'To do').first()).toHaveText('Typed and left');
  // A blank title is not worth keeping: the old one stays.
  await page.getByRole('textbox', { name: 'Task title' }).fill('  ');
  await page.getByRole('button', { name: `Edit “${SALMON}”` }).click();
  await expect(titles(page, 'To do').last()).toHaveText(`${NORI}Sample`);
});

test('deleting a carried card ends the move', async ({ page }) => {
  await page.goto(URL);
  await handle(page, DRAG).press('Enter');
  // As a screen reader may: a click with no pointer event before it.
  await page.getByRole('button', { name: `Delete “${DRAG}”` }).dispatchEvent('click');
  await expect(page.getByRole('button', { name: 'Undo' })).toBeFocused();
  await expect(page.locator('.keys')).toHaveCount(0);
  await page.locator('h1').click();
  await page.getByRole('button', { name: 'Undo' }).click();
  await expect(titles(page, 'To do')).toHaveText([`${DRAG}Sample`, `${NORI}Sample`]);
});

test('drags with the mouse between and inside columns', async ({ page }) => {
  await page.goto(URL);
  const start = await centre(handle(page, DRAG));
  const salmon = await centre(column(page, 'Doing').locator('.card').first());

  await page.mouse.move(start.x, start.y);
  await page.mouse.down();
  await page.mouse.move(salmon.x, salmon.y + 20, { steps: 8 });
  await expect(column(page, 'Doing').locator('.slot')).toBeVisible();
  await page.screenshot({ path: 'screenshots/tasks-dragging.png' });
  await page.mouse.up();
  await expect(titles(page, 'Doing')).toHaveText([`${SALMON}Sample`, `${DRAG}Sample`]);
  await expect(handle(page, DRAG)).toBeFocused();

  // Back above the salmon.
  const from = await centre(handle(page, DRAG));
  const above = (await column(page, 'Doing').locator('.card').first().boundingBox())!;
  await page.mouse.move(from.x, from.y);
  await page.mouse.down();
  await page.mouse.move(above.x + 60, above.y + 5, { steps: 8 });
  await page.mouse.up();
  await expect(titles(page, 'Doing')).toHaveText([`${DRAG}Sample`, `${SALMON}Sample`]);
});

test('Esc and losing the window put a dragged card back', async ({ page }) => {
  await page.goto(URL);
  const start = await centre(handle(page, DRAG));
  const done = await centre(column(page, 'Done').locator('.card').first());
  const before = [`${DRAG}Sample`, `${NORI}Sample`];

  await page.mouse.move(start.x, start.y);
  await page.mouse.down();
  await page.mouse.move(done.x, done.y, { steps: 5 });
  await expect(page.locator('.ghost')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.locator('.ghost')).toHaveCount(0);
  await page.mouse.up();
  await expect(titles(page, 'To do')).toHaveText(before);

  await page.mouse.move(start.x, start.y);
  await page.mouse.down();
  await page.mouse.move(done.x, done.y, { steps: 5 });
  await expect(page.locator('.ghost')).toBeVisible();
  // Losing the window mid-drag. A finger's pointercancel is tested below.
  await page.evaluate(() => window.dispatchEvent(new Event('blur')));
  await expect(page.locator('.ghost')).toHaveCount(0);
  await page.mouse.up();
  await expect(titles(page, 'To do')).toHaveText(before);
});

test.describe('on a phone', () => {
  test.use({ viewport: { width: 360, height: 740 }, hasTouch: true });

  /** A finger on the grip, as pointer events, which every browser can make. */
  async function finger(page: Page, type: string, x: number, y: number, target = 'window') {
    await page.evaluate(
      ([type, x, y, target]) => {
        const init = { pointerId: 7, pointerType: 'touch', isPrimary: true, button: 0, buttons: 1 };
        const to = target === 'window' ? window : document.querySelector(target as string)!;
        to.dispatchEvent(
          new PointerEvent(type as string, { ...init, clientX: x as number, clientY: y as number, bubbles: true }),
        );
      },
      [type, x, y, target],
    );
  }

  test('drags by finger, scrolls near the edge and cancels', async ({ page }) => {
    await page.goto(URL);
    const grip = '[data-focus="handle:sample-1"]';
    await expect(page.locator(grip)).toHaveCSS('touch-action', 'none');
    await expect(column(page, 'To do').locator('.card').first()).toHaveCSS('touch-action', 'auto');

    const start = await centre(page.locator(grip));
    await finger(page, 'pointerdown', start.x, start.y, grip);
    await finger(page, 'pointermove', start.x, 735);
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(200);
    await finger(page, 'pointercancel', start.x, 735);
    await expect(page.locator('.ghost')).toHaveCount(0);
    await expect(titles(page, 'To do')).toHaveText([`${DRAG}Sample`, `${NORI}Sample`]);

    await page.evaluate(() => window.scrollTo(0, 0));
    const from = await centre(page.locator(grip));
    await column(page, 'Doing').locator('.card').first().scrollIntoViewIfNeeded();
    const scrolled = await page.evaluate(() => window.scrollY);
    const target = await centre(column(page, 'Doing').locator('.card').first());
    await finger(page, 'pointerdown', from.x, from.y - scrolled, grip);
    await finger(page, 'pointermove', target.x, Math.min(target.y + 15, 660));
    await expect(column(page, 'Doing').locator('.slot')).toBeVisible();
    await page.screenshot({ path: 'screenshots/tasks-phone-drag.png' });
    await finger(page, 'pointerup', target.x, target.y);
    await expect(column(page, 'Doing').locator('.card')).toHaveCount(2);
    await expect(column(page, 'To do').locator('.card')).toHaveCount(1);
  });

  test('fits 360px, wraps long words, keeps text as text and has big targets', async ({ page }) => {
    await page.goto(URL);
    await addTask(page, 'To do', `<img src=x onerror=alert(1)> ${'nigiri'.repeat(30)}`);
    await expect(titles(page, 'To do').last()).toContainText('<img src=x onerror=alert(1)>');
    await expect(page.locator('.card img')).toHaveCount(0);
    await page.getByRole('button', { name: `Move to… “${NORI}”` }).click();
    await page.getByRole('button', { name: `Delete “${DRAG}”` }).click();
    await page.getByRole('button', { name: `Move to… “${NORI}”` }).click();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(360);
    for (const target of await page.locator('button, a, input').all()) {
      const box = (await target.boundingBox())!;
      expect(Math.min(box.width, box.height)).toBeGreaterThanOrEqual(44);
    }
    await page.screenshot({ path: 'screenshots/tasks-phone.png', fullPage: true });
  });
});

test('survives damaged saved data', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('sushi.tasks', '{"todo":[{"id":"a","title":"Kept"},5],'));
  await page.goto(URL);
  await expect(page.getByRole('alert')).toContainText('could not be read');
  await expect(page.locator('.card')).toHaveCount(0);
  await addTask(page, 'To do', 'Still works');
  await expect(titles(page, 'To do')).toHaveText(['Still works']);
});

test('works when storage is blocked', async ({ page }) => {
  await page.addInitScript(() =>
    Object.defineProperty(window, 'localStorage', {
      get: () => {
        throw new DOMException('blocked', 'SecurityError');
      },
    }),
  );
  await page.goto(URL);
  await expect(page.getByRole('alert')).toContainText('not letting the board save');
  await addTask(page, 'To do', 'Only for now');
  await expect(titles(page, 'To do')).toHaveCount(3);
});

test('another tab can restore or delete the task at hand', async ({ page, context }) => {
  await page.goto(URL);
  const other = await context.newPage();
  await other.goto(URL);

  // Deleted here, but saved again there: an old Undo must not bring back the old text.
  await other.getByRole('button', { name: /^Edit/ }).first().click();
  await other.getByRole('textbox', { name: 'Task title' }).fill('Newer text');
  await page.getByRole('button', { name: /^Delete/ }).first().click();
  await expect(page.getByRole('button', { name: 'Undo' })).toBeVisible();
  await other.keyboard.press('Enter');
  await expect(titles(page, 'To do').first()).toHaveText('Newer text');
  await expect(page.getByRole('button', { name: 'Undo' })).toHaveCount(0);

  await handle(page, 'Newer text').focus();
  await page.keyboard.press('Space');
  await other.getByRole('button', { name: /^Delete/ }).first().click();
  await expect(page.getByText('That task was deleted in another tab.')).toBeAttached();
  await expect(page.locator('[data-focus^="add:"]').first()).toBeFocused();
});
