'use client';

import { useEffect, useMemo, useState } from 'react';
import { CreditCard, Download, FileText, Plus, ReceiptText } from 'lucide-react';
import { EmptyState } from '@/components/common/empty-state';
import { ErrorState } from '@/components/common/error-state';
import { LoadingSkeleton } from '@/components/common/loading-skeleton';
import { SearchInput } from '@/components/common/search-input';
import { StatCard } from '@/components/common/stat-card';
import { StatusBadge } from '@/components/common/status-badge';
import { Button } from '@/components/ui/button';
import { Card, CardHeader } from '@/components/ui/card';
import { api, getToken } from '@/lib/api-client';
import type { AppointmentOption, Clinic, Invoice, InvoiceStatus, PatientProfile } from './types';

type StaffView = 'admin' | 'reception';
type Props = { roleView: StaffView; title: string; description: string };

type DraftLine = { description: string; quantity: number; unitPrice: number };

const statuses: { value: '' | InvoiceStatus; label: string }[] = [
  { value: '', label: 'All statuses' },
  { value: 'DRAFT', label: 'Draft' },
  { value: 'ISSUED', label: 'Issued' },
  { value: 'PARTIALLY_PAID', label: 'Partially paid' },
  { value: 'PAID', label: 'Paid' },
  { value: 'CANCELLED', label: 'Cancelled' },
  { value: 'REFUNDED', label: 'Refunded' }
];

function money(value: unknown) {
  return Number(value ?? 0).toLocaleString(undefined, { style: 'currency', currency: 'USD' });
}

function balance(invoice: Invoice) {
  return Number(invoice.total) - Number(invoice.paidAmount);
}

function formatDate(value: string) {
  return new Date(value).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
}

function nextLineFromAppointment(appointment?: AppointmentOption) {
  if (!appointment?.service) return { description: 'Consultation', quantity: 1, unitPrice: 0 };
  return { description: appointment.service.name, quantity: 1, unitPrice: Number(appointment.service.price) };
}

export function InvoiceManagementClient({ roleView, title, description }: Props) {
  const [clinics, setClinics] = useState<Clinic[]>([]);
  const [clinicId, setClinicId] = useState('');
  const [patients, setPatients] = useState<PatientProfile[]>([]);
  const [appointments, setAppointments] = useState<AppointmentOption[]>([]);
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [query, setQuery] = useState('');
  const [status, setStatus] = useState<'' | InvoiceStatus>('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [showCreate, setShowCreate] = useState(roleView === 'reception');
  const [patientId, setPatientId] = useState('');
  const [appointmentId, setAppointmentId] = useState('');
  const [discount, setDiscount] = useState(0);
  const [tax, setTax] = useState(0);
  const [lines, setLines] = useState<DraftLine[]>([{ description: 'Consultation', quantity: 1, unitPrice: 0 }]);
  const [paymentInvoiceId, setPaymentInvoiceId] = useState('');
  const [paymentAmount, setPaymentAmount] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('Cash');
  const [paymentReference, setPaymentReference] = useState('');

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    if (!needle) return invoices;
    return invoices.filter((invoice) => [invoice.invoiceNumber, invoice.patient.user.name, invoice.patient.user.email, invoice.status].some((value) => value.toLowerCase().includes(needle)));
  }, [invoices, query]);

  const stats = useMemo(() => ({
    issued: invoices.filter((invoice) => ['ISSUED', 'PARTIALLY_PAID'].includes(invoice.status)).length,
    paid: invoices.filter((invoice) => invoice.status === 'PAID').length,
    revenue: invoices.reduce((sum, invoice) => sum + Number(invoice.paidAmount), 0),
    outstanding: invoices.reduce((sum, invoice) => sum + Math.max(0, balance(invoice)), 0)
  }), [invoices]);

  async function load(nextClinicId = clinicId, nextStatus = status) {
    setLoading(true);
    setError('');
    try {
      const clinicRows = await api<Clinic[]>('/clinics');
      setClinics(clinicRows);
      const activeClinicId = nextClinicId || clinicRows[0]?.id || '';
      setClinicId(activeClinicId);
      if (!activeClinicId) {
        setInvoices([]);
        setPatients([]);
        setAppointments([]);
        return;
      }
      const [invoiceRows, patientRows, appointmentRows] = await Promise.all([
        api<Invoice[]>(`/clinics/${activeClinicId}/invoices?limit=100${nextStatus ? `&status=${nextStatus}` : ''}`),
        api<PatientProfile[]>(`/clinics/${activeClinicId}/patients`),
        api<AppointmentOption[]>(`/clinics/${activeClinicId}/appointments?limit=100`)
      ]);
      setInvoices(invoiceRows);
      setPatients(patientRows);
      setAppointments(appointmentRows.filter((appointment) => !appointment.invoice));
      if (!patientId && patientRows[0]) setPatientId(patientRows[0].id);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load billing records');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { void load(); }, []);

  async function changeClinic(id: string) {
    setClinicId(id);
    setPatientId('');
    setAppointmentId('');
    await load(id, status);
  }

  async function changeStatus(nextStatus: '' | InvoiceStatus) {
    setStatus(nextStatus);
    await load(clinicId, nextStatus);
  }

  function updateLine(index: number, patch: Partial<DraftLine>) {
    setLines((current) => current.map((line, lineIndex) => lineIndex === index ? { ...line, ...patch } : line));
  }

  function selectAppointment(id: string) {
    setAppointmentId(id);
    const appointment = appointments.find((item) => item.id === id);
    if (appointment) {
      setPatientId(appointment.patientId);
      setLines([nextLineFromAppointment(appointment)]);
    }
  }

  async function createInvoice() {
    setSaving(true);
    setError('');
    setNotice('');
    try {
      await api<Invoice>(`/clinics/${clinicId}/invoices`, {
        method: 'POST',
        body: JSON.stringify({ patientId, appointmentId: appointmentId || undefined, discount, tax, items: lines, status: 'ISSUED' })
      });
      setNotice('Invoice created. It is now available to billing staff and the patient portal.');
      setShowCreate(false);
      setAppointmentId('');
      setDiscount(0);
      setTax(0);
      setLines([{ description: 'Consultation', quantity: 1, unitPrice: 0 }]);
      await load(clinicId, status);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to create invoice');
    } finally {
      setSaving(false);
    }
  }

  async function recordPayment(invoice: Invoice) {
    setSaving(true);
    setError('');
    setNotice('');
    try {
      await api<Invoice>(`/invoices/${invoice.id}/payments`, { method: 'POST', body: JSON.stringify({ amount: Number(paymentAmount), method: paymentMethod, reference: paymentReference || undefined }) });
      setNotice('Payment recorded and invoice status recalculated.');
      setPaymentInvoiceId('');
      setPaymentAmount('');
      setPaymentReference('');
      await load(clinicId, status);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to record payment');
    } finally {
      setSaving(false);
    }
  }

  async function downloadPdf(invoice: Invoice) {
    setError('');
    try {
      const token = getToken();
      const apiBase = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:4000/api/v1';
      const response = await fetch(`${apiBase}/invoices/${invoice.id}/pdf`, { headers: token ? { Authorization: `Bearer ${token}` } : undefined });
      if (!response.ok) throw new Error('Unable to download invoice PDF');
      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = `${invoice.invoiceNumber}.pdf`;
      anchor.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to download invoice PDF');
    }
  }

  if (loading) return <LoadingSkeleton />;
  if (error && !clinicId) return <ErrorState message={error} />;
  if (!clinicId) return <EmptyState title="No clinic access" description="Join or create a clinic before using billing." />;

  const createTotal = lines.reduce((sum, line) => sum + line.quantity * line.unitPrice, 0) - discount + tax;

  return <div className="space-y-6">
    <div className="flex flex-wrap items-start justify-between gap-4"><div><h2 className="text-3xl font-bold tracking-tight text-ink">{title}</h2><p className="mt-1 text-sm text-muted">{description}</p></div><div className="flex flex-wrap gap-2">{clinics.length > 1 ? <select className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm" value={clinicId} onChange={(event) => void changeClinic(event.target.value)}>{clinics.map((clinic) => <option key={clinic.id} value={clinic.id}>{clinic.name}</option>)}</select> : null}<Button type="button" onClick={() => setShowCreate((value) => !value)}><Plus className="mr-2 h-4 w-4" />New invoice</Button></div></div>

    <div className="grid gap-4 md:grid-cols-4"><StatCard label="Open invoices" value={stats.issued} icon={ReceiptText} helper="Issued or partial" /><StatCard label="Paid invoices" value={stats.paid} icon={CreditCard} helper="Fully paid" /><StatCard label="Collected" value={money(stats.revenue)} icon={CreditCard} helper="Payments recorded" /><StatCard label="Outstanding" value={money(stats.outstanding)} icon={FileText} helper="Remaining balance" /></div>

    {error ? <p className="rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</p> : null}{notice ? <p className="rounded-xl bg-emerald-50 p-3 text-sm text-emerald-700">{notice}</p> : null}

    {showCreate ? <Card><CardHeader title="Create invoice" description="Create an appointment-linked or standalone patient invoice. Totals are recalculated by the API." />
      <div className="grid gap-4 lg:grid-cols-2">
        <label className="text-sm font-medium text-ink">Appointment optional<select className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2" value={appointmentId} onChange={(event) => selectAppointment(event.target.value)}><option value="">Standalone invoice</option>{appointments.map((appointment) => <option key={appointment.id} value={appointment.id}>{formatDate(appointment.startTime)} · {appointment.patient.user.name} · {appointment.doctor.user.name}</option>)}</select></label>
        <label className="text-sm font-medium text-ink">Patient<select className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2" value={patientId} onChange={(event) => setPatientId(event.target.value)}>{patients.map((patient) => <option key={patient.id} value={patient.id}>{patient.user.name} · {patient.user.email}</option>)}</select></label>
      </div>
      <div className="mt-4 space-y-3">{lines.map((line, index) => <div key={index} className="grid gap-3 rounded-2xl border border-slate-200 bg-white p-3 md:grid-cols-[1fr_110px_140px_90px]"><input className="rounded-xl border border-slate-200 px-3 py-2 text-sm" value={line.description} onChange={(event) => updateLine(index, { description: event.target.value })} placeholder="Description" /><input className="rounded-xl border border-slate-200 px-3 py-2 text-sm" type="number" min="1" value={line.quantity} onChange={(event) => updateLine(index, { quantity: Number(event.target.value) })} /><input className="rounded-xl border border-slate-200 px-3 py-2 text-sm" type="number" min="0" step="0.01" value={line.unitPrice} onChange={(event) => updateLine(index, { unitPrice: Number(event.target.value) })} /><Button type="button" variant="ghost" disabled={lines.length === 1} onClick={() => setLines((current) => current.filter((_, lineIndex) => lineIndex !== index))}>Remove</Button></div>)}</div>
      <div className="mt-4 flex flex-wrap items-end gap-3"><Button type="button" variant="secondary" onClick={() => setLines((current) => [...current, { description: '', quantity: 1, unitPrice: 0 }])}>Add line</Button><label className="text-sm font-medium text-ink">Discount<input className="mt-1 w-32 rounded-xl border border-slate-200 px-3 py-2" type="number" min="0" step="0.01" value={discount} onChange={(event) => setDiscount(Number(event.target.value))} /></label><label className="text-sm font-medium text-ink">Tax<input className="mt-1 w-32 rounded-xl border border-slate-200 px-3 py-2" type="number" min="0" step="0.01" value={tax} onChange={(event) => setTax(Number(event.target.value))} /></label><p className="rounded-2xl bg-slate-50 px-4 py-3 text-sm font-semibold text-ink">Total preview {money(createTotal)}</p><Button type="button" disabled={saving || !patientId || lines.some((line) => !line.description || line.quantity <= 0)} onClick={() => void createInvoice()}>{saving ? 'Creating…' : 'Create invoice'}</Button></div>
    </Card> : null}

    <Card><CardHeader title="Invoices" description="Filter invoices, record payments, and download PDFs." action={<div className="flex flex-wrap gap-2"><SearchInput value={query} onChange={setQuery} placeholder="Search invoices" /><select className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm" value={status} onChange={(event) => void changeStatus(event.target.value as '' | InvoiceStatus)}>{statuses.map((item) => <option key={item.value || 'all'} value={item.value}>{item.label}</option>)}</select></div>} />
      {filtered.length === 0 ? <EmptyState title="No invoices found" description="Create an invoice or change the current filter." /> : <div className="overflow-hidden rounded-2xl border border-slate-200"><table className="min-w-full divide-y divide-slate-200 text-sm"><thead className="bg-slate-50 text-left text-xs uppercase tracking-wide text-slate-500"><tr><th className="px-4 py-3">Invoice</th><th className="px-4 py-3">Patient</th><th className="px-4 py-3">Total</th><th className="px-4 py-3">Paid</th><th className="px-4 py-3">Status</th><th className="px-4 py-3">Actions</th></tr></thead><tbody className="divide-y divide-slate-100 bg-white">{filtered.map((invoice) => <tr key={invoice.id} className="align-top"><td className="px-4 py-4 font-medium text-ink">{invoice.invoiceNumber}<p className="mt-1 text-xs text-muted">{formatDate(invoice.createdAt)}</p>{invoice.appointment ? <p className="mt-1 text-xs text-slate-500">Linked appointment</p> : null}</td><td className="px-4 py-4"><p className="font-medium text-ink">{invoice.patient.user.name}</p><p className="text-xs text-muted">{invoice.patient.user.email}</p></td><td className="px-4 py-4">{money(invoice.total)}<p className="mt-1 text-xs text-muted">Balance {money(balance(invoice))}</p></td><td className="px-4 py-4">{money(invoice.paidAmount)}<p className="mt-1 text-xs text-muted">{invoice.payments.length} payment(s)</p></td><td className="px-4 py-4"><StatusBadge status={invoice.status} /></td><td className="px-4 py-4"><div className="flex flex-wrap gap-2"><Button type="button" variant="secondary" onClick={() => void downloadPdf(invoice)}><Download className="mr-2 h-4 w-4" />PDF</Button>{balance(invoice) > 0 && !['CANCELLED', 'REFUNDED'].includes(invoice.status) ? <Button type="button" variant="primary" onClick={() => { setPaymentInvoiceId(paymentInvoiceId === invoice.id ? '' : invoice.id); setPaymentAmount(String(balance(invoice).toFixed(2))); }}>Record payment</Button> : null}</div>{paymentInvoiceId === invoice.id ? <div className="mt-3 rounded-xl border border-slate-200 bg-slate-50 p-3"><div className="grid gap-2 md:grid-cols-3"><input className="rounded-xl border border-slate-200 px-3 py-2 text-sm" type="number" min="0.01" step="0.01" value={paymentAmount} onChange={(event) => setPaymentAmount(event.target.value)} /><select className="rounded-xl border border-slate-200 px-3 py-2 text-sm" value={paymentMethod} onChange={(event) => setPaymentMethod(event.target.value)}><option>Cash</option><option>Card</option><option>Bank transfer</option><option>Insurance</option></select><input className="rounded-xl border border-slate-200 px-3 py-2 text-sm" value={paymentReference} onChange={(event) => setPaymentReference(event.target.value)} placeholder="Reference optional" /></div><Button className="mt-2" type="button" variant="secondary" disabled={saving || !paymentAmount} onClick={() => void recordPayment(invoice)}>Save payment</Button></div> : null}</td></tr>)}</tbody></table></div>}
    </Card>
  </div>;
}
