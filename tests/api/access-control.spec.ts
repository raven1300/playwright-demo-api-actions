import { test, expect } from '../fixtures';
import { USERS } from '../support/settings';

test.describe('Access control: 401 (who are you?) vs 403 (not allowed)', () => {
  test('logging in returns a token and the user role', async ({ anonApi }) => {
    const res = await anonApi.post('/login', { data: USERS.user });

    expect(res.status()).toBe(200);
    expect(await res.json()).toEqual({ token: expect.any(String), username: 'user', role: 'user' });
  });

  test('logging in with a wrong password returns 401', async ({ anonApi }) => {
    const res = await anonApi.post('/login', { data: { username: 'user', password: 'wrong' } });

    expect(res.status()).toBe(401);
    expect(await res.json()).toEqual({ error: 'Wrong username or password' });
  });

  // Every protected endpoint must refuse a request with no login.
  const endpoints = [
    { method: 'GET', path: '/work-orders' },
    { method: 'GET', path: '/work-orders/1' },
    { method: 'POST', path: '/work-orders' },
    { method: 'PUT', path: '/work-orders/1' },
    { method: 'DELETE', path: '/work-orders/1' },
  ];
  for (const { method, path } of endpoints) {
    test(`${method} ${path} without a token returns 401`, async ({ anonApi }) => {
      const res = await anonApi.fetch(path, { method });

      expect(res.status()).toBe(401);
      expect(await res.json()).toEqual({ error: 'Not logged in or token is invalid' });
    });
  }

  test('a made-up token returns 401', async ({ anonApi }) => {
    const res = await anonApi.get('/work-orders', { headers: { Authorization: 'Bearer not-a-real-token' } });

    expect(res.status()).toBe(401);
  });

  test('a normal user gets 403 on delete, and the work order is kept', async ({ userApi, workOrder }) => {
    const res = await userApi.delete(`/work-orders/${workOrder.id}`);

    expect(res.status()).toBe(403);
    expect(await res.json()).toEqual({ error: 'Only an admin can do this' });

    const stillThere = await userApi.get(`/work-orders/${workOrder.id}`);
    expect(stillThere.status()).toBe(200);
  });
});
