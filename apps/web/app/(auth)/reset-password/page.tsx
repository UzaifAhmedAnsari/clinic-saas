'use client';

import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useState } from 'react';
import { LockKeyhole } from 'lucide-react';
import { api } from '@/lib/api-client';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';

export default function ResetPasswordPage() {
  const params = useSearchParams();
  const [password, setPassword] = useState('');
  const [status, setStatus] = useState('');
  const [loading, setLoading] = useState(false);
  const token = params.get('token') ?? '';
  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setLoading(true); setStatus('');
    try { const result = await api<{ message: string }>('/auth/reset-password', { method: 'POST', body: JSON.stringify({ token, password }) }); setStatus(result.message); }
    catch (e) { setStatus(e instanceof Error ? e.message : 'Password reset failed'); }
    finally { setLoading(false); }
  }
  return <main className="flex min-h-screen items-center justify-center bg-[radial-gradient(circle_at_top,rgba(103,232,249,0.30),transparent_36%),#f8fafc] px-4 py-10"><Card className="w-full max-w-md bg-white/90"><div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-cyan-50 text-cyan-700"><LockKeyhole className="h-6 w-6" /></div><h1 className="mt-5 text-3xl font-black tracking-tight">Choose a new password</h1><p className="mt-2 text-sm text-muted">Your reset link is validated on the API and can only be used once.</p><form onSubmit={submit} className="mt-6 space-y-4"><label className="block text-sm font-semibold">New password<input type="password" value={password} onChange={(e) => setPassword(e.target.value)} className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 outline-none ring-cyan-100 focus:ring-4" /></label><Button className="w-full" disabled={loading || !token}>{loading ? 'Updating...' : 'Reset password'}</Button></form>{status ? <p className="mt-5 rounded-xl bg-cyan-50 p-3 text-sm text-cyan-800">{status}</p> : null}<Link href="/login" className="mt-5 block text-center text-sm font-bold text-cyan-700">Return to sign in</Link></Card></main>;
}
