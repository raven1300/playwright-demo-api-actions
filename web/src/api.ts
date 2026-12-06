export const PRIORITIES = ['Low', 'Medium', 'High'] as const;
export const STATUSES = ['Open', 'In Progress', 'Done'] as const;

export interface WorkOrder {
  id: number;
  assetId: string;
  title: string;
  priority: (typeof PRIORITIES)[number];
  status: (typeof STATUSES)[number];
  createdBy: string;
}

export type WorkOrderInput = Omit<WorkOrder, 'id' | 'createdBy'>;

export interface Session {
  token: string;
  username: string;
  role: 'admin' | 'user';
}

// The session lives in localStorage, so Playwright's storageState can save and reuse it.
const SESSION_KEY = 'session';

export function loadSession(): Session | null {
  const raw = localStorage.getItem(SESSION_KEY);
  return raw ? (JSON.parse(raw) as Session) : null;
}

export function saveSession(session: Session | null) {
  if (session) localStorage.setItem(SESSION_KEY, JSON.stringify(session));
  else localStorage.removeItem(SESSION_KEY);
}

export class ApiError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

async function request<T>(method: string, path: string, body?: unknown): Promise<T> {
  const headers: Record<string, string> = {};
  const session = loadSession();
  if (session) headers.Authorization = `Bearer ${session.token}`;
  if (body !== undefined) headers['Content-Type'] = 'application/json';

  let res: Response;
  try {
    res = await fetch(`/api${path}`, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) });
  } catch {
    throw new ApiError(0, 'Cannot reach the server. Check your connection and try again.');
  }

  if (res.ok) return (res.status === 204 ? undefined : await res.json()) as T;

  // 4xx errors carry a message meant for the user; 5xx errors get a friendly generic one.
  if (res.status >= 500) throw new ApiError(res.status, 'Something went wrong on our side. Please try again.');
  const data = await res.json().catch(() => ({}));
  throw new ApiError(res.status, data.error ?? `Request failed (${res.status})`);
}

export const api = {
  login: (username: string, password: string) => request<Session>('POST', '/login', { username, password }),
  list: () => request<WorkOrder[]>('GET', '/work-orders'),
  create: (input: WorkOrderInput) => request<WorkOrder>('POST', '/work-orders', input),
  update: (id: number, input: WorkOrderInput) => request<WorkOrder>('PUT', `/work-orders/${id}`, input),
  remove: (id: number) => request<void>('DELETE', `/work-orders/${id}`),
};
