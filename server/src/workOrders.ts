export const PRIORITIES = ['Low', 'Medium', 'High'] as const;
export const STATUSES = ['Open', 'In Progress', 'Done'] as const;

export type Priority = (typeof PRIORITIES)[number];
export type Status = (typeof STATUSES)[number];

export interface WorkOrder {
  id: number;
  assetId: string;
  title: string;
  priority: Priority;
  status: Status;
  createdBy: string;
}

export type WorkOrderInput = Pick<WorkOrder, 'assetId' | 'title' | 'priority' | 'status'>;

export const TITLE_MAX = 100;

/**
 * Checks the request body. Returns an error message, or null if it is valid.
 * With partial = true (used by PUT), only the fields that are sent are checked.
 */
export function validate(body: any, partial = false): string | null {
  if (body === null || typeof body !== 'object') return 'Request body must be a JSON object';

  const has = (key: string) => body[key] !== undefined;

  if (!partial || has('title')) {
    if (typeof body.title !== 'string' || body.title.trim() === '') return 'Title is required';
    if (body.title.trim().length > TITLE_MAX) return `Title must be ${TITLE_MAX} characters or fewer`;
  }
  if (!partial || has('assetId')) {
    if (typeof body.assetId !== 'string' || body.assetId.trim() === '') return 'Asset ID is required';
  }
  if (!partial || has('priority')) {
    if (!PRIORITIES.includes(body.priority)) return `Priority must be one of: ${PRIORITIES.join(', ')}`;
  }
  if (has('status')) {
    if (!STATUSES.includes(body.status)) return `Status must be one of: ${STATUSES.join(', ')}`;
  }
  return null;
}

// In-memory store
let workOrders: WorkOrder[] = [];
let nextId = 1;

function seed() {
  workOrders = [
    { id: 1, assetId: 'PUMP-001', title: 'Replace worn seal on main pump', priority: 'High', status: 'Open', createdBy: 'admin' },
    { id: 2, assetId: 'PIPE-114', title: 'Inspect corrosion on pipe section', priority: 'Medium', status: 'In Progress', createdBy: 'user' },
  ];
  nextId = 3;
}
seed();

export const store = {
  list: () => workOrders,
  get: (id: number) => workOrders.find((w) => w.id === id),
  create(input: WorkOrderInput, createdBy: string): WorkOrder {
    const wo: WorkOrder = {
      id: nextId++,
      assetId: input.assetId.trim(),
      title: input.title.trim(),
      priority: input.priority,
      status: input.status ?? 'Open',
      createdBy,
    };
    workOrders.push(wo);
    return wo;
  },
  update(id: number, input: Partial<WorkOrderInput>): WorkOrder | undefined {
    const wo = workOrders.find((w) => w.id === id);
    if (!wo) return undefined;
    if (input.title !== undefined) wo.title = input.title.trim();
    if (input.assetId !== undefined) wo.assetId = input.assetId.trim();
    if (input.priority !== undefined) wo.priority = input.priority;
    if (input.status !== undefined) wo.status = input.status;
    return wo;
  },
  remove(id: number): boolean {
    const before = workOrders.length;
    workOrders = workOrders.filter((w) => w.id !== id);
    return workOrders.length < before;
  },
  reset: seed,
};
