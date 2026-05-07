'use client';

import Link from 'next/link';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { HeartPulse } from 'lucide-react';
import { api } from '@/lib/api-client';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';

export default function RegisterPage() {
  const router = useRouter();
  const [form, setForm] = useState({ name: '', email: '', password: '', role: 'PATIENT' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setLoading(true); setError('');
    try { await api('/auth/register', { method: 'POST', body: JSON.stringify(form) }); router.push('/login'); } catch (e) { setError(e instanceof Error ? e.message : 'Registration failed'); } finally { setLoading(false); }
  }
  return <main className="flex min-h-screen items-center justify-center bg-[radial-gradient(circle_at_top,rgba(103,232,249,0.30),transparent_36%),#f8fafc] px-4 py-10"><Card className="w-full max-w-md"><Link href="/" className="mb-5 flex items-center gap-3 font-bold"><span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-ink text-white"><HeartPulse className="h-5 w-5" /></span>ClinicOps</Link><h1 className="text-3xl font-black tracking-tight">Create patient account</h1><p className="mt-2 text-sm text-muted">Register to book appointments and manage your patient portal.</p><form onSubmit={submit} className="mt-6 space-y-4">{(['name','email','password'] as const).map((field) => <label className="block text-sm font-semibold capitalize" key={field}>{field}<input className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 outline-none ring-cyan-100 focus:ring-4" type={field === 'password' ? 'password' : 'text'} value={form[field]} onChange={(e) => setForm({ ...form, [field]: e.target.value })} /></label>)}{error ? <p className="rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</p> : null}<Button className="w-full" disabled={loading}>{loading ? 'Creating account...' : 'Create account'}</Button></form><p className="mt-5 text-center text-sm text-muted">Already have an account? <Link className="font-semibold text-cyan-700" href="/login">Sign in</Link></p></Card></main>;
}
