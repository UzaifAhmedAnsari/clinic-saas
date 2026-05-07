import { Eye, FileClock, LockKeyhole, ShieldCheck, UserCheck } from 'lucide-react';
import { Card } from '@/components/ui/card';
import { MarketingShell } from '@/components/public/site-shell';

const items = [
  { icon: UserCheck, title: 'Role-based access', text: 'Separate workspaces for super admins, clinic admins, receptionists, doctors, and patients.' },
  { icon: LockKeyhole, title: 'Clinic scoping', text: 'Protected API flows validate clinic membership before returning or changing clinic data.' },
  { icon: FileClock, title: 'Audit trail', text: 'Important activity is captured in audit logs for operational accountability.' },
  { icon: Eye, title: 'Patient-safe summaries', text: 'Patient-facing AI output carries the required administrative-only disclaimer.' }
];

export default function SecurityPage() {
  return <MarketingShell>
    <section className="mx-auto max-w-7xl px-6 py-16 md:py-24">
      <div className="max-w-3xl"><p className="text-sm font-bold uppercase tracking-[0.25em] text-cyan-700">Security model</p><h1 className="mt-3 text-5xl font-black tracking-tight md:text-6xl">Access control and auditability built into the product flow.</h1><p className="mt-5 text-lg leading-8 text-muted">ClinicOps separates user roles, scopes clinic data, and keeps AI administrative-only. Production deployments should connect organization-specific compliance, backups, monitoring, and security policies.</p></div>
      <div className="mt-12 grid gap-5 md:grid-cols-2 lg:grid-cols-4">{items.map((item) => <Card key={item.title}><item.icon className="h-8 w-8 text-cyan-600" /><h2 className="mt-5 text-xl font-bold">{item.title}</h2><p className="mt-3 text-sm leading-6 text-muted">{item.text}</p></Card>)}</div>
      <Card className="mt-8 bg-ink text-white"><ShieldCheck className="h-8 w-8 text-cyan-300" /><h2 className="mt-5 text-3xl font-black tracking-tight">AI safety boundary</h2><p className="mt-3 max-w-3xl text-slate-300">AI in ClinicOps summarizes existing notes and operational metrics only. It does not diagnose, prescribe, triage emergencies, or replace professional medical advice.</p></Card>
    </section>
  </MarketingShell>;
}
