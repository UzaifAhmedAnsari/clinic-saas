'use client';

import { useEffect, useState } from 'react';
import { CalendarDays, Mail, Phone, UserRound } from 'lucide-react';
import { EmptyState } from '@/components/common/empty-state';
import { ErrorState } from '@/components/common/error-state';
import { LoadingSkeleton } from '@/components/common/loading-skeleton';
import { StatCard } from '@/components/common/stat-card';
import { StatusBadge } from '@/components/common/status-badge';
import { Card, CardHeader } from '@/components/ui/card';
import { api } from '@/lib/api-client';
import { formatDate } from '@/lib/utils';

type PatientProfile = {
  id: string;
  clinicId?: string | null;
  dateOfBirth?: string | null;
  gender?: string | null;
  address?: string | null;
  emergencyContact?: string | null;
  createdAt: string;
  user: { id: string; name: string; email: string; phone?: string | null };
  appointments: Array<{ id: string; status: string; startTime: string; endTime: string; reason?: string | null }>;
};

function formatDateOnly(value?: string | null) {
  if (!value) return 'Not set';
  return new Intl.DateTimeFormat('en-US', { dateStyle: 'medium' }).format(new Date(value));
}

export function PatientProfileClient() {
  const [profile, setProfile] = useState<PatientProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    async function load() {
      setLoading(true);
      setError('');
      try {
        setProfile(await api<PatientProfile | null>('/patients/me/profile'));
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Unable to load profile');
      } finally {
        setLoading(false);
      }
    }
    void load();
  }, []);

  if (loading) return <LoadingSkeleton />;
  if (error) return <ErrorState message={error} />;
  if (!profile) return <EmptyState title="No patient profile" description="Book an appointment or ask the clinic to create your patient profile." />;

  return <div className="space-y-6">
    <div><h2 className="text-3xl font-bold tracking-tight text-ink">Patient profile</h2><p className="mt-1 text-sm text-muted">Your portal profile, contact details, and recent appointment history.</p></div>

    <div className="grid gap-4 md:grid-cols-4">
      <StatCard label="Name" value={profile.user.name} icon={UserRound} helper="Patient account" />
      <StatCard label="Email" value={profile.user.email} icon={Mail} helper="Login identity" />
      <StatCard label="Phone" value={profile.user.phone ?? 'Not set'} icon={Phone} helper="Clinic contact" />
      <StatCard label="Appointments" value={profile.appointments.length} icon={CalendarDays} helper="Recent records" />
    </div>

    <div className="grid gap-6 lg:grid-cols-[0.8fr_1.2fr]">
      <Card>
        <CardHeader title="Profile details" description="Patient-safe demographic and contact information." />
        <div className="grid gap-3 text-sm">
          <Field label="Date of birth" value={formatDateOnly(profile.dateOfBirth)} />
          <Field label="Gender" value={profile.gender || 'Not set'} />
          <Field label="Emergency contact" value={profile.emergencyContact || 'Not set'} />
          <Field label="Address" value={profile.address || 'Not set'} />
        </div>
      </Card>
      <Card>
        <CardHeader title="Recent appointments" description="Latest appointment requests and visits connected to your profile." />
        {profile.appointments.length === 0 ? <EmptyState title="No appointments yet" description="Use the patient booking page to request an appointment." /> : <div className="space-y-3">{profile.appointments.map((appointment) => <div key={appointment.id} className="rounded-2xl border border-slate-200 bg-white p-4"><div className="flex flex-wrap items-start justify-between gap-3"><div><p className="font-semibold text-ink">{formatDate(appointment.startTime)}</p><p className="mt-1 text-sm text-muted">{appointment.reason || 'General visit'}</p></div><StatusBadge status={appointment.status} /></div></div>)}</div>}
      </Card>
    </div>
  </div>;
}

function Field({ label, value }: { label: string; value: string }) {
  return <div className="flex items-start justify-between gap-4 rounded-2xl bg-slate-50 px-4 py-3"><span className="text-muted">{label}</span><span className="text-right font-medium text-ink">{value}</span></div>;
}
