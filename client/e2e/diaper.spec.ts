import { at, expect, test, type App } from './fixtures.ts';

async function trackDiapers(app: App) {
  await app.button('Settings').click();
  await app.page.getByRole('group', { name: 'Track diapers' }).getByRole('button', { name: 'On' }).click();
  await app.button('Close').click();
}

test('diapers are off until Settings turns them on, then log in one tap', async ({ app, page }) => {
  const card = page.locator('button.diaper');
  await expect(card).toBeHidden();
  await trackDiapers(app);

  // One changed a while ago, logged late.
  await card.click();
  await app.pickTime('Changed at', '12:15');
  await app.button('Both').click();
  await expect(card).toContainText('Wet and dirty · 45m ago');

  await card.click();
  await app.button('Wet').click();
  await expect(card).toContainText('Wet · just now');

  await app.button('Day').click();
  await expect(page.getByText('Diaper · wet', { exact: true })).toBeVisible();
  await expect(page.getByText('Diaper · wet and dirty')).toBeVisible();
  await expect(page.locator('.total.diapers')).toContainText('2 diapers');
  await expect(page.locator('.total.diapers')).toContainText('2 wet · 1 dirty');

  await page.getByText('Diaper · wet', { exact: true }).click();
  await app.button('Dirty').click();
  await app.done();
  await expect(page.getByText('Diaper · dirty')).toBeVisible();
  await expect(page.locator('.total.diapers')).toContainText('1 wet · 2 dirty');
});

test.describe('a night', () => {
  test.use({ startAt: at(18, '21:00') });

  test('a diaper during a waking goes back to the drawer', async ({ app, page }) => {
    await trackDiapers(app);
    await app.sleepButton.click();
    await app.wait(120);
    await app.button("She's awake").click();

    await app.drawer.getByRole('button', { name: 'Diaper', exact: true }).click();
    await app.button('Wet').click();
    await expect(app.drawer.getByText('Diaper · wet')).toBeVisible();
    await app.button('Soothing').click();
    await expect(app.drawer).toContainText('1 waking so far');
  });
});
