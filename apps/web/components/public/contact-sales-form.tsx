'use client';

import { useState } from 'react';
import { Send } from 'lucide-react';
import { api } from '@/lib/api-client';
import { Button } from '@/components/ui/button';

type Response = { response: string };

export function ContactSalesForm() {
  const [form, setForm] = useState({ name: '', email: '', clinicName: '', teamSize: '8', message: '' });
  const [status, setStatus] = useState('');
  const [loading, setLoading] = useState(false);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setLoading(true);
    setStatus('');
    try {
      const data = await api<Response>('/support/contact-sales', { method: 'POST', body: JSON.stringify({ ...form, teamSize: Number(form.teamSize) }) });
      setStatus(data.response);
      setForm({ name: '', email: '', clinicName: '', teamSize: '8', message: '' });
    } catch (error) {
      setStatus(error instanceof Error ? error.message : 'Unable to submit request.');
    } finally {
      setLoading(false);
    }
  }

  return <form onSubmit={submit} className="grid gap-4">
    <div className="grid gap-4 sm:grid-cols-2">
      <label className="text-sm font-semibold">Name<input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 outline-none ring-cyan-100 focus:ring-4" /></label>
      <label className="text-sm font-semibold">Email<input value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 outline-none ring-cyan-100 focus:ring-4" /></label>
    </div>
    <div className="grid gap-4 sm:grid-cols-2">
      <label className="text-sm font-semibold">Clinic name<input value={form.clinicName} onChange={(e) => setForm({ ...form, clinicName: e.target.value })} className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 outline-none ring-cyan-100 focus:ring-4" /></label>
      <label className="text-sm font-semibold">Team size<input value={form.teamSize} onChange={(e) => setForm({ ...form, teamSize: e.target.value })} type="number" className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 outline-none ring-cyan-100 focus:ring-4" /></label>
    </div>
    <label className="text-sm font-semibold">What do you want to improve?<textarea value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })} rows={4} className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 outline-none ring-cyan-100 focus:ring-4" /></label>
    {status ? <p className="rounded-xl bg-cyan-50 p-3 text-sm text-cyan-800">{status}</p> : null}
    <Button disabled={loading} className="w-full sm:w-auto">{loading ? 'Sending...' : 'Request product walkthrough'} <Send className="ml-2 h-4 w-4" /></Button>
  </form>;
}
