import { test, expect } from '../fixtures';
import { buildWorkOrder } from '../support/data';

test.describe('Validation: bad input returns 400 with a clear message', () => {
  // One test per rule. "undefined" leaves the field out of the request.
  const invalidInputs = [
    { problem: 'the title is missing', change: { title: undefined }, error: 'Title is required' },
    { problem: 'the title is only spaces', change: { title: '   ' }, error: 'Title is required' },
    { problem: 'the title is 101 characters', change: { title: 'x'.repeat(101) }, error: 'Title must be 100 characters or fewer' },
    { problem: 'the asset ID is missing', change: { assetId: undefined }, error: 'Asset ID is required' },
    { problem: 'the priority is missing', change: { priority: undefined }, error: 'Priority must be one of: Low, Medium, High' },
    { problem: 'the priority is not allowed', change: { priority: 'Urgent' }, error: 'Priority must be one of: Low, Medium, High' },
    { problem: 'the status is not allowed', change: { status: 'Closed' }, error: 'Status must be one of: Open, In Progress, Done' },
  ];

  for (const { problem, change, error } of invalidInputs) {
    test(`create is rejected when ${problem}`, async ({ userApi }) => {
      const res = await userApi.post('/work-orders', { data: buildWorkOrder(change) });

      expect(res.status()).toBe(400);
      expect(await res.json()).toEqual({ error });
    });
  }

  test('a title of exactly 100 characters is accepted (boundary)', async ({ userApi, cleanup }) => {
    const title = 'x'.repeat(100);

    const res = await userApi.post('/work-orders', { data: buildWorkOrder({ title }) });

    expect(res.status()).toBe(201);
    const created = await res.json();
    cleanup.workOrder(created.id);
    expect(created.title).toBe(title);
  });

  test('a rejected work order is not saved', async ({ userApi }) => {
    const input = buildWorkOrder({ priority: 'Urgent' });

    const res = await userApi.post('/work-orders', { data: input });
    expect(res.status()).toBe(400);

    const list = await (await userApi.get('/work-orders')).json();
    expect(list.map((wo: { assetId: string }) => wo.assetId)).not.toContain(input.assetId);
  });

  test('an invalid update is rejected and the work order is unchanged', async ({ userApi, workOrder }) => {
    const res = await userApi.put(`/work-orders/${workOrder.id}`, { data: { title: '', priority: 'Low' } });

    expect(res.status()).toBe(400);
    expect(await res.json()).toEqual({ error: 'Title is required' });

    const fetched = await userApi.get(`/work-orders/${workOrder.id}`);
    expect(await fetched.json()).toEqual(workOrder);
  });

  test('a body that is not valid JSON returns 400', async ({ userApi }) => {
    const res = await userApi.post('/work-orders', {
      headers: { 'Content-Type': 'application/json' },
      data: '{ this is not json',
    });

    expect(res.status()).toBe(400);
    expect(await res.json()).toEqual({ error: 'Request body is not valid JSON' });
  });
});
