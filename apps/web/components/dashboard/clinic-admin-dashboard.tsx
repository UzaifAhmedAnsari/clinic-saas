'use client';

import { useEffect, useState } from 'react';
import { Activity, CalendarDays, DollarSign, TimerReset, UsersRound } from 'lucide-react';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { ErrorState } from '@/components/common/error-state';
import { LoadingSkeleton } from '@/components/common/loading-skeleton';
import { StatCard } from '@/components/common/stat-card';
import { Card, CardHeader } from '@/components/ui/card';
import { AdminInsightsClient } from '@/features/ai/admin-insights-client';
import type { AnalyticsOverview, AppointmentAnalytics } from '@/features/analytics/types';
import type { Clinic } from '@/features/clinics/types';
import { api } from '@/lib/api-client';

function money(value?: number | null) {
  return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }).format(value ?? 0);
}

function displayStatus(status: string) {
  return status.replaceAll('_', ' ').toLowerCase().replace(/\b\w/g, (char) => char.toUpperCase());
}

function today() {
  return new Date().toISOString().slice(0, 10);
}

function sevenDaysAgo() {
  return new Date(Date.now() - 6 * 24 * 60 * 60_000).toISOString().slice(0, 10);
}

export function ClinicAdminDashboard() {
  const [overview, setOverview] = useState<AnalyticsOverview | null>(null);
  const [appointments, setAppointments] = useState<AppointmentAnalytics | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  async function load() {
    setLoading(true);
    setError('');
    try {
      const clinics = await api<Clinic[]>('/clinics');
      const clinicId = clinics[0]?.id;
      if (!clinicId) throw new Error('No clinic found for this account');
      const todayParam = today();
      const weekFrom = sevenDaysAgo();
      const [overviewData, appointmentData] = await Promise.all([
        api<AnalyticsOverview>(`/clinics/${clinicId}/analytics/overview?dateFrom=${todayParam}&dateTo=${todayParam}`),
        api<AppointmentAnalytics>(`/clinics/${clinicId}/analytics/appointments?dateFrom=${weekFrom}&dateTo=${todayParam}`)
      ]);
      setOverview(overviewData);
      setAppointments(appointmentData);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load dashboard analytics');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { void load(); }, []);

  if (loading) return <LoadingSkeleton />;
  if (error || !overview || !appointments) return <ErrorState message={error || 'Unable to load dashboard analytics'} />;

  const statusData = overview.statusCounts.map((row) => ({ name: displayStatus(row.status), value: row.count }));
  const weeklyData = appointments.dailySeries.map((row) => ({ date: row.date.slice(5), total: row.total, completed: row.completed }));

  return <div className="space-y-6">
    <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
      <StatCard label="Today appointments" value={overview.stats.totalAppointments} helper={`${overview.stats.activeAppointments} active now`} icon={CalendarDays} />
      <StatCard label="Waiting average" value={`${overview.stats.averageWaitMins}m`} helper="Based on called queue tokens" icon={TimerReset} />
      <StatCard label="Completed consults" value={overview.stats.completedAppointments} helper={`${overview.stats.cancellationRate}% cancellation rate`} icon={Activity} />
      <StatCard label="Revenue today" value={overview.revenue ? money(overview.revenue.paidAmount) : 'Hidden'} helper={overview.revenue ? `${overview.revenue.collectionRate}% collection rate` : 'Limited role view'} icon={DollarSign} />
    </div>

    <div className="grid gap-6 xl:grid-cols-[1fr_1fr]">
      <Card>
        <CardHeader title="Weekly appointment trend" description="Total appointments and completed consults from live analytics." />
        <div className="h-72"><ResponsiveContainer width="100%" height="100%"><BarChart data={weeklyData} margin={{ left: 0, right: 8, top: 8, bottom: 0 }}><CartesianGrid strokeDasharray="3 3" /><XAxis dataKey="date" /><YAxis allowDecimals={false} /><Tooltip /><Bar dataKey="total" name="Total" radius={[8, 8, 0, 0]} /><Bar dataKey="completed" name="Completed" radius={[8, 8, 0, 0]} /></BarChart></ResponsiveContainer></div>
      </Card>
      <Card>
        <CardHeader title="Today status mix" description="PENDING, confirmed, queue, completed, cancelled, and no-show counts." />
        <div className="h-72"><ResponsiveContainer width="100%" height="100%"><BarChart data={statusData} layout="vertical" margin={{ left: 12, right: 8, top: 8, bottom: 0 }}><CartesianGrid strokeDasharray="3 3" /><XAxis type="number" allowDecimals={false} /><YAxis type="category" dataKey="name" width={115} tick={{ fontSize: 11 }} /><Tooltip /><Bar dataKey="value" radius={[0, 8, 8, 0]} /></BarChart></ResponsiveContainer></div>
      </Card>
    </div>

    <div className="grid gap-6 xl:grid-cols-[0.65fr_1.35fr]">
      <Card>
        <CardHeader title="Patient mix" description="New and returning patient signal for the selected week." action={<UsersRound className="h-5 w-5 text-cyan-600" />} />
        <div className="grid gap-3 text-sm">
          <Metric label="Unique patients" value={appointments.totals.uniquePatients} />
          <Metric label="New patients" value={appointments.totals.newPatients} />
          <Metric label="Returning patients" value={appointments.totals.returningPatients} />
          <Metric label="No-show rate" value={`${appointments.totals.noShowRate}%`} />
        </div>
      </Card>
      <AdminInsightsClient compact />
    </div>
  </div>;
}

function Metric({ label, value }: { label: string; value: string | number }) {
  return <div className="flex items-center justify-between rounded-2xl bg-slate-50 px-4 py-3"><span className="text-muted">{label}</span><span className="font-semibold text-ink">{value}</span></div>;
}
