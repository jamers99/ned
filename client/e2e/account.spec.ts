import { expect, test } from './fixtures.ts';

test("the baby's name and pronouns come from Settings", async ({ app, page }) => {
  await expect(page.getByText('Kennedy', { exact: true })).toBeVisible();
  await app.button('Settings').click();
  await page.getByPlaceholder('Baby').fill('Ollie');
  await page.getByPlaceholder('Baby').press('Enter');
  await app.button('They / them').click();
  await page.getByLabel('Born').fill('2026-09-27');
  await expect(page.getByText('When they usually go down for the night.')).toBeVisible();
  await page.getByRole('button', { name: 'Close' }).click();

  await app.button('Insights').click();
  await expect(page.getByText('Ollie · 3 weeks')).toBeVisible();
  await expect(page.getByText('Nights follow feeds for now.', { exact: false })).toBeVisible();
  await app.button('Home').click();

  await expect(page.getByText('Ollie', { exact: true })).toBeVisible();
  await app.sleepButton.click();
  await expect(app.drawer.getByRole('button', { name: 'On their own' })).toBeVisible();
});

test.describe('fresh install', () => {
  test.use({ seeded: false });

  test('a new parent can create an account, with an invite code if they have one', async ({ app, page }) => {
    await page.getByRole('tab', { name: 'Create account' }).click();
    await expect(page.getByText('Invite code')).toBeVisible();
    await expect(page.getByText('Leave it empty to start a new log.')).toBeVisible();
    await expect(app.button('Create account')).toBeVisible();

    await page.getByRole('tab', { name: 'Sign in' }).click();
    await expect(page.getByText('Invite code')).toBeHidden();
  });

  test('a new log starts with the welcome, which fills in Settings', async ({ app, page }) => {
    await app.button('Try it without an account').click();
    await expect(page.getByRole('heading', { name: 'Welcome' })).toBeVisible();
    await page.getByPlaceholder('Baby').fill('Ollie');
    await app.button('He / him').click();
    await app.button('Bedtime less').click();
    await app.button('Bedtime less').click();
    await page.getByRole('group', { name: 'Track diapers' }).getByRole('button', { name: 'On' }).click();
    await app.button('Start').click();

    await expect(page.getByText('Ollie', { exact: true })).toBeVisible();
    await expect(page.locator('button.diaper')).toBeVisible();
    await app.button('Settings').click();
    await expect(page.getByPlaceholder('Baby')).toHaveValue('Ollie');
    await expect(page.locator('.setting', { hasText: 'Bedtime' })).toContainText('7:30 PM');
    await expect(page.getByRole('group', { name: 'Track diapers' }).getByRole('button', { name: 'On' }))
      .toHaveAttribute('aria-pressed', 'true');

    // Once is enough: opening the app again goes straight to Home.
    await page.reload();
    await expect(page.getByText('Ollie', { exact: true })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Welcome' })).toBeHidden();
  });
});
