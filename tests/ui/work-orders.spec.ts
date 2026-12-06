import { test, expect } from '../fixtures';
import { uniqueTitle } from '../support/data';
import { AUTH_FILE } from '../support/settings';

// These tests start logged in as the normal user (saved login state, see playwright.config.ts).
// Data they need is created through the API first, which is faster and more reliable than clicking.

test.describe('Work orders screen', () => {
  test('a user can create a work order', async ({ page, workOrdersPage, cleanup }) => {
    const title = uniqueTitle('Replace bearing');
    cleanup.workOrderTitled(title);

    await workOrdersPage.goto();
    const form = await workOrdersPage.startNew();
    await form.fill({ assetId: 'PUMP-007', title, priority: 'High' });
    await form.save();

    await expect(form.root).toBeHidden();
    // Reload to prove it was saved on the server, not just shown on screen.
    await page.reload();
    await expect(workOrdersPage.cells(title)).toHaveText([/\d+/, 'PUMP-007', title, 'High', 'Open', 'user', 'Edit']);
  });

  test('a user can edit a work order', async ({ workOrder, workOrdersPage }) => {
    const newTitle = uniqueTitle('Updated');

    await workOrdersPage.goto();
    const form = await workOrdersPage.startEdit(workOrder.title);
    await expect(form.title).toHaveValue(workOrder.title); // the form opens with the current values
    await form.fill({ title: newTitle, status: 'In Progress' });
    await form.save();

    await expect(form.root).toBeHidden();
    await expect(workOrdersPage.cells(newTitle)).toHaveText([
      String(workOrder.id), workOrder.assetId, newTitle, workOrder.priority, 'In Progress', 'user', 'Edit',
    ]);
    await expect(workOrdersPage.row(workOrder.title)).toHaveCount(0);
  });

  test('an empty title shows the validation message and keeps what the user typed', async ({ workOrdersPage }) => {
    await workOrdersPage.goto();
    const form = await workOrdersPage.startNew();
    await form.fill({ assetId: 'VALVE-12', title: '' });
    await form.save();

    // The message comes from the server, so this also proves the UI shows API errors.
    await expect(form.error).toHaveText('Title is required');
    await expect(form.root).toBeVisible();
    await expect(form.assetId).toHaveValue('VALVE-12');
  });

  test('a normal user does not see a delete button', async ({ workOrder, workOrdersPage }) => {
    await workOrdersPage.goto();

    await expect(workOrdersPage.editButton(workOrder.title)).toBeVisible();
    await expect(workOrdersPage.deleteButton(workOrder.title)).toHaveCount(0);
  });
});

test.describe('Work orders screen as admin', () => {
  test.use({ storageState: AUTH_FILE.admin });

  test('an admin can delete a work order after confirming', async ({ page, workOrder, workOrdersPage }) => {
    await workOrdersPage.goto();
    page.once('dialog', async (dialog) => {
      expect(dialog.message()).toBe(`Delete "${workOrder.title}"?`);
      await dialog.accept();
    });
    await workOrdersPage.deleteButton(workOrder.title).click();

    await expect(workOrdersPage.row(workOrder.title)).toHaveCount(0);
  });
});
