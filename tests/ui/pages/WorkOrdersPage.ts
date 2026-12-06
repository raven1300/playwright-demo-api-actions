import { Locator, Page } from '@playwright/test';

type FormValues = Partial<{ assetId: string; title: string; priority: string; status: string }>;

/** The add/edit form. It is part of the work orders page, so it lives in the same file. */
export class WorkOrderForm {
  readonly root: Locator;
  readonly assetId: Locator;
  readonly title: Locator;
  readonly priority: Locator;
  readonly status: Locator;
  readonly saveButton: Locator;
  readonly cancelButton: Locator;
  readonly error: Locator;

  constructor(page: Page, name: 'New work order' | 'Edit work order') {
    this.root = page.getByRole('form', { name });
    this.assetId = this.root.getByLabel('Asset ID');
    this.title = this.root.getByLabel('Title');
    this.priority = this.root.getByLabel('Priority');
    this.status = this.root.getByLabel('Status');
    this.saveButton = this.root.getByRole('button', { name: /Save|Saving/ });
    this.cancelButton = this.root.getByRole('button', { name: 'Cancel' });
    this.error = this.root.getByRole('alert');
  }

  /** Fills only the fields that are given. */
  async fill(values: FormValues) {
    if (values.assetId !== undefined) await this.assetId.fill(values.assetId);
    if (values.title !== undefined) await this.title.fill(values.title);
    if (values.priority !== undefined) await this.priority.selectOption(values.priority);
    if (values.status !== undefined) await this.status.selectOption(values.status);
  }

  async save() {
    await this.saveButton.click();
  }
}

export class WorkOrdersPage {
  readonly signedInAs: Locator;
  readonly signOutButton: Locator;
  readonly newButton: Locator;
  readonly table: Locator;
  readonly loading: Locator;
  readonly errorBanner: Locator;
  readonly tryAgainButton: Locator;
  readonly newForm: WorkOrderForm;
  readonly editForm: WorkOrderForm;

  constructor(readonly page: Page) {
    this.signedInAs = page.getByText(/Signed in as/);
    this.signOutButton = page.getByRole('button', { name: 'Sign out' });
    this.newButton = page.getByRole('button', { name: 'New work order' });
    this.table = page.getByRole('table', { name: 'Work orders' });
    this.loading = page.getByRole('status');
    this.errorBanner = page.getByRole('alert').filter({ has: page.getByRole('button', { name: 'Try again' }) });
    this.tryAgainButton = page.getByRole('button', { name: 'Try again' });
    this.newForm = new WorkOrderForm(page, 'New work order');
    this.editForm = new WorkOrderForm(page, 'Edit work order');
  }

  async goto() {
    await this.page.goto('/');
  }

  /** The table row for the work order with this exact title. */
  row(title: string) {
    return this.table.getByRole('row').filter({ has: this.page.getByRole('cell', { name: title, exact: true }) });
  }

  /** The cells of that row: ID, asset, title, priority, status, created by, actions. */
  cells(title: string) {
    return this.row(title).getByRole('cell');
  }

  editButton(title: string) {
    return this.page.getByRole('button', { name: `Edit ${title}`, exact: true });
  }

  deleteButton(title: string) {
    return this.page.getByRole('button', { name: `Delete ${title}`, exact: true });
  }

  async startNew() {
    await this.newButton.click();
    return this.newForm;
  }

  async startEdit(title: string) {
    await this.editButton(title).click();
    return this.editForm;
  }
}
