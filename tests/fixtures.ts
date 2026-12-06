import { test as base, expect, APIRequestContext, PlaywrightWorkerArgs } from '@playwright/test';
import type { WorkOrder } from '../server/src/workOrders';
import { buildWorkOrder } from './support/data';
import { API_URL, Role, USERS } from './support/settings';
import { LoginPage } from './ui/pages/LoginPage';
import { WorkOrdersPage } from './ui/pages/WorkOrdersPage';

type WorkerFixtures = {
  /** One login token per role, shared by all tests in a worker. */
  tokens: Record<Role, string>;
};

type TestFixtures = {
  /** API client with no login. */
  anonApi: APIRequestContext;
  /** API client logged in as the normal user. */
  userApi: APIRequestContext;
  /** API client logged in as the admin. */
  adminApi: APIRequestContext;
  /**
   * Register data this test created; it is deleted after the test, even if the test fails.
   * Use workOrderTitled() for work orders created through the UI, where the test never sees the id.
   */
  cleanup: { workOrder(id: number): void; workOrderTitled(title: string): void };
  /** A brand-new work order, created through the API for this test only and deleted afterwards. */
  workOrder: WorkOrder;
  /** Page Objects */
  loginPage: LoginPage;
  workOrdersPage: WorkOrdersPage;
};

function apiClient(playwright: PlaywrightWorkerArgs['playwright'], token?: string) {
  return playwright.request.newContext({
    baseURL: API_URL,
    extraHTTPHeaders: token ? { Authorization: `Bearer ${token}` } : {},
  });
}

async function login(playwright: PlaywrightWorkerArgs['playwright'], role: Role) {
  const api = await apiClient(playwright);
  const res = await api.post('/login', { data: USERS[role] });
  expect(res.status(), `login as ${role}`).toBe(200);
  const { token } = await res.json();
  await api.dispose();
  return token as string;
}

export const test = base.extend<TestFixtures, WorkerFixtures>({
  tokens: [
    async ({ playwright }, use) => {
      await use({ admin: await login(playwright, 'admin'), user: await login(playwright, 'user') });
    },
    { scope: 'worker' },
  ],

  anonApi: async ({ playwright }, use) => {
    const api = await apiClient(playwright);
    await use(api);
    await api.dispose();
  },

  userApi: async ({ playwright, tokens }, use) => {
    const api = await apiClient(playwright, tokens.user);
    await use(api);
    await api.dispose();
  },

  adminApi: async ({ playwright, tokens }, use) => {
    const api = await apiClient(playwright, tokens.admin);
    await use(api);
    await api.dispose();
  },

  cleanup: async ({ adminApi }, use) => {
    const ids: number[] = [];
    const titles: string[] = [];
    await use({ workOrder: (id) => ids.push(id), workOrderTitled: (title) => titles.push(title) });

    // Everything after use() is the teardown: it runs when the test ends, pass or fail.
    if (titles.length > 0) {
      const all: WorkOrder[] = await (await adminApi.get('/work-orders')).json();
      ids.push(...all.filter((wo) => titles.includes(wo.title)).map((wo) => wo.id));
    }
    for (const id of ids) {
      const res = await adminApi.delete(`/work-orders/${id}`);
      // 404 is fine: the test may have deleted it itself.
      expect([204, 404], `clean up work order ${id}`).toContain(res.status());
    }
  },

  workOrder: async ({ userApi, cleanup }, use) => {
    const res = await userApi.post('/work-orders', { data: buildWorkOrder() });
    expect(res.status(), 'create work order for test').toBe(201);
    const workOrder = await res.json();
    cleanup.workOrder(workOrder.id);
    await use(workOrder);
  },

  loginPage: async ({ page }, use) => {
    await use(new LoginPage(page));
  },

  workOrdersPage: async ({ page }, use) => {
    await use(new WorkOrdersPage(page));
  },
});

export { expect };
