'use client';

import { useEffect, useState } from 'react';
import { CalendarDays, Clock, DollarSign } from 'lucide-react';
import { EmptyState } from '@/components/common/empty-state';
import { ErrorState } from '@/components/common/error-state';
import { LoadingSkeleton } from '@/components/common/loading-skeleton';
import { StatCard } from '@/components/common/stat-card';
import { Card, CardHeader } from '@/components/ui/card';
import type { Clinic } from '@/features/clinics/types';
import { api } from '@/lib/api-client';
import { formatMoney } from '@/lib/utils';
import { AvailabilityEditor } from './availability-editor';
import type { ClinicService, DoctorProfile } from './types';

type CurrentUser = { id: string; name: string; email: string; role: string; clinicMembers: { clinicId: string; role: string; clinic: { name: string; slug: string } }[] };

export function DoctorScheduleClient() {
  const [doctor, setDoctor] = useState<DoctorProfile | null>(null);
  const [services, setServices] = useState<ClinicService[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  async function load() {
    setLoading(true);
    setError('');
    try {
      const me = await api<CurrentUser>('/auth/me');
      const clinics = await api<Clinic[]>('/clinics');
      const clinicId = me.clinicMembers[0]?.clinicId ?? clinics[0]?.id;
      if (!clinicId) {
        setDoctor(null);
        setServices([]);
        return;
      }
      const [doctorRows, serviceRows] = await Promise.all([
        api<DoctorProfile[]>(`/clinics/${clinicId}/doctors?includeInactive=true`),
        api<ClinicService[]>(`/clinics/${clinicId}/services?includeInactive=true`)
      ]);
      setDoctor(doctorRows.find((row) => row.user.id === me.id) ?? null);
      setServices(serviceRows);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load schedule');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { void load(); }, []);

  if (loading) return <LoadingSkeleton />;
  if (error) return <ErrorState message={error} />;
  if (!doctor) return <EmptyState title="No doctor profile found" description="Ask a clinic admin to create your doctor profile before editing schedule availability." />;

  return <div className="space-y-6">
    <div><h2 className="text-3xl font-bold tracking-tight text-ink">My schedule</h2><p className="mt-1 text-sm text-muted">Manage your availability and preview bookable appointment slots.</p></div>
    <div className="grid gap-4 md:grid-cols-3">
      <StatCard label="Specialization" value={doctor.specialization} icon={CalendarDays} helper="Doctor profile" />
      <StatCard label="Consultation fee" value={formatMoney(doctor.consultationFee)} icon={DollarSign} helper="Configured by clinic" />
      <StatCard label="Active blocks" value={doctor.availabilities.filter((row) => row.isActive).length} icon={Clock} helper="Weekly availability" />
    </div>
    <Card>
      <CardHeader title="Availability editor" description="Doctors can update their own availability. Overlaps are blocked by the API." />
      <AvailabilityEditor doctorId={doctor.id} initialAvailability={doctor.availabilities} services={services} />
    </Card>
  </div>;
}
