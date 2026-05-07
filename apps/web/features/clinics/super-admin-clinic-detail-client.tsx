'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { CalendarDays, DollarSign, Stethoscope, Users } from 'lucide-react';
import { ErrorState } from '@/components/common/error-state';
import { LoadingSkeleton } from '@/components/common/loading-skeleton';
import { StatCard } from '@/components/common/stat-card';
import { Button } from '@/components/ui/button';
import { Card, CardHeader } from '@/components/ui/card';
import { api } from '@/lib/api-client';
import { formatMoney } from '@/lib/utils';
import { ClinicForm } from './clinic-form';
import { MemberManagement } from './member-management';
import type { Clinic, ClinicStats } from './types';

function revenuePaid(stats?: ClinicStats) {
  const revenue = stats?.revenue as { _sum?: { paidAmount?: string | number | null } } | undefined;
  return Number(revenue?._sum?.paidAmount ?? 0);
}

export function SuperAdminClinicDetailClient({ clinicId }: { clinicId: string }) {
  const [clinic, setClinic] = useState<Clinic | null>(null);
  const [stats, setStats] = useState<ClinicStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  async function load() {
    setLoading(true);
    setError('');
    try {
      const [clinicData, statData] = await Promise.all([
        api<Clinic>(`/clinics/${clinicId}`),
        api<ClinicStats>(`/clinics/${clinicId}/stats`)
      ]);
      setClinic(clinicData);
      setStats(statData);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load clinic');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { void load(); }, [clinicId]);

  if (loading) return <LoadingSkeleton />;
  if (error) return <ErrorState message={error} />;
  if (!clinic) return <ErrorState message="Clinic not found" />;

  return <div className="space-y-6">
    <div className="flex flex-wrap items-start justify-between gap-4">
      <div><Link href="/super-admin/clinics" className="text-sm font-medium text-cyan-700">← Back to clinics</Link><h2 className="mt-2 text-3xl font-bold tracking-tight text-ink">{clinic.name}</h2><p className="mt-1 text-sm text-muted">Tenant ID: {clinic.id} · Public route: /book/{clinic.slug}</p></div>
      <Button type="button" variant="secondary" onClick={() => void load()}>Refresh</Button>
    </div>

    <div className="grid gap-4 md:grid-cols-4">
      <StatCard label="Members" value={stats?.members ?? 0} icon={Users} helper="Clinic-scoped accounts" />
      <StatCard label="Doctors" value={stats?.doctors ?? 0} icon={Stethoscope} helper="Active provider profiles" />
      <StatCard label="Today appointments" value={stats?.todayAppointments ?? 0} icon={CalendarDays} helper="Current-day operations" />
      <StatCard label="Revenue collected" value={formatMoney(revenuePaid(stats ?? undefined))} icon={DollarSign} helper="Paid invoice total" />
    </div>

    <Card>
      <CardHeader title="Clinic settings" description="Update clinic tenant metadata. All edits remain scoped to this clinic." />
      <ClinicForm key={clinic.id} initialValue={clinic} submitLabel="Save settings" onSubmit={async (value) => { const updated = await api<Clinic>(`/clinics/${clinic.id}`, { method: 'PATCH', body: JSON.stringify(value) }); setClinic({ ...clinic, ...updated }); setNotice('Clinic settings saved.'); }} />
      {notice ? <p className="mt-4 rounded-xl bg-emerald-50 p-3 text-sm text-emerald-700">{notice}</p> : null}
    </Card>

    <Card>
      <CardHeader title="Members" description="Add, change, or remove clinic-scoped members without leaking access to other clinics." />
      <MemberManagement clinicId={clinic.id} initialMembers={clinic.members ?? []} onChanged={load} />
    </Card>
  </div>;
}
