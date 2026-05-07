'use client';

import Link from 'next/link';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowRight, Building2, Github, LockKeyhole } from 'lucide-react';
import { api } from '@/lib/api-client';
import { roleHome } from '@/lib/routes';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';

type LoginResponse = { accessToken: string; user: { role: string } };
type SocialIntent = { provider: string; configured: boolean; message: string; authUrl?: string };

const providers = [
  { id: 'google', label: 'Google', icon: 'G' },
  { id: 'github', label: 'GitHub', icon: 'GH' },
  { id: 'apple', label: 'Apple', icon: '' },
  { id: 'microsoft', label: 'Microsoft', icon: 'MS' }
];

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState('admin@clinicops.dev');
  const [password, setPassword] = useState('Password123!');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setLoading(true); setError('');
    try {
      const data = await api<LoginResponse>('/auth/login', { method: 'POST', body: JSON.stringify({ email, password }) });
      localStorage.setItem('clinicops.accessToken', data.accessToken);
      router.push(roleHome[data.user.role] ?? '/admin/dashboard');
    } catch (e) { setError(e instanceof Error ? e.message : 'Login failed'); } finally { setLoading(false); }
  }
  async function social(provider: string) {
    setError('');
    try {
      const data = await api<SocialIntent>('/auth/social-intent', { method: 'POST', body: JSON.stringify({ provider }) });
      if (data.configured && data.authUrl) window.location.href = data.authUrl;
      else setError(data.message);
    } catch (e) { setError(e instanceof Error ? e.message : 'Social login is unavailable.'); }
  }
  return <main className="grid min-h-screen bg-[radial-gradient(circle_at_top_left,rgba(103,232,249,0.36),transparent_32%),#f8fafc] lg:grid-cols-[1.05fr_0.95fr]">
    <section className="hidden flex-col justify-between p-10 lg:flex">
      <Link href="/" className="flex items-center gap-3 text-lg font-bold text-ink"><span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-ink text-white"><Building2 className="h-5 w-5" /></span>ClinicOps</Link>
      <div className="max-w-xl"><p className="text-sm font-bold uppercase tracking-[0.25em] text-cyan-700">Secure workspace</p><h1 className="mt-4 text-6xl font-black tracking-tight text-ink">Sign in to the clinic command center.</h1><p className="mt-5 text-lg leading-8 text-muted">Email/password, password recovery, and social-login provider readiness for modern SaaS authentication.</p></div>
      <p className="text-sm text-muted">Role-based access keeps every clinic workspace scoped to the right team.</p>
    </section>
    <section className="flex items-center justify-center px-4 py-10"><Card className="w-full max-w-md bg-white/90"><div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-cyan-50 text-cyan-700"><LockKeyhole className="h-6 w-6" /></div><h2 className="mt-5 text-3xl font-black tracking-tight">Welcome back</h2><p className="mt-2 text-sm text-muted">Use your ClinicOps account credentials to continue.</p><div className="mt-6 grid grid-cols-2 gap-2">{providers.map((provider) => <button key={provider.id} onClick={() => void social(provider.id)} className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-bold text-slate-700 transition hover:bg-slate-50"><span className="mr-2 inline-flex h-6 w-6 items-center justify-center rounded-lg bg-slate-100 text-[10px]">{provider.icon}</span>{provider.label}</button>)}</div><div className="my-5 flex items-center gap-3 text-xs font-bold uppercase tracking-[0.2em] text-muted"><span className="h-px flex-1 bg-slate-200" />or<span className="h-px flex-1 bg-slate-200" /></div><form onSubmit={submit} className="space-y-4"><label className="block text-sm font-semibold">Email<input className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 outline-none ring-cyan-100 focus:ring-4" value={email} onChange={(e) => setEmail(e.target.value)} /></label><label className="block text-sm font-semibold">Password<input className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 outline-none ring-cyan-100 focus:ring-4" type="password" value={password} onChange={(e) => setPassword(e.target.value)} /></label><div className="text-right"><Link href="/forgot-password" className="text-sm font-bold text-cyan-700">Forgot password?</Link></div>{error ? <p className="rounded-xl bg-amber-50 p-3 text-sm text-amber-800">{error}</p> : null}<Button className="w-full" disabled={loading}>{loading ? 'Signing in...' : 'Sign in'} <ArrowRight className="ml-2 h-4 w-4" /></Button></form><p className="mt-5 text-center text-sm text-muted">New patient? <Link className="font-semibold text-cyan-700" href="/register">Create an account</Link></p></Card></section>
  </main>;
}
