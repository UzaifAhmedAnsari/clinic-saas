'use client';

import { useEffect, useMemo, useState } from 'react';
import { CalendarClock } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardHeader } from '@/components/ui/card';
import { EmptyState } from '@/components/common/empty-state';
import { StatusBadge } from '@/components/common/status-badge';
import { api } from '@/lib/api-client';
import { formatDate } from '@/lib/utils';
import type { ClinicService, DoctorAvailability, DoctorSlot } from './types';
import { dayNames } from './types';

type AvailabilityForm = { dayOfWeek: string; startTime: string; endTime: string; slotMins: string; isActive: boolean };
const blank: AvailabilityForm = { dayOfWeek: '1', startTime: '09:00', endTime: '17:00', slotMins: '30', isActive: true };

export function AvailabilityEditor({ doctorId, initialAvailability, services = [] }: { doctorId: string; initialAvailability: DoctorAvailability[]; services?: ClinicService[] }) {
  const [availability, setAvailability] = useState(initialAvailability);
  const [form, setForm] = useState<AvailabilityForm>(blank);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [slotDate, setSlotDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [serviceId, setServiceId] = useState('');
  const [slots, setSlots] = useState<DoctorSlot[]>([]);
  const [loading, setLoading] = useState(false);
  const [slotLoading, setSlotLoading] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  useEffect(() => setAvailability(initialAvailability), [initialAvailability, doctorId]);

  const grouped = useMemo(() => {
    return dayNames.map((name, index) => ({ name, rows: availability.filter((row) => row.dayOfWeek === index).sort((a, b) => a.startTime.localeCompare(b.startTime)) }));
  }, [availability]);

  async function refresh() {
    const rows = await api<DoctorAvailability[]>(`/doctors/${doctorId}/availability`);
    setAvailability(rows);
  }

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setLoading(true);
    setError('');
    setNotice('');
    const payload = { dayOfWeek: Number(form.dayOfWeek), startTime: form.startTime, endTime: form.endTime, slotMins: Number(form.slotMins), isActive: form.isActive };
    try {
      if (editingId) {
        await api<DoctorAvailability>(`/doctors/${doctorId}/availability/${editingId}`, { method: 'PATCH', body: JSON.stringify(payload) });
        setNotice('Availability updated.');
      } else {
        await api<DoctorAvailability>(`/doctors/${doctorId}/availability`, { method: 'POST', body: JSON.stringify(payload) });
        setNotice('Availability created.');
      }
      setForm(blank);
      setEditingId(null);
      await refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save availability');
    } finally {
      setLoading(false);
    }
  }

  function edit(row: DoctorAvailability) {
    setEditingId(row.id);
    setForm({ dayOfWeek: String(row.dayOfWeek), startTime: row.startTime, endTime: row.endTime, slotMins: String(row.slotMins), isActive: row.isActive });
  }

  async function remove(id: string) {
    setError('');
    setNotice('');
    if (!window.confirm('Delete this availability block?')) return;
    try {
      await api(`/doctors/${doctorId}/availability/${id}`, { method: 'DELETE' });
      setNotice('Availability deleted.');
      await refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to delete availability');
    }
  }

  async function previewSlots() {
    setSlotLoading(true);
    setError('');
    try {
      const params = new URLSearchParams({ date: slotDate });
      if (serviceId) params.set('serviceId', serviceId);
      const data = await api<DoctorSlot[]>(`/doctors/${doctorId}/slots?${params.toString()}`);
      setSlots(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load slots');
    } finally {
      setSlotLoading(false);
    }
  }

  return <div className="space-y-5">
    <form onSubmit={submit} className="grid gap-3 rounded-2xl border border-slate-200 bg-slate-50 p-4 md:grid-cols-[160px_130px_130px_130px_140px_auto]">
      <label className="text-sm font-medium text-slate-700">Day
        <select className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm" value={form.dayOfWeek} onChange={(event) => setForm({ ...form, dayOfWeek: event.target.value })}>{dayNames.map((day, index) => <option key={day} value={index}>{day}</option>)}</select>
      </label>
      <label className="text-sm font-medium text-slate-700">Start
        <input className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm" type="time" value={form.startTime} onChange={(event) => setForm({ ...form, startTime: event.target.value })} required />
      </label>
      <label className="text-sm font-medium text-slate-700">End
        <input className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm" type="time" value={form.endTime} onChange={(event) => setForm({ ...form, endTime: event.target.value })} required />
      </label>
      <label className="text-sm font-medium text-slate-700">Slot mins
        <input className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm" type="number" min="5" max="240" value={form.slotMins} onChange={(event) => setForm({ ...form, slotMins: event.target.value })} required />
      </label>
      <label className="flex items-end gap-2 pb-2 text-sm font-medium text-slate-700"><input type="checkbox" checked={form.isActive} onChange={(event) => setForm({ ...form, isActive: event.target.checked })} /> Active</label>
      <div className="flex items-end gap-2"><Button disabled={loading}>{loading ? 'Saving...' : editingId ? 'Update' : 'Add block'}</Button>{editingId ? <Button type="button" variant="secondary" onClick={() => { setEditingId(null); setForm(blank); }}>Cancel</Button> : null}</div>
    </form>

    {error ? <p className="rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</p> : null}
    {notice ? <p className="rounded-xl bg-emerald-50 p-3 text-sm text-emerald-700">{notice}</p> : null}

    <div className="grid gap-3 lg:grid-cols-2">
      {grouped.map((group) => <Card key={group.name} className="p-4">
        <CardHeader title={group.name} description={group.rows.length ? `${group.rows.length} availability block${group.rows.length === 1 ? '' : 's'}` : 'No hours configured'} />
        {group.rows.length === 0 ? <p className="text-sm text-muted">Unavailable</p> : <div className="space-y-3">
          {group.rows.map((row) => <div key={row.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-3">
            <div><p className="font-semibold text-ink">{row.startTime} – {row.endTime}</p><p className="text-xs text-muted">{row.slotMins} minute slots</p></div>
            <div className="flex items-center gap-2"><StatusBadge status={row.isActive ? 'ACTIVE' : 'INACTIVE'} /><Button type="button" variant="secondary" onClick={() => edit(row)}>Edit</Button><Button type="button" variant="danger" onClick={() => void remove(row.id)}>Delete</Button></div>
          </div>)}
        </div>}
      </Card>)}
    </div>

    <Card>
      <CardHeader title="Slot preview" description="Validate generated bookable slots from availability and service duration." action={<CalendarClock className="h-5 w-5 text-cyan-600" />} />
      <div className="grid gap-3 md:grid-cols-[180px_1fr_auto]">
        <label className="text-sm font-medium text-slate-700">Date
          <input className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm" type="date" value={slotDate} onChange={(event) => setSlotDate(event.target.value)} />
        </label>
        <label className="text-sm font-medium text-slate-700">Service duration
          <select className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm" value={serviceId} onChange={(event) => setServiceId(event.target.value)}>
            <option value="">Default 30 minutes</option>
            {services.filter((service) => service.isActive).map((service) => <option key={service.id} value={service.id}>{service.name} · {service.durationMins} mins</option>)}
          </select>
        </label>
        <div className="flex items-end"><Button type="button" onClick={() => void previewSlots()} disabled={slotLoading}>{slotLoading ? 'Loading...' : 'Preview slots'}</Button></div>
      </div>
      {slots.length === 0 ? <div className="mt-4"><EmptyState title="No slot preview yet" description="Choose a date and preview the generated slots for this doctor." /></div> : <div className="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
        {slots.map((slot) => <div key={slot.startTime} className="rounded-xl border border-slate-200 bg-white p-3 text-sm">
          <p className="font-semibold text-ink">{formatDate(slot.startTime)} – {new Date(slot.endTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</p>
          <p className={slot.available ? 'text-emerald-700' : 'text-red-700'}>{slot.available ? 'Available' : slot.reason ?? 'Unavailable'}</p>
        </div>)}
      </div>}
    </Card>
  </div>;
}
