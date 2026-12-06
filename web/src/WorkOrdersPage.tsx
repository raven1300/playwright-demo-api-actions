import { useCallback, useEffect, useState } from 'react';
import { api, ApiError, Session, WorkOrder, WorkOrderInput } from './api';
import { WorkOrderForm } from './WorkOrderForm';

type FormState = { mode: 'closed' } | { mode: 'new' } | { mode: 'edit'; workOrder: WorkOrder };

export function WorkOrdersPage({ session, onLogout }: { session: Session; onLogout: () => void }) {
  const [workOrders, setWorkOrders] = useState<WorkOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [form, setForm] = useState<FormState>({ mode: 'closed' });

  // A 401 means the session is no longer valid: go back to the login page.
  const handleError = useCallback(
    (err: unknown) => {
      if (err instanceof ApiError && err.status === 401) return onLogout();
      setError(err instanceof ApiError ? err.message : 'Something went wrong');
    },
    [onLogout],
  );

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      setWorkOrders(await api.list());
    } catch (err) {
      handleError(err);
    } finally {
      setLoading(false);
    }
  }, [handleError]);

  useEffect(() => {
    load();
  }, [load]);

  async function save(input: WorkOrderInput) {
    if (form.mode === 'edit') await api.update(form.workOrder.id, input);
    else await api.create(input);
    setForm({ mode: 'closed' });
    await load();
  }

  async function remove(wo: WorkOrder) {
    if (!window.confirm(`Delete "${wo.title}"?`)) return;
    try {
      await api.remove(wo.id);
      await load();
    } catch (err) {
      handleError(err);
    }
  }

  return (
    <main>
      <header className="topbar">
        <h1>Work Orders</h1>
        <span>
          Signed in as <strong>{session.username}</strong> ({session.role})
        </span>
        <button className="secondary" onClick={onLogout}>Sign out</button>
      </header>

      <div className="toolbar">
        <button onClick={() => setForm({ mode: 'new' })} disabled={form.mode !== 'closed'}>
          New work order
        </button>
      </div>

      {form.mode !== 'closed' && (
        <WorkOrderForm
          key={form.mode === 'edit' ? form.workOrder.id : 'new'}
          existing={form.mode === 'edit' ? form.workOrder : undefined}
          onSave={save}
          onCancel={() => setForm({ mode: 'closed' })}
        />
      )}

      {error && (
        <div role="alert" className="error banner">
          {error} <button className="secondary" onClick={load}>Try again</button>
        </div>
      )}

      {loading ? (
        <p role="status">Loading work orders…</p>
      ) : (
        !error && (
          <table aria-label="Work orders">
            <thead>
              <tr>
                <th>ID</th>
                <th>Asset</th>
                <th>Title</th>
                <th>Priority</th>
                <th>Status</th>
                <th>Created by</th>
                <th><span className="visually-hidden">Actions</span></th>
              </tr>
            </thead>
            <tbody>
              {workOrders.length === 0 && (
                <tr><td colSpan={7}>No work orders yet.</td></tr>
              )}
              {workOrders.map((wo) => (
                <tr key={wo.id}>
                  <td>{wo.id}</td>
                  <td>{wo.assetId}</td>
                  <td>{wo.title}</td>
                  <td><span className={`badge ${wo.priority.toLowerCase()}`}>{wo.priority}</span></td>
                  <td>{wo.status}</td>
                  <td>{wo.createdBy}</td>
                  <td className="actions">
                    <button className="secondary" aria-label={`Edit ${wo.title}`} onClick={() => setForm({ mode: 'edit', workOrder: wo })}>
                      Edit
                    </button>
                    {session.role === 'admin' && (
                      <button className="danger" aria-label={`Delete ${wo.title}`} onClick={() => remove(wo)}>
                        Delete
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )
      )}
    </main>
  );
}
