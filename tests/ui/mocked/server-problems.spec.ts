import { test, expect } from '../../fixtures';
import { uniqueTitle } from '../../support/data';

// page.route() intercepts the browser's calls to the API, so we can make them slow or fail
// on demand: failure paths that are hard to trigger with a real server.
const WORK_ORDERS = '**/api/work-orders'; // used for both loading the list (GET) and creating (POST)

/** A delay the test controls: the request waits until release() is called. No timing guesswork. */
function holdRequests() {
  let release!: () => void;
  const released = new Promise<void>((resolve) => (release = resolve));
  return { released, release };
}

test.describe('When the API is slow or failing', () => {
  test('a slow list shows a loading message until the data arrives', async ({ page, workOrdersPage }) => {
    const { released, release } = holdRequests();
    await page.route(WORK_ORDERS, async (route) => {
      await released;
      await route.continue();
    });

    await workOrdersPage.goto();
    await expect(workOrdersPage.loading).toHaveText('Loading work orders…');
    await expect(workOrdersPage.table).toBeHidden();

    release();
    await expect(workOrdersPage.loading).toBeHidden();
    await expect(workOrdersPage.table).toBeVisible();
  });

  test('a slow save disables the Save button so it cannot be clicked twice', async ({ page, workOrdersPage, cleanup }) => {
    const title = uniqueTitle('Slow save');
    cleanup.workOrderTitled(title); // this save really reaches the server, so clean it up

    const { released, release } = holdRequests();
    await page.route(WORK_ORDERS, async (route) => {
      if (route.request().method() !== 'POST') return route.fallback();
      await released;
      await route.continue();
    });

    await workOrdersPage.goto();
    const form = await workOrdersPage.startNew();
    await form.fill({ assetId: 'PUMP-010', title });
    await form.save();

    await expect(form.saveButton).toBeDisabled();
    await expect(form.saveButton).toHaveText('Saving…');

    release();
    await expect(form.root).toBeHidden();
    await expect(workOrdersPage.row(title)).toBeVisible();
  });

  test('a server error on loading shows a friendly message, and Try again recovers', async ({ page, workOrdersPage }) => {
    // Fail only the first request; after that, requests reach the real API again.
    await page.route(
      WORK_ORDERS,
      (route) => route.fulfill({ status: 500, json: { error: 'DB connection lost at db.ts:42' } }),
      { times: 1 },
    );

    await workOrdersPage.goto();
    await expect(workOrdersPage.errorBanner).toContainText('Something went wrong on our side. Please try again.');
    await expect(workOrdersPage.errorBanner).not.toContainText('db.ts'); // server internals are not shown to users
    await expect(workOrdersPage.table).toBeHidden();

    await workOrdersPage.tryAgainButton.click();
    await expect(workOrdersPage.errorBanner).toBeHidden();
    await expect(workOrdersPage.table).toBeVisible();
  });

  test('a server error on save keeps the form open with what the user typed', async ({ page, workOrdersPage }) => {
    const title = uniqueTitle('Server error');
    await page.route(WORK_ORDERS, (route) =>
      route.request().method() === 'POST' ? route.fulfill({ status: 500, json: {} }) : route.fallback(),
    );

    await workOrdersPage.goto();
    const form = await workOrdersPage.startNew();
    await form.fill({ assetId: 'PUMP-500', title });
    await form.save();

    await expect(form.error).toHaveText('Something went wrong on our side. Please try again.');
    await expect(form.title).toHaveValue(title);
    await expect(form.saveButton).toBeEnabled(); // the user can simply try again
  });
});
