import { randomUUID } from 'node:crypto';
import type { WorkOrderInput } from '../../server/src/workOrders';

/** A title no other test will use, so tests can run in parallel without clashing. */
export function uniqueTitle(label = 'Repair') {
  return `${label} ${randomUUID().slice(0, 8)}`;
}

/** A valid work order body. Pass overrides to change (or break) single fields. */
export function buildWorkOrder(overrides: Record<string, unknown> = {}): WorkOrderInput {
  return {
    assetId: `PUMP-${randomUUID().slice(0, 4).toUpperCase()}`,
    title: uniqueTitle(),
    priority: 'Medium',
    ...overrides,
  } as WorkOrderInput;
}
