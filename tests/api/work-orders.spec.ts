import { test, expect } from '../fixtures';
import { buildWorkOrder } from '../support/data';

test.describe('Work orders API: create, read, update, delete', () => {
  test('creating a work order stores exactly what was sent', async ({ userApi, cleanup }) => {
    const input = buildWorkOrder({ priority: 'High' });

    const res = await userApi.post('/work-orders', { data: input });

    expect(res.status()).toBe(201);
    const created = await res.json();
    cleanup.workOrder(created.id);
    // Check the whole object, not just the status code: server-set fields included.
    expect(created).toEqual({
      id: expect.any(Number),
      assetId: input.assetId,
      title: input.title,
      priority: 'High',
      status: 'Open', // default for a new work order
      createdBy: 'user', // taken from the login, not from the request
    });

    // Read it back to prove it was saved, not just echoed back.
    const fetched = await userApi.get(`/work-orders/${created.id}`);
    expect(fetched.status()).toBe(200);
    expect(await fetched.json()).toEqual(created);
  });

  test('the list includes a newly created work order', async ({ userApi, workOrder }) => {
    const res = await userApi.get('/work-orders');

    expect(res.status()).toBe(200);
    expect(await res.json()).toContainEqual(workOrder);
  });

  test('updating changes only the fields that were sent', async ({ userApi, workOrder }) => {
    const res = await userApi.put(`/work-orders/${workOrder.id}`, { data: { status: 'Done' } });

    expect(res.status()).toBe(200);
    const expected = { ...workOrder, status: 'Done' };
    expect(await res.json()).toEqual(expected);

    const fetched = await userApi.get(`/work-orders/${workOrder.id}`);
    expect(await fetched.json()).toEqual(expected);
  });

  test('an admin can delete a work order, and it is then gone', async ({ adminApi, workOrder }) => {
    const res = await adminApi.delete(`/work-orders/${workOrder.id}`);
    expect(res.status()).toBe(204);

    const fetched = await adminApi.get(`/work-orders/${workOrder.id}`);
    expect(fetched.status()).toBe(404);
    expect(await fetched.json()).toEqual({ error: 'Work order not found' });
  });

  test('asking for a work order that does not exist returns 404', async ({ userApi }) => {
    const res = await userApi.get('/work-orders/999999');

    expect(res.status()).toBe(404);
    expect(await res.json()).toEqual({ error: 'Work order not found' });
  });
});
