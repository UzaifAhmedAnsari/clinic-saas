'use client';

import { useEffect, useState } from 'react';
import { Building2, Mail, Phone, ShieldCheck, UserCircle2 } from 'lucide-react';
import { api } from '@/lib/api-client';
import { Card, CardHeader } from '@/components/ui/card';
import { EmptyState } from '@/components/common/empty-state';
import { LoadingSkeleton } from '@/components/common/loading-skeleton';
import { RoleBadge } from '@/components/common/role-badge';
import { StatCard } from '@/components/common/stat-card';

type Profile = {
  id: string;
  name: string;
  email: string;
  phone?: string | null;
  role: string;
  isActive: boolean;
  clinicMembers: { clinicId: string; role: string; clinic?: { name: string; slug: string } }[];
};

export function ProfileClient() {
  const [profile, setProfile] = useState<Profile | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    api<Profile>('/auth/me').then(setProfile).catch((err) => setError(err instanceof Error ? err.message : 'Unable to load profile'));
  }, []);

  if (error) return <Card><EmptyState title="Profile unavailable" description={error} /></Card>;
  if (!profile) return <LoadingSkeleton rows={5} />;

  return <div className="space-y-6">
    <div className="flex flex-wrap items-start justify-between gap-4"><div><h2 className="text-3xl font-bold tracking-tight text-ink">My profile</h2><p className="mt-1 text-sm text-muted">Your account identity, role, and clinic access.</p></div><RoleBadge role={profile.role} /></div>
    <div className="grid gap-4 md:grid-cols-3">
      <StatCard label="Name" value={profile.name} icon={UserCircle2} helper="Workspace identity" />
      <StatCard label="Email" value={profile.email} icon={Mail} helper="Login address" />
      <StatCard label="Phone" value={profile.phone ?? 'Not added'} icon={Phone} helper="Contact number" />
    </div>
    <Card><CardHeader title="Clinic access" description="Clinics and roles connected to this account." />
      {profile.clinicMembers.length === 0 ? <EmptyState title="No clinic membership" description="This account is not currently attached to a clinic workspace." /> : <div className="grid gap-3 md:grid-cols-2">{profile.clinicMembers.map((member) => <div key={`${member.clinicId}-${member.role}`} className="rounded-2xl border border-slate-200 bg-slate-50 p-4"><div className="flex items-center justify-between gap-3"><div className="flex items-center gap-3"><Building2 className="h-5 w-5 text-cyan-600" /><div><p className="font-semibold text-ink">{member.clinic?.name ?? member.clinicId}</p><p className="text-xs text-muted">/{member.clinic?.slug ?? 'clinic'}</p></div></div><RoleBadge role={member.role} /></div></div>)}</div>}
    </Card>
    <Card><CardHeader title="Security" description="Account safety settings for this workspace." />
      <div className="grid gap-3 md:grid-cols-3"><div className="rounded-2xl bg-emerald-50 p-4 text-sm text-emerald-800"><ShieldCheck className="mb-2 h-5 w-5" />Account is active and protected by JWT authentication.</div><div className="rounded-2xl bg-slate-50 p-4 text-sm text-slate-700">Use the top-right logout button to end the local session on this device.</div><div className="rounded-2xl bg-slate-50 p-4 text-sm text-slate-700">Profile editing and password reset can be connected to organization policy in production.</div></div>
    </Card>
  </div>;
}
