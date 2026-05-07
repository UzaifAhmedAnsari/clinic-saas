'use client';

import { useEffect, useState } from 'react';
import { Building2, CalendarDays, Stethoscope, Users } from 'lucide-react';
import { ErrorState } from '@/components/common/error-state';
import { LoadingSkeleton } from '@/components/common/loading-skeleton';
import { StatCard } from '@/components/common/stat-card';
import { Card, CardHeader } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { api } from '@/lib/api-client';
import { ClinicForm } from './clinic-form';
import { MemberManagement } from './member-management';
import type { Clinic, ClinicStats } from './types';

export function ClinicAdminSettingsClient() {
  const [clinics, setClinics] = useState<Clinic[]>([]);
  const [clinic, setClinic] = useState<Clinic | null>(null);
  const [stats, setStats] = useState<ClinicStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  async function load() {
    setLoading(true);
    setError('');
    try {
      const rows = await api<Clinic[]>('/clinics');
      setClinics(rows);
      const selected = clinic?.id ? rows.find((row) => row.id === clinic.id) ?? rows[0] : rows[0];
      if (!selected) {
        setClinic(null);
        setStats(null);
        return;
      }
      const [detail, statData] = await Promise.all([api<Clinic>(`/clinics/${selected.id}`), api<ClinicStats>(`/clinics/${selected.id}/stats`)]);
      setClinic(detail);
      setStats(statData);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load clinic settings');
    } finally {
      setLoading(false);
    }
  }

  async function selectClinic(clinicId: string) {
    setClinic(clinics.find((row) => row.id === clinicId) ?? null);
    const [detail, statData] = await Promise.all([api<Clinic>(`/clinics/${clinicId}`), api<ClinicStats>(`/clinics/${clinicId}/stats`)]);
    setClinic(detail);
    setStats(statData);
  }

  useEffect(() => { void load(); }, []);

  if (loading) return <LoadingSkeleton />;
  if (error) return <ErrorState message={error} />;
  if (!clinic) return <Card><CardHeader title="No clinic access" description="Your account is not a member of any clinic yet." /></Card>;

  return <div className="space-y-6">
    {clinics.length > 1 ? <Card className="p-4"><label className="text-sm font-medium text-slate-700">Active clinic<select className="ml-3 rounded-xl border border-slate-200 px-3 py-2 text-sm" value={clinic.id} onChange={(event) => void selectClinic(event.target.value)}>{clinics.map((row) => <option key={row.id} value={row.id}>{row.name}</option>)}</select></label></Card> : null}

    <div className="grid gap-4 md:grid-cols-4">
      <StatCard label="Clinic" value={clinic.name} icon={Building2} helper={clinic.slug} />
      <StatCard label="Members" value={stats?.members ?? 0} icon={Users} helper="Users attached to this tenant" />
      <StatCard label="Doctors" value={stats?.doctors ?? 0} icon={Stethoscope} helper="Active doctors" />
      <StatCard label="Appointments" value={stats?.appointments ?? 0} icon={CalendarDays} helper="Clinic-scoped appointments" />
    </div>

    <Card>
      <CardHeader title="Clinic settings" description="Clinic admins can edit their own clinic only. Cross-clinic updates are blocked by the API." action={<Button type="button" variant="secondary" onClick={() => void load()}>Refresh</Button>} />
      <ClinicForm key={clinic.id} initialValue={clinic} submitLabel="Save settings" onSubmit={async (value) => { const updated = await api<Clinic>(`/clinics/${clinic.id}`, { method: 'PATCH', body: JSON.stringify(value) }); setClinic({ ...clinic, ...updated }); setNotice('Settings saved.'); }} />
      {notice ? <p className="mt-4 rounded-xl bg-emerald-50 p-3 text-sm text-emerald-700">{notice}</p> : null}
    </Card>

    <Card>
      <CardHeader title="Member management" description="Invite existing users by email and assign clinic-scoped roles." />
      <MemberManagement clinicId={clinic.id} initialMembers={clinic.members ?? []} onChanged={load} />
    </Card>
  </div>;
}
