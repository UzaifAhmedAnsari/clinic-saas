import Link from 'next/link';
import { CheckCircle2 } from 'lucide-react';
import { Card } from '@/components/ui/card';
import { MarketingShell } from '@/components/public/site-shell';

const plans = [
  { name: 'Starter', price: '$49', text: 'For a single clinic starting with bookings and patient records.', features: ['1 clinic workspace', '5 team members', 'Appointment booking', 'Patient portal', 'Basic invoices'] },
  { name: 'Clinic Pro', price: '$129', text: 'For clinics that need reception, queue, billing, and reports.', features: ['Unlimited team members', 'Live queue board', 'Consultation notes', 'Revenue analytics', 'AI admin summaries'], featured: true },
  { name: 'Network', price: 'Custom', text: 'For multi-location clinic groups with governance needs.', features: ['Multiple clinics', 'Audit logs', 'Advanced permissions', 'Priority support', 'Deployment assistance'] }
];

export default function PricingPage() {
  return <MarketingShell>
    <section className="mx-auto max-w-7xl px-6 py-16 md:py-24">
      <div className="max-w-3xl"><p className="text-sm font-bold uppercase tracking-[0.25em] text-cyan-700">Pricing</p><h1 className="mt-3 text-5xl font-black tracking-tight text-ink md:text-6xl">Simple plans for clinics that want operational clarity.</h1><p className="mt-5 text-lg leading-8 text-muted">Choose the workspace size that matches your clinic operations. Payment gateway wiring can be connected during production deployment.</p></div>
      <div className="mt-12 grid gap-5 lg:grid-cols-3">{plans.map((plan) => <Card key={plan.name} className={plan.featured ? 'relative border-cyan-300 bg-cyan-50/60 ring-2 ring-cyan-200' : ''}>{plan.featured ? <span className="absolute right-5 top-5 rounded-full bg-cyan-600 px-3 py-1 text-xs font-bold text-white">Most popular</span> : null}<h2 className="text-2xl font-black">{plan.name}</h2><p className="mt-3 text-sm leading-6 text-muted">{plan.text}</p><p className="mt-6 text-5xl font-black tracking-tight">{plan.price}<span className="text-base font-semibold text-muted">{plan.price.startsWith('$') ? '/mo' : ''}</span></p><Link href="/contact" className="mt-6 inline-flex h-11 w-full items-center justify-center rounded-2xl bg-ink px-4 text-sm font-bold text-white transition hover:bg-slate-800">Talk to sales</Link><div className="mt-6 space-y-3">{plan.features.map((feature) => <p key={feature} className="flex items-center gap-2 text-sm text-slate-700"><CheckCircle2 className="h-4 w-4 text-cyan-600" />{feature}</p>)}</div></Card>)}</div>
    </section>
  </MarketingShell>;
}
