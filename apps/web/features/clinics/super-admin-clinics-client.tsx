'use client';

import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import { Building2, CalendarDays, Stethoscope, Users } from 'lucide-react';
import { EmptyState } from '@/components/common/empty-state';
import { ErrorState } from '@/components/common/error-state';
import { LoadingSkeleton } from '@/components/common/loading-skeleton';
import { SearchInput } from '@/components/common/search-input';
import { StatCard } from '@/components/common/stat-card';
import { Button } from '@/components/ui/button';
import { Card, CardHeader } from '@/components/ui/card';
import { api } from '@/lib/api-client';
import { ClinicForm } from './clinic-form';
import type { Clinic } from './types';

export function SuperAdminClinicsClient() {
  const [clinics, setClinics] = useState<Clinic[]>([]);
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  async function load() {
    setLoading(true);
    setError('');
    try {
      setClinics(await api<Clinic[]>('/clinics'));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load clinics');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { void load(); }, []);

  const filtered = useMemo(() => {
    const term = query.trim().toLowerCase();
    if (!term) return clinics;
    return clinics.filter((clinic) => [clinic.name, clinic.slug, clinic.email, clinic.phone].some((field) => field?.toLowerCase().includes(term)));
  }, [clinics, query]);

  const totals = clinics.reduce((acc, clinic) => ({
    members: acc.members + (clinic._count?.members ?? 0),
    doctors: acc.doctors + (clinic._count?.doctorProfiles ?? 0),
    appointments: acc.appointments + (clinic._count?.appointments ?? 0)
  }), { members: 0, doctors: 0, appointments: 0 });

  if (loading) return <LoadingSkeleton />;
  if (error) return <ErrorState message={error} />;

  return <div className="space-y-6">
    <div className="grid gap-4 md:grid-cols-4">
      <StatCard label="Active clinics" value={clinics.length} icon={Building2} helper="Platform-wide active clinic records" />
      <StatCard label="Members" value={totals.members} icon={Users} helper="Clinic-scoped users" />
      <StatCard label="Doctors" value={totals.doctors} icon={Stethoscope} helper="Active doctor profiles" />
      <StatCard label="Appointments" value={totals.appointments} icon={CalendarDays} helper="All seeded and created appointments" />
    </div>

    <Card>
      <CardHeader title="Create clinic" description="Only super admins can create clinic tenants. The slug powers public booking URLs." />
      <ClinicForm submitLabel="Create clinic" onSubmit={async (value) => { await api<Clinic>('/clinics', { method: 'POST', body: JSON.stringify(value) }); setNotice('Clinic created.'); await load(); }} />
      {notice ? <p className="mt-4 rounded-xl bg-emerald-50 p-3 text-sm text-emerald-700">{notice}</p> : null}
    </Card>

    <Card>
      <CardHeader title="Clinics" description="Search clinics, review tenant counts, and open the scoped detail workspace." action={<SearchInput value={query} onChange={setQuery} placeholder="Search clinics" />} />
      {filtered.length === 0 ? <EmptyState title="No clinics found" description="Create a clinic or clear the search filter." /> : <div className="grid gap-4 lg:grid-cols-2">
        {filtered.map((clinic) => <Link key={clinic.id} href={`/super-admin/clinics/${clinic.id}`} className="rounded-2xl border border-slate-200 bg-white p-5 transition hover:-translate-y-0.5 hover:shadow-soft">
          <div className="flex items-start justify-between gap-3"><div><p className="text-lg font-semibold text-ink">{clinic.name}</p><p className="text-sm text-cyan-700">/book/{clinic.slug}</p></div><span className="rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700">Active</span></div>
          <p className="mt-3 text-sm text-muted">{clinic.address || 'No address yet'} · {clinic.timezone}</p>
          <div className="mt-4 grid grid-cols-3 gap-2 text-center text-sm"><div className="rounded-xl bg-slate-50 p-3"><p className="font-semibold">{clinic._count?.members ?? 0}</p><p className="text-xs text-muted">Members</p></div><div className="rounded-xl bg-slate-50 p-3"><p className="font-semibold">{clinic._count?.doctorProfiles ?? 0}</p><p className="text-xs text-muted">Doctors</p></div><div className="rounded-xl bg-slate-50 p-3"><p className="font-semibold">{clinic._count?.appointments ?? 0}</p><p className="text-xs text-muted">Appts</p></div></div>
        </Link>)}
      </div>}
      <div className="mt-5 flex justify-end"><Button type="button" variant="secondary" onClick={() => void load()}>Refresh</Button></div>
    </Card>
  </div>;
}
