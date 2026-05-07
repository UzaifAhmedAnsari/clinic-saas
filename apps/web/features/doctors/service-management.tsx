'use client';

import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardHeader } from '@/components/ui/card';
import { StatusBadge } from '@/components/common/status-badge';
import { api } from '@/lib/api-client';
import { formatMoney } from '@/lib/utils';
import type { ClinicService } from './types';

type ServiceForm = { name: string; price: string; durationMins: string };
const empty: ServiceForm = { name: '', price: '80', durationMins: '30' };

export function ServiceManagement({ clinicId, services, onChanged }: { clinicId: string; services: ClinicService[]; onChanged: () => Promise<void> }) {
  const [rows, setRows] = useState(services);
  const [form, setForm] = useState<ServiceForm>(empty);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  useEffect(() => setRows(services), [services]);

  function body(value: ServiceForm) {
    return JSON.stringify({ name: value.name, price: Number(value.price), durationMins: Number(value.durationMins) });
  }

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setLoading(true);
    setError('');
    setNotice('');
    try {
      if (editingId) {
        await api<ClinicService>(`/clinics/${clinicId}/services/${editingId}`, { method: 'PATCH', body: body(form) });
        setNotice('Service updated.');
      } else {
        await api<ClinicService>(`/clinics/${clinicId}/services`, { method: 'POST', body: body(form) });
        setNotice('Service created.');
      }
      setForm(empty);
      setEditingId(null);
      await onChanged();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save service');
    } finally {
      setLoading(false);
    }
  }

  async function deactivate(id: string) {
    setError('');
    setNotice('');
    if (!window.confirm('Deactivate this service? Existing appointments stay linked, but it will not appear as active.')) return;
    try {
      await api<ClinicService>(`/clinics/${clinicId}/services/${id}`, { method: 'DELETE' });
      setNotice('Service deactivated.');
      await onChanged();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to deactivate service');
    }
  }

  function edit(row: ClinicService) {
    setEditingId(row.id);
    setForm({ name: row.name, price: String(row.price), durationMins: String(row.durationMins) });
  }

  return <div className="space-y-5">
    <form onSubmit={submit} className="grid gap-3 rounded-2xl border border-slate-200 bg-slate-50 p-4 md:grid-cols-[1fr_140px_140px_auto]">
      <label className="text-sm font-medium text-slate-700">Service name
        <input className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm" value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} required minLength={2} />
      </label>
      <label className="text-sm font-medium text-slate-700">Price
        <input className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm" type="number" min="0" step="0.01" value={form.price} onChange={(event) => setForm({ ...form, price: event.target.value })} required />
      </label>
      <label className="text-sm font-medium text-slate-700">Duration
        <input className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm" type="number" min="5" max="240" value={form.durationMins} onChange={(event) => setForm({ ...form, durationMins: event.target.value })} required />
      </label>
      <div className="flex items-end gap-2">
        <Button disabled={loading}>{loading ? 'Saving...' : editingId ? 'Update' : 'Add service'}</Button>
        {editingId ? <Button type="button" variant="secondary" onClick={() => { setEditingId(null); setForm(empty); }}>Cancel</Button> : null}
      </div>
    </form>

    {error ? <p className="rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</p> : null}
    {notice ? <p className="rounded-xl bg-emerald-50 p-3 text-sm text-emerald-700">{notice}</p> : null}

    <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
      {rows.map((service) => <Card key={service.id} className="p-4">
        <CardHeader title={service.name} description={`${service.durationMins} minute service`} action={<StatusBadge status={service.isActive ? 'ACTIVE' : 'INACTIVE'} />} />
        <p className="text-2xl font-bold text-ink">{formatMoney(service.price)}</p>
        <div className="mt-4 flex gap-2">
          <Button type="button" variant="secondary" onClick={() => edit(service)}>Edit</Button>
          {service.isActive ? <Button type="button" variant="danger" onClick={() => void deactivate(service.id)}>Deactivate</Button> : null}
        </div>
      </Card>)}
    </div>
  </div>;
}
