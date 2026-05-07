import { Building2, HeartHandshake, ShieldCheck, Workflow } from 'lucide-react';
import { Card } from '@/components/ui/card';
import { MarketingShell } from '@/components/public/site-shell';

const values = [
  { icon: Workflow, title: 'Operational first', text: 'ClinicOps focuses on the everyday flow of clinic work: appointments, reception, records, billing, and reporting.' },
  { icon: ShieldCheck, title: 'Safety by design', text: 'AI features are limited to administrative summaries of existing information and never replace clinical judgment.' },
  { icon: Building2, title: 'Multi-clinic ready', text: 'The platform keeps clinic data scoped by membership and role, so teams only see what they are allowed to access.' },
  { icon: HeartHandshake, title: 'Patient-friendly', text: 'Patients can book visits, review appointments, see invoices, and access safe summaries through a dedicated portal.' }
];

export default function AboutPage() {
  return <MarketingShell>
    <section className="mx-auto max-w-7xl px-6 py-16 md:py-24">
      <div className="max-w-3xl"><p className="text-sm font-bold uppercase tracking-[0.25em] text-cyan-700">About ClinicOps</p><h1 className="mt-3 text-5xl font-black tracking-tight md:text-6xl">Built for clinics that have outgrown spreadsheets, paper queues, and disconnected tools.</h1><p className="mt-5 text-lg leading-8 text-muted">ClinicOps centralizes the operational side of care delivery without pretending to be a diagnosis system. It helps teams coordinate patients, appointments, queues, invoices, and reports in one professional SaaS workspace.</p></div>
      <div className="mt-12 grid gap-5 md:grid-cols-2 lg:grid-cols-4">{values.map((value) => <Card key={value.title}><value.icon className="h-8 w-8 text-cyan-600" /><h2 className="mt-5 text-xl font-bold">{value.title}</h2><p className="mt-3 text-sm leading-6 text-muted">{value.text}</p></Card>)}</div>
    </section>
  </MarketingShell>;
}
