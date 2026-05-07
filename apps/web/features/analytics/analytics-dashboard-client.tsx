'use client';

import { useEffect, useMemo, useState } from 'react';
import { Area, AreaChart, Bar, BarChart, CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Activity, BarChart3, BrainCircuit, CalendarDays, DollarSign, RefreshCw, TimerReset, UsersRound } from 'lucide-react';
import { EmptyState } from '@/components/common/empty-state';
import { ErrorState } from '@/components/common/error-state';
import { LoadingSkeleton } from '@/components/common/loading-skeleton';
import { StatCard } from '@/components/common/stat-card';
import { Button } from '@/components/ui/button';
import { Card, CardHeader } from '@/components/ui/card';
import { AiOutputCard } from '@/features/ai/ai-output-card';
import type { AiWorkflowResponse } from '@/features/ai/types';
import type { Clinic } from '@/features/clinics/types';
import { api } from '@/lib/api-client';
import type { AnalyticsOverview, AppointmentAnalytics, DoctorAnalytics, RevenueAnalytics } from './types';

function money(value?: number | null) {
  return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }).format(value ?? 0);
}

function number(value?: number | null) {
  return new Intl.NumberFormat('en-US', { maximumFractionDigits: 1 }).format(value ?? 0);
}

function label(value: string) {
  return value.replaceAll('_', ' ').toLowerCase().replace(/\b\w/g, (char) => char.toUpperCase());
}

function query(dateFrom: string, dateTo: string) {
  return `dateFrom=${encodeURIComponent(dateFrom)}&dateTo=${encodeURIComponent(dateTo)}`;
}

export function AnalyticsDashboardClient() {
  const [clinics, setClinics] = useState<Clinic[]>([]);
  const [clinicId, setClinicId] = useState('');
  const [dateFrom, setDateFrom] = useState(() => new Date(Date.now() - 29 * 24 * 60 * 60_000).toISOString().slice(0, 10));
  const [dateTo, setDateTo] = useState(() => new Date().toISOString().slice(0, 10));
  const [overview, setOverview] = useState<AnalyticsOverview | null>(null);
  const [appointments, setAppointments] = useState<AppointmentAnalytics | null>(null);
  const [revenue, setRevenue] = useState<RevenueAnalytics | null>(null);
  const [doctors, setDoctors] = useState<DoctorAnalytics | null>(null);
  const [aiResult, setAiResult] = useState<AiWorkflowResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState('');

  const selectedClinic = useMemo(() => clinics.find((clinic) => clinic.id === clinicId), [clinics, clinicId]);

  async function loadClinicOptions(currentClinicId = clinicId) {
    const rows = await api<Clinic[]>('/clinics');
    setClinics(rows);
    const nextClinicId = currentClinicId || rows[0]?.id || '';
    setClinicId(nextClinicId);
    return nextClinicId;
  }

  async function loadAnalytics(nextClinicId = clinicId) {
    if (!nextClinicId) return;
    setRefreshing(true);
    setError('');
    try {
      const params = query(dateFrom, dateTo);
      const [overviewData, appointmentData, revenueData, doctorData] = await Promise.all([
        api<AnalyticsOverview>(`/clinics/${nextClinicId}/analytics/overview?${params}`),
        api<AppointmentAnalytics>(`/clinics/${nextClinicId}/analytics/appointments?${params}`),
        api<RevenueAnalytics>(`/clinics/${nextClinicId}/analytics/revenue?${params}`).catch(() => null),
        api<DoctorAnalytics>(`/clinics/${nextClinicId}/analytics/doctors?${params}`)
      ]);
      setOverview(overviewData);
      setAppointments(appointmentData);
      setRevenue(revenueData);
      setDoctors(doctorData);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load analytics');
    } finally {
      setRefreshing(false);
    }
  }

  async function boot() {
    setLoading(true);
    setError('');
    try {
      const nextClinicId = await loadClinicOptions();
      if (nextClinicId) await loadAnalytics(nextClinicId);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load analytics');
    } finally {
      setLoading(false);
    }
  }

  async function generateAiSummary() {
    if (!clinicId) return;
    setGenerating(true);
    setError('');
    try {
      const result = await api<AiWorkflowResponse>(`/clinics/${clinicId}/analytics/ai-summary`, {
        method: 'POST',
        body: JSON.stringify({ dateFrom, dateTo, includeFinancials: true })
      });
      setAiResult(result);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to generate analytics summary');
    } finally {
      setGenerating(false);
    }
  }

  useEffect(() => { void boot(); }, []);

  if (loading) return <LoadingSkeleton />;
  if (error && !overview) return <ErrorState message={error} />;
  if (!clinicId || !overview || !appointments || !doctors) return <EmptyState title="No analytics available" description="Create a clinic with appointments, queue tokens, and invoices to populate reports." />;

  const statusData = overview.statusCounts.map((row) => ({ name: label(row.status), value: row.count }));
  const doctorVolume = doctors.doctors.map((doctor) => ({ name: doctor.name, completed: doctor.completedAppointments, total: doctor.totalAppointments }));
  const patientMix = [
    { name: 'New patients', value: appointments.totals.newPatients },
    { name: 'Returning patients', value: appointments.totals.returningPatients }
  ];

  return <div className="space-y-6">
    <Card>
      <CardHeader
        title="Analytics and reports"
        description="Database-backed appointment, revenue, doctor-volume, wait-time, and patient-mix metrics."
        action={<Button type="button" variant="secondary" disabled={refreshing} onClick={() => void loadAnalytics()}><RefreshCw className="mr-2 h-4 w-4" />{refreshing ? 'Refreshing...' : 'Refresh'}</Button>}
      />
      {error ? <p className="mb-4 rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</p> : null}
      <div className="grid gap-3 md:grid-cols-[1fr_auto_auto_auto] md:items-end">
        <label className="text-sm font-medium text-slate-700">Clinic
          <select className="mt-2 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm" value={clinicId} onChange={(event) => { setClinicId(event.target.value); void loadAnalytics(event.target.value); }}>
            {clinics.map((clinic) => <option key={clinic.id} value={clinic.id}>{clinic.name}</option>)}
          </select>
        </label>
        <label className="text-sm font-medium text-slate-700">From
          <input className="mt-2 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm" type="date" value={dateFrom} onChange={(event) => setDateFrom(event.target.value)} />
        </label>
        <label className="text-sm font-medium text-slate-700">To
          <input className="mt-2 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm" type="date" value={dateTo} onChange={(event) => setDateTo(event.target.value)} />
        </label>
        <Button type="button" onClick={() => void loadAnalytics()}>Apply range</Button>
      </div>
      <p className="mt-4 text-xs text-muted">Showing {selectedClinic?.name ?? 'selected clinic'} from {overview.range.dateFrom} to {overview.range.dateTo}. Revenue cards are hidden automatically for roles without financial permissions.</p>
    </Card>

    <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
      <StatCard label="Appointments" value={overview.stats.totalAppointments} helper={`${overview.stats.completedAppointments} completed`} icon={CalendarDays} />
      <StatCard label="Cancellation rate" value={`${overview.stats.cancellationRate}%`} helper={`${overview.stats.cancelledAppointments} cancelled`} icon={Activity} />
      <StatCard label="Average wait" value={`${overview.stats.averageWaitMins}m`} helper="Queue created to token called" icon={TimerReset} />
      <StatCard label="Revenue collected" value={overview.revenue ? money(overview.revenue.paidAmount) : 'Hidden'} helper={overview.revenue ? `${overview.revenue.collectionRate}% collection rate` : 'Limited role view'} icon={DollarSign} />
    </div>

    <div className="grid gap-6 xl:grid-cols-[1.4fr_0.6fr]">
      <Card>
        <CardHeader title="Appointments over time" description="Daily booked, completed, cancelled, and no-show trends." />
        <div className="h-80">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={appointments.dailySeries} margin={{ left: 0, right: 8, top: 8, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="date" tick={{ fontSize: 12 }} />
              <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
              <Tooltip />
              <Line type="monotone" dataKey="total" strokeWidth={2} name="Total" />
              <Line type="monotone" dataKey="completed" strokeWidth={2} name="Completed" />
              <Line type="monotone" dataKey="cancelled" strokeWidth={2} name="Cancelled" />
              <Line type="monotone" dataKey="noShow" strokeWidth={2} name="No show" />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </Card>

      <Card>
        <CardHeader title="Status mix" description="Current phase status distribution." />
        <div className="h-80">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={statusData} layout="vertical" margin={{ left: 18, right: 8, top: 8, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis type="number" allowDecimals={false} />
              <YAxis type="category" dataKey="name" width={105} tick={{ fontSize: 11 }} />
              <Tooltip />
              <Bar dataKey="value" radius={[0, 8, 8, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </Card>
    </div>

    <div className="grid gap-6 xl:grid-cols-2">
      <Card>
        <CardHeader title="Doctor volume" description="Completed consults and total appointments per doctor." />
        {doctorVolume.length === 0 ? <EmptyState title="No doctor volume yet" description="Doctor charts populate after appointments are created." /> : <div className="h-80"><ResponsiveContainer width="100%" height="100%"><BarChart data={doctorVolume} margin={{ left: 0, right: 8, top: 8, bottom: 0 }}><CartesianGrid strokeDasharray="3 3" /><XAxis dataKey="name" tick={{ fontSize: 12 }} /><YAxis allowDecimals={false} tick={{ fontSize: 12 }} /><Tooltip /><Bar dataKey="completed" name="Completed" radius={[8, 8, 0, 0]} /><Bar dataKey="total" name="Total" radius={[8, 8, 0, 0]} /></BarChart></ResponsiveContainer></div>}
      </Card>

      <Card>
        <CardHeader title="New vs returning patients" description="Patient mix based on prior appointment history." />
        <div className="h-80">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={patientMix} margin={{ left: 0, right: 8, top: 8, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="name" tick={{ fontSize: 12 }} />
              <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
              <Tooltip />
              <Area type="monotone" dataKey="value" name="Patients" />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </Card>
    </div>

    {revenue ? <div className="grid gap-6 xl:grid-cols-[1.2fr_0.8fr]">
      <Card>
        <CardHeader title="Revenue trend" description="Daily billed, collected, and outstanding amounts." />
        <div className="h-80">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={revenue.dailySeries} margin={{ left: 0, right: 8, top: 8, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="date" tick={{ fontSize: 12 }} />
              <YAxis tickFormatter={(value) => `$${number(value as number)}`} tick={{ fontSize: 12 }} />
              <Tooltip formatter={(value) => money(Number(value))} />
              <Line type="monotone" dataKey="totalBilled" strokeWidth={2} name="Billed" />
              <Line type="monotone" dataKey="paidAmount" strokeWidth={2} name="Collected" />
              <Line type="monotone" dataKey="outstanding" strokeWidth={2} name="Outstanding" />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </Card>
      <Card>
        <CardHeader title="Revenue summary" description="Invoice performance for the selected range." />
        <div className="grid gap-3 text-sm">
          <Metric label="Invoices" value={revenue.totals.invoiceCount} />
          <Metric label="Total billed" value={money(revenue.totals.totalBilled)} />
          <Metric label="Collected" value={money(revenue.totals.paidAmount)} />
          <Metric label="Outstanding" value={money(revenue.totals.outstanding)} />
          <Metric label="Average invoice" value={money(revenue.totals.averageInvoiceValue)} />
        </div>
      </Card>
    </div> : null}

    <Card>
      <CardHeader title="Doctor performance table" description="Operational volume, patient reach, completion rate, and average consultation length." />
      <div className="overflow-x-auto rounded-2xl border border-slate-200">
        <table className="min-w-full divide-y divide-slate-200 text-sm">
          <thead className="bg-slate-50 text-left text-xs uppercase tracking-wide text-slate-500"><tr><th className="px-4 py-3">Doctor</th><th className="px-4 py-3">Specialty</th><th className="px-4 py-3">Total</th><th className="px-4 py-3">Completed</th><th className="px-4 py-3">Unique patients</th><th className="px-4 py-3">Completion</th><th className="px-4 py-3">Avg mins</th><th className="px-4 py-3">Collected</th></tr></thead>
          <tbody className="divide-y divide-slate-100 bg-white">
            {doctors.doctors.map((doctor) => <tr key={doctor.doctorId}><td className="px-4 py-3 font-medium text-ink">{doctor.name}</td><td className="px-4 py-3 text-muted">{doctor.specialization}</td><td className="px-4 py-3">{doctor.totalAppointments}</td><td className="px-4 py-3">{doctor.completedAppointments}</td><td className="px-4 py-3">{doctor.uniquePatients}</td><td className="px-4 py-3">{doctor.completionRate}%</td><td className="px-4 py-3">{doctor.averageConsultationMins}</td><td className="px-4 py-3">{doctor.revenue ? money(doctor.revenue.paidAmount) : 'Hidden'}</td></tr>)}
          </tbody>
        </table>
      </div>
    </Card>

    <div className="grid gap-6 xl:grid-cols-[0.8fr_1.2fr]">
      <Card>
        <CardHeader title="AI analytics summary" description="Generate an admin-only operational summary from the selected metrics." action={<BarChart3 className="h-5 w-5 text-cyan-600" />} />
        <p className="rounded-2xl bg-slate-50 p-3 text-sm text-slate-600">The AI summary uses operational metrics only. It is blocked for patient accounts and does not provide medical advice.</p>
        <Button className="mt-4 w-full" type="button" disabled={generating} onClick={() => void generateAiSummary()}><BrainCircuit className="mr-2 h-4 w-4" />{generating ? 'Generating...' : 'Generate analytics summary'}</Button>
      </Card>
      <AiOutputCard title="Generated analytics insights" description="Clinic-admin summary of appointment, queue, revenue, and operational bottlenecks." output={aiResult?.output ?? null} provider={aiResult?.provider} />
    </div>
  </div>;
}

function Metric({ label, value }: { label: string; value: string | number }) {
  return <div className="flex items-center justify-between rounded-2xl bg-slate-50 px-4 py-3"><span className="text-muted">{label}</span><span className="font-semibold text-ink">{value}</span></div>;
}
