import { BarChart3, Bot, CalendarDays, ClipboardList, CreditCard, FileText, ShieldCheck, Siren, Stethoscope, UsersRound } from 'lucide-react';
import { Card } from '@/components/ui/card';
import { MarketingShell } from '@/components/public/site-shell';

const sections = [
  { icon: CalendarDays, title: 'Booking and availability', text: 'Patients and staff can book appointments using clinic services, doctor availability, slot generation, and overlap prevention.' },
  { icon: Siren, title: 'Reception command center', text: 'Confirm visits, create walk-ins, check patients in, call tokens, and keep the waiting room in sync.' },
  { icon: Stethoscope, title: 'Doctor workspace', text: 'Doctors see assigned appointments, open consultation screens, save visit notes, and complete appointments.' },
  { icon: ClipboardList, title: 'Patient records', text: 'Visit history, administrative summaries, follow-up dates, and non-sensitive document uploads are organized per patient.' },
  { icon: CreditCard, title: 'Billing and invoices', text: 'Create invoice line items, calculate totals, record payments, update status, and download invoice PDFs.' },
  { icon: BarChart3, title: 'Analytics reports', text: 'Track appointments, cancellation rate, revenue, doctor volume, queue wait time, and new versus returning patients.' },
  { icon: Bot, title: 'Safe AI assistance', text: 'Generate administrative summaries and operations insights from existing data without medical diagnosis or prescriptions.' },
  { icon: ShieldCheck, title: 'Role and clinic isolation', text: 'Super admin, clinic admin, receptionist, doctor, and patient data access is scoped by role and clinic membership.' }
];

export default function FeaturesPage() {
  return <MarketingShell>
    <section className="mx-auto max-w-7xl px-6 py-16 md:py-24">
      <div className="max-w-3xl"><p className="text-sm font-bold uppercase tracking-[0.25em] text-cyan-700">Platform features</p><h1 className="mt-3 text-5xl font-black tracking-tight text-ink md:text-6xl">A connected operating layer for the full clinic day.</h1><p className="mt-5 text-lg leading-8 text-muted">ClinicOps is structured around the actual flow of work: booking, reception, queue, consultation, billing, reporting, and patient access.</p></div>
      <div className="mt-12 grid gap-5 md:grid-cols-2 lg:grid-cols-4">{sections.map((section) => <Card key={section.title} className="h-full transition hover:-translate-y-1 hover:shadow-xl"><section.icon className="h-8 w-8 text-cyan-600" /><h2 className="mt-5 text-xl font-bold tracking-tight">{section.title}</h2><p className="mt-3 text-sm leading-6 text-muted">{section.text}</p></Card>)}</div>
    </section>
    <section className="mx-auto max-w-7xl px-6 pb-20"><div className="rounded-[2rem] border border-slate-200 bg-white p-8 shadow-soft md:p-10"><div className="grid gap-8 lg:grid-cols-[0.8fr_1.2fr]"><div><p className="text-sm font-bold uppercase tracking-[0.25em] text-cyan-700">Workflow map</p><h2 className="mt-3 text-3xl font-black tracking-tight">From request to revenue in one system.</h2><p className="mt-4 text-muted">Every step creates auditable operational data that powers dashboards and reporting.</p></div><div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{['Book request', 'Confirm visit', 'Check in', 'Call token', 'Consult', 'Invoice', 'Collect', 'Report'].map((step, i) => <div key={step} className="rounded-2xl bg-slate-50 p-4"><p className="text-xs font-bold text-cyan-700">Step {i + 1}</p><p className="mt-2 font-semibold text-ink">{step}</p></div>)}</div></div></div></section>
  </MarketingShell>;
}
