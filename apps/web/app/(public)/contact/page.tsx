import { MessageSquare } from 'lucide-react';
import { Card } from '@/components/ui/card';
import { MarketingShell } from '@/components/public/site-shell';
import { ContactSalesForm } from '@/components/public/contact-sales-form';

export default function ContactPage() {
  return <MarketingShell><section className="mx-auto grid max-w-7xl gap-8 px-6 py-16 md:py-24 lg:grid-cols-[0.9fr_1.1fr]"><div><p className="text-sm font-bold uppercase tracking-[0.25em] text-cyan-700">Contact</p><h1 className="mt-3 text-5xl font-black tracking-tight text-ink md:text-6xl">Build a clinic workflow that feels finished.</h1><p className="mt-5 text-lg leading-8 text-muted">Tell us about your clinic, team, and operational pain points. The request is stored as a sales support message in the backend.</p><div className="mt-8 grid gap-3"><div className="rounded-2xl bg-white/80 p-4 text-sm font-semibold shadow-sm">Response planning for single-location clinics</div><div className="rounded-2xl bg-white/80 p-4 text-sm font-semibold shadow-sm">Rollout planning for multi-clinic networks</div><div className="rounded-2xl bg-white/80 p-4 text-sm font-semibold shadow-sm">Migration paths for patient, invoice, and appointment records</div></div></div><Card className="bg-white/90"><div className="mb-6 flex h-12 w-12 items-center justify-center rounded-2xl bg-cyan-50 text-cyan-700"><MessageSquare className="h-6 w-6" /></div><ContactSalesForm /></Card></section></MarketingShell>;
}
