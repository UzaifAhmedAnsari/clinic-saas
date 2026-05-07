'use client';

import Link from 'next/link';
import { useState } from 'react';
import { ArrowLeft, Mail } from 'lucide-react';
import { api } from '@/lib/api-client';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';

type ForgotResponse = { message: string; resetUrl?: string; emailPreview?: { subject: string; plainText: string } };

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [result, setResult] = useState<ForgotResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setLoading(true); setError(''); setResult(null);
    try { setResult(await api<ForgotResponse>('/auth/forgot-password', { method: 'POST', body: JSON.stringify({ email }) })); }
    catch (e) { setError(e instanceof Error ? e.message : 'Reset request failed'); }
    finally { setLoading(false); }
  }
  return <main className="flex min-h-screen items-center justify-center bg-[radial-gradient(circle_at_top,rgba(103,232,249,0.30),transparent_36%),#f8fafc] px-4 py-10"><Card className="w-full max-w-lg bg-white/90"><Link href="/login" className="mb-5 inline-flex items-center text-sm font-bold text-cyan-700"><ArrowLeft className="mr-2 h-4 w-4" />Back to sign in</Link><div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-cyan-50 text-cyan-700"><Mail className="h-6 w-6" /></div><h1 className="mt-5 text-3xl font-black tracking-tight">Reset your password</h1><p className="mt-2 text-sm text-muted">Enter your account email. In local development, ClinicOps shows the reset link and rendered email preview.</p><form onSubmit={submit} className="mt-6 space-y-4"><label className="block text-sm font-semibold">Email<input value={email} onChange={(e) => setEmail(e.target.value)} className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 outline-none ring-cyan-100 focus:ring-4" /></label>{error ? <p className="rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</p> : null}<Button className="w-full" disabled={loading}>{loading ? 'Preparing reset...' : 'Send reset instructions'}</Button></form>{result ? <div className="mt-5 rounded-2xl bg-slate-50 p-4 text-sm"><p className="font-bold text-ink">{result.message}</p>{result.resetUrl ? <Link href={result.resetUrl.replace('http://localhost:3000', '')} className="mt-3 block break-all font-semibold text-cyan-700">Open local reset link</Link> : null}{result.emailPreview ? <pre className="mt-3 max-h-44 overflow-auto whitespace-pre-wrap rounded-xl bg-white p-3 text-xs text-slate-600">{result.emailPreview.plainText}</pre> : null}</div> : null}</Card></main>;
}
