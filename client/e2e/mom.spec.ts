import { at, expect, test, type App } from './fixtures.ts';

const total = (app: App) => app.page.locator('.water .total');

test.beforeEach(async ({ app }) => {
  await app.button('Mom').click();
});

test('one tap logs a bottle, and Undo takes it back', async ({ app, page }) => {
  await expect(total(app)).toHaveText('32 oz');
  await app.button('Add 16 oz').click();
  await expect(total(app)).toHaveText('48 oz');
  await expect(page.getByText('Last finished 1:00 PM')).toBeVisible();
  await app.button('Undo').click();
  await expect(total(app)).toHaveText('32 oz');
  await expect(page.getByText('Last finished 11:20 AM')).toBeVisible();
});

test('a new bottle size counts from now on, and leaves earlier ones alone', async ({ app, page }) => {
  await app.button('Bottle size').click();
  const size = page.getByLabel('Bottle ounces');
  // Less than an ounce isn't a bottle, so the box goes back.
  await size.fill('0');
  await size.press('Enter');
  await expect(size).toHaveValue('16');
  await size.fill('24.9');
  await size.press('Enter');
  await app.button('Bottle size less').click();
  await app.button('Add 23.9 oz').click();
  await expect(total(app)).toHaveText('55.9 oz');

  await page.reload();
  await app.button('Mom').click();
  await expect(app.button('Add 23.9 oz')).toBeVisible();
  await expect(total(app)).toHaveText('55.9 oz');
});

test('the last one is corrected in place', async ({ app, page }) => {
  await app.button('Add 16 oz').click();
  await app.button('Change').click();
  await app.button('12 oz').click();
  await expect(total(app)).toHaveText('44 oz');
  await page.getByLabel('Last ounces').fill('9');
  await page.getByLabel('Last ounces').press('Enter');
  await app.pickTime('Finished at', '12:05');
  await app.button('Done').click();
  await expect(page.locator('.last')).toContainText('Last finished 12:05 PM');
  await expect(page.locator('.last')).toContainText('9 oz');
  await expect(total(app)).toHaveText('41 oz');
});

test('a double tap on Done keeps the entry', async ({ app }) => {
  await app.button('Change').click();
  await app.button('12 oz').click();
  await app.button('Done').dblclick();
  await expect(total(app)).toHaveText('28 oz');
});

test('a glass tapped right after typing shows in the box too', async ({ app, page }) => {
  await app.button('Change').click();
  await page.getByLabel('Last ounces').fill('9');
  await app.button('16 oz').click();
  await expect(total(app)).toHaveText('32 oz');
  await expect(page.getByLabel('Last ounces')).toHaveValue('16');
});

test('the entry being fixed stays the same one when its time moves it behind another', async ({ app, page }) => {
  await app.button('Add 16 oz').click();
  await app.button('Change').click();
  await app.pickTime('Finished at', '10:00');
  await app.button('Amount more').click();
  await expect(total(app)).toHaveText('49 oz');
  await app.button('Day').click();
  await expect(page.locator('.event', { hasText: 'Water · 17 oz' })).toContainText('10:00 AM');
});

test("Mom's water is in Day's list and total, and opens to edit", async ({ app, page }) => {
  await app.button('Add 16 oz').click();
  await app.button('Day').click();
  const tile = page.locator('.total.water');
  await expect(tile).toContainText('48 oz');
  await expect(page.getByText('Water · 16 oz')).toHaveCount(3);
  await page.getByText('Water · 16 oz').last().click();
  await app.button('Amount more').click();
  await app.done();
  await expect(page.getByText('Water · 16.5 oz')).toBeVisible();
  await expect(tile).toContainText('48.5 oz');
});

test("Insights averages Mom's week against the one before", async ({ app, page }) => {
  await app.button('Insights').click();
  const card = page.locator('.stat', { hasText: "Mom's water" });
  await expect(card).toContainText('69 oz a day');
  await expect(card).toContainText('53 oz the week before');
  await card.click();
  await expect(total(app)).toHaveText('32 oz');
});

test('a medicine is typed once, then offered again', async ({ app, page }) => {
  const card = page.getByRole('button', { name: /^Meds & vitamins/ });
  const what = page.getByRole('textbox', { name: 'Medicine', exact: true });
  await expect(card).toContainText('5h 40m ago · Prenatal vitamin');
  await card.click();
  await expect(what).toBeFocused();
  await expect(app.button('Ibuprofen 400mg')).toBeVisible();
  await what.fill('Vitamin D');
  await app.button('Save').click();
  await expect(card).toContainText('just now · Vitamin D');

  await card.click();
  await what.fill('vit');
  await app.button('Vitamin D').click();
  await expect(what).toHaveValue('Vitamin D');
  await app.pickTime('Medicine time', '09:00');
  await app.button('Save').click();
  await app.button('Day').click();
  await expect(page.locator('.event', { hasText: 'Vitamin D' })).toHaveCount(2);

  // The baby's notes and Mom's medicines are offered apart.
  await app.button('Home').click();
  await app.button('Note').click();
  await expect(app.button('Vitamin D')).toHaveCount(0);
});

test("a pump starts from last time's amount, and Day lists it", async ({ app, page }) => {
  const card = page.getByRole('button', { name: /^Pump/ });
  await expect(card).toContainText('2h 15m ago · 4.5 oz');
  await card.click();
  await app.button('Amount more').click();
  await app.pickTime('Pumped at', '12:30');
  await app.button('Save').click();
  await expect(card).toContainText('30m ago · 5 oz');

  await app.button('Day').click();
  const row = page.locator('.event', { hasText: 'Pumped · 5 oz' });
  await expect(row).toContainText('12:30 PM');
  await expect(page.locator('.total').filter({ hasText: 'feeds' })).toContainText('3 feeds');
  await row.click();
  await page.getByLabel('Ounces', { exact: true }).fill('4.1');
  await page.getByLabel('Ounces', { exact: true }).press('Enter');
  await app.button('Amount less').click();
  await app.done();
  await expect(page.getByText('Pumped · 3.6 oz')).toBeVisible();
});

test.describe('a night', () => {
  test.use({ startAt: at(18, '21:00') });

  test("water during a waking counts today, and isn't listed as the baby's", async ({ app, page }) => {
    await app.button('Home').click();
    await app.sleepButton.click();
    await app.wait(60);
    await app.button("She's awake").click();
    await app.button('Close').click();
    await app.button('Mom').click();
    await app.button('Add 16 oz').click();
    await expect(total(app)).toHaveText('48 oz');
    await app.button('Home').click();
    await app.sleepButton.click();
    await expect(app.drawer.getByText('Water')).toHaveCount(0);
    await app.button('Close').click();
    await app.button('Day').click();
    await expect(page.locator('.total.water')).toContainText('48 oz');
    await expect(page.locator('.during').last()).toContainText('Water · 16 oz');
  });
});
