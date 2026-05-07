'use client';

import { useEffect, useMemo, useState } from 'react';
import { CalendarDays, CheckCircle2, Clock, Search } from 'lucide-react';
import { EmptyState } from '@/components/common/empty-state';
import { ErrorState } from '@/components/common/error-state';
import { LoadingSkeleton } from '@/components/common/loading-skeleton';
import { StatCard } from '@/components/common/stat-card';
import { Button } from '@/components/ui/button';
import { Card, CardHeader } from '@/components/ui/card';
import type { Clinic } from '@/features/clinics/types';
import { api } from '@/lib/api-client';
import { formatDate, formatMoney } from '@/lib/utils';
import type { Appointment, BookingOptions, ClinicService, DoctorProfile, Slot } from './types';

type PatientInfo = { patientName: string; patientEmail: string; patientPhone: string };
const today = new Date().toISOString().slice(0, 10);

function firstAvailable(slots: Slot[]) {
  return slots.find((slot) => slot.available)?.startTime ?? '';
}

function toIsoLocalDate(date: string) {
  return date || today;
}

export function PublicBookingClient({ clinicSlug }: { clinicSlug: string }) {
  const [options, setOptions] = useState<BookingOptions | null>(null);
  const [doctorId, setDoctorId] = useState('');
  const [serviceId, setServiceId] = useState('');
  const [date, setDate] = useState(today);
  const [slots, setSlots] = useState<Slot[]>([]);
  const [slot, setSlot] = useState('');
  const [patient, setPatient] = useState<PatientInfo>({ patientName: '', patientEmail: '', patientPhone: '' });
  const [reason, setReason] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState<Appointment | null>(null);

  const selectedService = options?.services.find((service) => service.id === serviceId);

  async function loadOptions() {
    setLoading(true);
    setError('');
    try {
      const data = await api<BookingOptions>(`/public/clinics/${clinicSlug}/booking-options`);
      setOptions(data);
      setDoctorId(data.doctors[0]?.id ?? '');
      setServiceId(data.services[0]?.id ?? '');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load booking options');
    } finally {
      setLoading(false);
    }
  }

  async function loadSlots(nextDoctorId = doctorId, nextServiceId = serviceId, nextDate = date) {
    if (!nextDoctorId) return;
    setError('');
    try {
      const rows = await api<Slot[]>(`/public/doctors/${nextDoctorId}/slots?date=${toIsoLocalDate(nextDate)}${nextServiceId ? `&serviceId=${nextServiceId}` : ''}`);
      setSlots(rows);
      setSlot((current) => rows.some((item) => item.startTime === current && item.available) ? current : firstAvailable(rows));
    } catch (err) {
      setSlots([]);
      setSlot('');
      setError(err instanceof Error ? err.message : 'Unable to load slots');
    }
  }

  useEffect(() => { void loadOptions(); }, [clinicSlug]);
  useEffect(() => { if (doctorId) void loadSlots(doctorId, serviceId, date); }, [doctorId, serviceId, date]);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (!slot) return;
    setSaving(true);
    setError('');
    try {
      const appointment = await api<Appointment>(`/public/clinics/${clinicSlug}/appointments`, {
        method: 'POST',
        body: JSON.stringify({ ...patient, doctorId, serviceId, startTime: slot, reason: reason || undefined })
      });
      setSuccess(appointment);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to request appointment');
    } finally {
      setSaving(false);
    }
  }

  if (loading) return <LoadingSkeleton />;
  if (error && !options) return <ErrorState message={error} />;
  if (!options) return <EmptyState title="Clinic unavailable" description="This clinic does not currently accept public booking requests." />;
  if (success) return <main className="mx-auto max-w-3xl px-6 py-12"><Card><CardHeader title="Appointment request received" description="A receptionist can confirm this request from the clinic appointment queue." action={<CheckCircle2 className="h-6 w-6 text-emerald-600" />} /><div className="rounded-2xl bg-emerald-50 p-5 text-sm text-emerald-800"><p className="font-semibold">Requested time: {formatDate(success.startTime)}</p><p className="mt-1">Status: {success.status.replaceAll('_', ' ')}</p><p className="mt-3">Patient portal access can be created by registering with the same email address or by contacting the clinic reception team.</p></div></Card></main>;

  return <main className="mx-auto max-w-6xl px-6 py-12">
    <div className="mb-8 grid gap-6 lg:grid-cols-[1.2fr_0.8fr]">
      <div><p className="text-sm font-semibold uppercase tracking-[0.2em] text-cyan-700">Public booking</p><h1 className="mt-2 text-4xl font-bold tracking-tight text-ink">Book at {options.clinic.name}</h1><p className="mt-3 text-slate-600">Choose a provider, a service, and an available slot. Requests start as pending until the clinic confirms them.</p></div>
      <Card><p className="text-sm font-semibold text-ink">Clinic details</p><p className="mt-2 text-sm text-muted">{options.clinic.address || 'Address pending'}</p><p className="text-sm text-muted">{options.clinic.phone || options.clinic.email || 'Contact details pending'}</p></Card>
    </div>

    <div className="grid gap-4 md:grid-cols-3">
      <StatCard label="Active doctors" value={options.doctors.length} icon={Search} helper="Available for public booking" />
      <StatCard label="Services" value={options.services.length} icon={CalendarDays} helper="Clinic-managed services" />
      <StatCard label="Selected duration" value={selectedService ? `${selectedService.durationMins} min` : '—'} icon={Clock} helper={selectedService ? formatMoney(selectedService.price) : 'Choose service'} />
    </div>

    <Card className="mt-6">
      <CardHeader title="Appointment details" description="Required fields are validated by both the form and API." />
      <form onSubmit={submit} className="grid gap-4 lg:grid-cols-2">
        <label className="text-sm font-medium text-slate-700">Full name<input className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm" value={patient.patientName} onChange={(event) => setPatient({ ...patient, patientName: event.target.value })} minLength={2} required /></label>
        <label className="text-sm font-medium text-slate-700">Email<input className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm" type="email" value={patient.patientEmail} onChange={(event) => setPatient({ ...patient, patientEmail: event.target.value })} required /></label>
        <label className="text-sm font-medium text-slate-700">Phone<input className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm" value={patient.patientPhone} onChange={(event) => setPatient({ ...patient, patientPhone: event.target.value })} /></label>
        <label className="text-sm font-medium text-slate-700">Preferred date<input className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm" min={today} type="date" value={date} onChange={(event) => setDate(event.target.value)} required /></label>
        <label className="text-sm font-medium text-slate-700">Doctor<select className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm" value={doctorId} onChange={(event) => setDoctorId(event.target.value)} required>{options.doctors.map((doctor) => <option key={doctor.id} value={doctor.id}>{doctor.user.name} — {doctor.specialization}</option>)}</select></label>
        <label className="text-sm font-medium text-slate-700">Service<select className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm" value={serviceId} onChange={(event) => setServiceId(event.target.value)} required>{options.services.map((service) => <option key={service.id} value={service.id}>{service.name} · {service.durationMins} min · {formatMoney(service.price)}</option>)}</select></label>
        <div className="lg:col-span-2"><p className="text-sm font-medium text-slate-700">Available slots</p>{slots.length === 0 ? <div className="mt-2 rounded-2xl border border-dashed border-slate-300 p-4 text-sm text-muted">No slots found for this date.</div> : <div className="mt-2 grid gap-2 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-4">{slots.map((item) => <button key={item.startTime} type="button" disabled={!item.available} onClick={() => setSlot(item.startTime)} className={`rounded-xl border px-3 py-2 text-sm font-semibold transition ${slot === item.startTime ? 'border-cyan-500 bg-cyan-50 text-cyan-800' : 'border-slate-200 bg-white text-slate-700'} disabled:cursor-not-allowed disabled:bg-slate-100 disabled:text-slate-400`}>{new Date(item.startTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</button>)}</div>}</div>
        <label className="text-sm font-medium text-slate-700 lg:col-span-2">Reason<textarea className="mt-1 min-h-24 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm" value={reason} onChange={(event) => setReason(event.target.value)} maxLength={500} /></label>
        {error ? <p className="rounded-xl bg-red-50 p-3 text-sm text-red-700 lg:col-span-2">{error}</p> : null}
        <Button disabled={saving || !slot} className="lg:col-span-2"><CalendarDays className="mr-2 h-4 w-4" />{saving ? 'Requesting...' : 'Request appointment'}</Button>
      </form>
    </Card>
  </main>;
}

export function PatientBookingClient() {
  const [clinics, setClinics] = useState<Clinic[]>([]);
  const [clinicId, setClinicId] = useState('');
  const [doctors, setDoctors] = useState<DoctorProfile[]>([]);
  const [services, setServices] = useState<ClinicService[]>([]);
  const [doctorId, setDoctorId] = useState('');
  const [serviceId, setServiceId] = useState('');
  const [date, setDate] = useState(today);
  const [slots, setSlots] = useState<Slot[]>([]);
  const [slot, setSlot] = useState('');
  const [reason, setReason] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const selectedService = useMemo(() => services.find((service) => service.id === serviceId), [services, serviceId]);

  async function load(nextClinicId = clinicId) {
    setLoading(true);
    setError('');
    try {
      const clinicRows = await api<Clinic[]>('/clinics');
      setClinics(clinicRows);
      const activeClinic = nextClinicId || clinicRows[0]?.id || '';
      setClinicId(activeClinic);
      if (!activeClinic) return;
      const [doctorRows, serviceRows] = await Promise.all([
        api<DoctorProfile[]>(`/clinics/${activeClinic}/doctors`),
        api<ClinicService[]>(`/clinics/${activeClinic}/services`)
      ]);
      setDoctors(doctorRows);
      setServices(serviceRows);
      setDoctorId((current) => doctorRows.some((doctor) => doctor.id === current) ? current : doctorRows[0]?.id ?? '');
      setServiceId((current) => serviceRows.some((service) => service.id === current) ? current : serviceRows[0]?.id ?? '');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load booking data');
    } finally {
      setLoading(false);
    }
  }

  async function loadSlots() {
    if (!doctorId) return;
    setError('');
    try {
      const rows = await api<Slot[]>(`/public/doctors/${doctorId}/slots?date=${date}${serviceId ? `&serviceId=${serviceId}` : ''}`);
      setSlots(rows);
      setSlot(firstAvailable(rows));
    } catch (err) {
      setSlots([]);
      setSlot('');
      setError(err instanceof Error ? err.message : 'Unable to load slots');
    }
  }

  useEffect(() => { void load(); }, []);
  useEffect(() => { void loadSlots(); }, [doctorId, serviceId, date]);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (!clinicId || !slot) return;
    setSaving(true);
    setError('');
    setNotice('');
    try {
      await api<Appointment>(`/clinics/${clinicId}/appointments/self`, { method: 'POST', body: JSON.stringify({ doctorId, serviceId, startTime: slot, reason: reason || undefined }) });
      setNotice('Appointment request submitted. The clinic will confirm it from reception.');
      setReason('');
      await loadSlots();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to book appointment');
    } finally {
      setSaving(false);
    }
  }

  if (loading) return <LoadingSkeleton />;
  if (error && !clinicId) return <ErrorState message={error} />;
  if (!clinicId) return <EmptyState title="No clinic membership" description="Use a public clinic booking link first, or ask the clinic to add your patient account." />;

  return <div className="space-y-6"><div><h2 className="text-3xl font-bold tracking-tight text-ink">Book appointment</h2><p className="mt-1 text-sm text-muted">Self-service patient booking. Patient requests are pending until confirmed by the clinic.</p></div>
    <Card><CardHeader title="Choose appointment" description="Available slots are generated from doctor availability and existing confirmed appointments." />
      <form onSubmit={submit} className="grid gap-4 lg:grid-cols-2">
        {clinics.length > 1 ? <label className="text-sm font-medium text-slate-700">Clinic<select className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm" value={clinicId} onChange={(event) => void load(event.target.value)}>{clinics.map((clinic) => <option key={clinic.id} value={clinic.id}>{clinic.name}</option>)}</select></label> : null}
        <label className="text-sm font-medium text-slate-700">Date<input className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm" min={today} type="date" value={date} onChange={(event) => setDate(event.target.value)} /></label>
        <label className="text-sm font-medium text-slate-700">Doctor<select className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm" value={doctorId} onChange={(event) => setDoctorId(event.target.value)}>{doctors.map((doctor) => <option key={doctor.id} value={doctor.id}>{doctor.user.name} — {doctor.specialization}</option>)}</select></label>
        <label className="text-sm font-medium text-slate-700">Service<select className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm" value={serviceId} onChange={(event) => setServiceId(event.target.value)}>{services.map((service) => <option key={service.id} value={service.id}>{service.name} · {service.durationMins} min · {formatMoney(service.price)}</option>)}</select></label>
        <div className="lg:col-span-2"><p className="text-sm font-medium text-slate-700">Available slots {selectedService ? `· ${selectedService.durationMins} minutes` : ''}</p><div className="mt-2 grid gap-2 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-4">{slots.filter((item) => item.available).slice(0, 16).map((item) => <button key={item.startTime} type="button" onClick={() => setSlot(item.startTime)} className={`rounded-xl border px-3 py-2 text-sm font-semibold ${slot === item.startTime ? 'border-cyan-500 bg-cyan-50 text-cyan-800' : 'border-slate-200 bg-white text-slate-700'}`}>{new Date(item.startTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</button>)}</div>{slots.filter((item) => item.available).length === 0 ? <EmptyState title="No slots available" description="Try another date, doctor, or service duration." /> : null}</div>
        <label className="text-sm font-medium text-slate-700 lg:col-span-2">Reason<textarea className="mt-1 min-h-24 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm" value={reason} onChange={(event) => setReason(event.target.value)} maxLength={500} /></label>
        {error ? <p className="rounded-xl bg-red-50 p-3 text-sm text-red-700 lg:col-span-2">{error}</p> : null}
        {notice ? <p className="rounded-xl bg-emerald-50 p-3 text-sm text-emerald-700 lg:col-span-2">{notice}</p> : null}
        <Button disabled={saving || !slot} className="lg:col-span-2">{saving ? 'Submitting...' : 'Book appointment'}</Button>
      </form>
    </Card></div>;
}
