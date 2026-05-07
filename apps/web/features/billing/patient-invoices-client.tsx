'use client';

import { useEffect, useMemo, useState } from 'react';
import { Download, FileText } from 'lucide-react';
import { EmptyState } from '@/components/common/empty-state';
import { ErrorState } from '@/components/common/error-state';
import { LoadingSkeleton } from '@/components/common/loading-skeleton';
import { StatCard } from '@/components/common/stat-card';
import { StatusBadge } from '@/components/common/status-badge';
import { Button } from '@/components/ui/button';
import { Card, CardHeader } from '@/components/ui/card';
import { api, getToken } from '@/lib/api-client';
import type { Invoice, PatientProfile } from './types';

function money(value: unknown) {
  return Number(value ?? 0).toLocaleString(undefined, { style: 'currency', currency: 'USD' });
}

function balance(invoice: Invoice) {
  return Number(invoice.total) - Number(invoice.paidAmount);
}

export function PatientInvoicesClient() {
  const [profile, setProfile] = useState<PatientProfile | null>(null);
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const stats = useMemo(() => ({
    open: invoices.filter((invoice) => ['ISSUED', 'PARTIALLY_PAID'].includes(invoice.status)).length,
    paid: invoices.filter((invoice) => invoice.status === 'PAID').length,
    balance: invoices.reduce((sum, invoice) => sum + Math.max(0, balance(invoice)), 0)
  }), [invoices]);

  async function load() {
    setLoading(true);
    setError('');
    try {
      const profileRow = await api<PatientProfile | null>('/patients/me/profile');
      setProfile(profileRow);
      if (!profileRow) {
        setInvoices([]);
        return;
      }
      setInvoices(await api<Invoice[]>(`/patients/${profileRow.id}/invoices`));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load invoices');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { void load(); }, []);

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
  if (error && invoices.length === 0) return <ErrorState message={error} />;
  if (!profile) return <EmptyState title="No patient profile" description="Create or join a clinic profile before viewing invoices." />;

  return <div className="space-y-6">
    <div><h2 className="text-3xl font-bold tracking-tight text-ink">Patient invoices</h2><p className="mt-1 text-sm text-muted">View invoices, payment status, balances, and downloadable PDF copies.</p></div>
    <div className="grid gap-4 md:grid-cols-3"><StatCard label="Open invoices" value={stats.open} icon={FileText} helper="Issued or partial" /><StatCard label="Paid invoices" value={stats.paid} icon={FileText} helper="Closed balances" /><StatCard label="Outstanding balance" value={money(stats.balance)} icon={FileText} helper="Remaining to pay" /></div>
    {error ? <p className="rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</p> : null}
    <Card><CardHeader title="Invoice history" description="Patient-visible billing records only." />
      {invoices.length === 0 ? <EmptyState title="No invoices yet" description="Invoices appear here after your clinic creates them." /> : <div className="grid gap-3">{invoices.map((invoice) => <div key={invoice.id} className="rounded-2xl border border-slate-200 bg-white p-4"><div className="flex flex-wrap items-start justify-between gap-3"><div><p className="font-semibold text-ink">{invoice.invoiceNumber}</p><p className="text-sm text-muted">{invoice.clinic?.name ?? 'Clinic'} · {new Date(invoice.createdAt).toLocaleDateString()}</p></div><StatusBadge status={invoice.status} /></div><div className="mt-4 grid gap-3 text-sm md:grid-cols-4"><p><span className="block text-muted">Total</span><strong>{money(invoice.total)}</strong></p><p><span className="block text-muted">Paid</span><strong>{money(invoice.paidAmount)}</strong></p><p><span className="block text-muted">Balance</span><strong>{money(balance(invoice))}</strong></p><p><span className="block text-muted">Items</span><strong>{invoice.items.length}</strong></p></div><div className="mt-4 flex justify-end"><Button type="button" variant="secondary" onClick={() => void downloadPdf(invoice)}><Download className="mr-2 h-4 w-4" />Download PDF</Button></div></div>)}</div>}
    </Card>
  </div>;
}
