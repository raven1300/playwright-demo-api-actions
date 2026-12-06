import { FormEvent, useState } from 'react';
import { ApiError, PRIORITIES, STATUSES, WorkOrder, WorkOrderInput } from './api';

interface Props {
  existing?: WorkOrder; // set when editing
  onSave: (input: WorkOrderInput) => Promise<void>;
  onCancel: () => void;
}

export function WorkOrderForm({ existing, onSave, onCancel }: Props) {
  const [assetId, setAssetId] = useState(existing?.assetId ?? '');
  const [title, setTitle] = useState('') // DELIBERATE BUG for the demo: should be existing?.title ?? '';
  const [priority, setPriority] = useState<WorkOrderInput['priority']>(existing?.priority ?? 'Medium');
  const [status, setStatus] = useState<WorkOrderInput['status']>(existing?.status ?? 'Open');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const heading = existing ? 'Edit work order' : 'New work order';

  async function submit(e: FormEvent) {
    e.preventDefault();
    setError('');
    setSaving(true);
    try {
      // No browser-side checks on purpose: the server's validation message is shown to the user.
      await onSave({ assetId, title, priority, status });
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not save the work order');
      setSaving(false);
    }
  }

  return (
    <form onSubmit={submit} aria-labelledby="form-heading" className="card" noValidate>
      <h2 id="form-heading">{heading}</h2>
      <label>
        Asset ID
        <input value={assetId} onChange={(e) => setAssetId(e.target.value)} placeholder="e.g. PUMP-001" />
      </label>
      <label>
        Title
        <input value={title} onChange={(e) => setTitle(e.target.value)} />
      </label>
      <div className="row">
        <label>
          Priority
          <select value={priority} onChange={(e) => setPriority(e.target.value as WorkOrderInput['priority'])}>
            {PRIORITIES.map((p) => <option key={p}>{p}</option>)}
          </select>
        </label>
        <label>
          Status
          <select value={status} onChange={(e) => setStatus(e.target.value as WorkOrderInput['status'])}>
            {STATUSES.map((s) => <option key={s}>{s}</option>)}
          </select>
        </label>
      </div>
      {error && <p role="alert" className="error">{error}</p>}
      <div className="actions">
        <button type="submit" disabled={saving}>{saving ? 'Saving…' : 'Save'}</button>
        <button type="button" className="secondary" onClick={onCancel}>Cancel</button>
      </div>
    </form>
  );
}
