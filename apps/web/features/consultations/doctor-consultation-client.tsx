'use client';

import { useEffect, useState } from 'react';
import { FileText, Sparkles, UserRoundCheck } from 'lucide-react';
import { EmptyState } from '@/components/common/empty-state';
import { ErrorState } from '@/components/common/error-state';
import { LoadingSkeleton } from '@/components/common/loading-skeleton';
import { StatusBadge } from '@/components/common/status-badge';
import { StatCard } from '@/components/common/stat-card';
import { Button } from '@/components/ui/button';
import { Card, CardHeader } from '@/components/ui/card';
import type { Appointment } from '@/features/appointments/types';
import { api } from '@/lib/api-client';
import { formatDate } from '@/lib/utils';
import type { VisitNote } from './types';

export function DoctorConsultationClient({ appointmentId }: { appointmentId: string }) {
  const [appointment, setAppointment] = useState<Appointment | null>(null);
  const [note, setNote] = useState<VisitNote | null>(null);
  const [rawNotes, setRawNotes] = useState('');
  const [followUpDate, setFollowUpDate] = useState('');
  const [completeAppointment, setCompleteAppointment] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  async function load() {
    setLoading(true);
    setError('');
    try {
      const appointmentRow = await api<Appointment>(`/appointments/${appointmentId}`);
      const noteRow = await api<VisitNote | null>(`/appointments/${appointmentId}/visit-note`);
      setAppointment(appointmentRow);
      setNote(noteRow);
      setRawNotes(noteRow?.rawNotes ?? '');
      setFollowUpDate(noteRow?.followUpDate ? noteRow.followUpDate.slice(0, 10) : '');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load consultation workspace');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { void load(); }, [appointmentId]);

  async function saveNote() {
    setSaving(true);
    setError('');
    setNotice('');
    try {
      const saved = await api<VisitNote>(`/appointments/${appointmentId}/visit-note`, {
        method: 'POST',
        body: JSON.stringify({ rawNotes, followUpDate: followUpDate ? new Date(followUpDate).toISOString() : undefined, completeAppointment })
      });
      setNote(saved);
      setNotice(completeAppointment ? 'Consultation note saved and appointment completed.' : 'Consultation note saved.');
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save consultation note');
    } finally {
      setSaving(false);
    }
  }

  async function generateSummary() {
    if (!note?.id) return;
    setGenerating(true);
    setError('');
    setNotice('');
    try {
      const saved = await api<VisitNote>(`/visit-notes/${note.id}/ai-summary`, { method: 'POST', body: JSON.stringify({}) });
      setNote(saved);
      setNotice('Administrative AI summary generated.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to generate summary');
    } finally {
      setGenerating(false);
    }
  }

  if (loading) return <LoadingSkeleton />;
  if (error && !appointment) return <ErrorState message={error} />;
  if (!appointment) return <EmptyState title="Appointment not found" description="The consultation could not be loaded." />;

  return <div className="space-y-6">
    <div className="flex flex-wrap items-start justify-between gap-4"><div><h2 className="text-3xl font-bold tracking-tight text-ink">Consultation workspace</h2><p className="mt-1 text-sm text-muted">Save doctor notes, complete the appointment, and generate an administrative summary.</p></div><StatusBadge status={appointment.status} /></div>

    <div className="grid gap-4 md:grid-cols-3">
      <StatCard label="Patient" value={appointment.patient.user.name} icon={UserRoundCheck} helper={appointment.patient.user.email} />
      <StatCard label="Visit time" value={new Date(appointment.startTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} icon={FileText} helper={formatDate(appointment.startTime)} />
      <StatCard label="Service" value={appointment.service?.name ?? 'Consultation'} icon={Sparkles} helper={appointment.reason ?? 'No reason provided'} />
    </div>

    <Card><CardHeader title="Doctor note" description="Only record facts from the consultation. Patient-facing summaries are clearly marked as administrative only." action={<a className="text-sm font-semibold text-slate-700 hover:text-ink" href={`/doctor/patients/${appointment.patientId}`}>Open patient record</a>} />
      {error ? <p className="mb-4 rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</p> : null}
      {notice ? <p className="mb-4 rounded-xl bg-emerald-50 p-3 text-sm text-emerald-700">{notice}</p> : null}
      <textarea className="min-h-56 w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none ring-ink/10 focus:ring-4" value={rawNotes} onChange={(event) => setRawNotes(event.target.value)} placeholder="Enter consultation notes, observations, and admin follow-up details..." />
      <div className="mt-4 grid gap-4 md:grid-cols-[1fr_auto] md:items-end"><label className="text-sm font-medium text-slate-700">Follow-up date<input className="mt-2 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm" type="date" value={followUpDate} onChange={(event) => setFollowUpDate(event.target.value)} /></label><label className="flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm font-medium text-slate-700"><input type="checkbox" checked={completeAppointment} onChange={(event) => setCompleteAppointment(event.target.checked)} />Complete appointment</label></div>
      <div className="mt-5 flex flex-wrap gap-3"><Button type="button" disabled={saving || rawNotes.trim().length < 3} onClick={() => void saveNote()}>{saving ? 'Saving...' : 'Save note'}</Button><Button type="button" variant="secondary" disabled={generating || !note?.id} onClick={() => void generateSummary()}>{generating ? 'Generating...' : 'Generate AI summary'}</Button></div>
    </Card>

    <Card><CardHeader title="Administrative AI summary" description="The mock provider works without an API key; real providers can be added through the backend AI abstraction." />
      {note?.aiSummary ? <div className="whitespace-pre-wrap rounded-2xl border border-slate-200 bg-slate-50 p-4 text-sm leading-6 text-slate-700">{note.aiSummary}</div> : <EmptyState title="No summary yet" description="Save a note first, then generate an administrative AI summary." />}
    </Card>
  </div>;
}
