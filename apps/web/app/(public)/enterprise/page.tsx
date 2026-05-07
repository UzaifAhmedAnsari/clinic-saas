import Link from 'next/link';
import { ArrowRight, CheckCircle2, ShieldCheck } from 'lucide-react';
import { MarketingShell } from '@/components/public/site-shell';

const items = ['Multi-clinic workspace governance', 'Role-scoped data isolation', 'Audit log foundation', 'Deployment-ready Docker files', 'AI safety boundaries', 'Migration and rollout planning'];

export default function EnterprisePage() {
  return <MarketingShell><section className="mx-auto max-w-7xl px-6 py-16 md:py-24"><div className="rounded-[2rem] bg-ink p-8 text-white shadow-soft md:p-12"><ShieldCheck className="h-10 w-10 text-cyan-200" /><h1 className="mt-6 max-w-4xl text-5xl font-black tracking-tight md:text-6xl">Enterprise controls for clinic networks and serious operators.</h1><p className="mt-5 max-w-2xl text-lg leading-8 text-slate-300">ClinicOps is structured for multi-role operations, clinic isolation, auditability, and production deployment hardening.</p><div className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{items.map((item) => <div key={item} className="rounded-2xl border border-white/10 bg-white/10 p-4 text-sm font-semibold"><CheckCircle2 className="mb-3 h-5 w-5 text-cyan-200" />{item}</div>)}</div><Link href="/contact" className="mt-8 inline-flex h-12 items-center rounded-2xl bg-white px-5 text-sm font-bold text-ink">Talk to sales <ArrowRight className="ml-2 h-4 w-4" /></Link></div></section></MarketingShell>;
}
