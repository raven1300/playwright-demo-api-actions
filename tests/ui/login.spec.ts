import { test, expect } from '../fixtures';
import { USERS } from '../support/settings';

test.describe('Signing in', () => {
  // Unlike the other UI tests, these start logged out.
  test.use({ storageState: { cookies: [], origins: [] } });

  test('a user can sign in and sees the work orders', async ({ loginPage, workOrdersPage }) => {
    await loginPage.goto();
    await loginPage.login(USERS.user.username, USERS.user.password);

    await expect(workOrdersPage.signedInAs).toHaveText('Signed in as user (user)');
    await expect(workOrdersPage.table).toBeVisible();
  });

  test('a wrong password shows an error and stays on the sign-in page', async ({ loginPage, workOrdersPage }) => {
    await loginPage.goto();
    await loginPage.login(USERS.user.username, 'wrong-password');

    await expect(loginPage.error).toHaveText('Wrong username or password');
    await expect(loginPage.signInButton).toBeVisible();
    await expect(workOrdersPage.table).toBeHidden();
  });
});

test('signing out returns to the sign-in page', async ({ page, loginPage, workOrdersPage }) => {
  await workOrdersPage.goto();
  await workOrdersPage.signOutButton.click();

  await expect(loginPage.signInButton).toBeVisible();
  // The login is really gone, not just hidden: a reload stays on the sign-in page.
  await page.reload();
  await expect(loginPage.signInButton).toBeVisible();
});
