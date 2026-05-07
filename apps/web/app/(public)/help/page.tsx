import { HelpCircle } from 'lucide-react';
import { Card } from '@/components/ui/card';
import { MarketingShell } from '@/components/public/site-shell';

const faqs = [
  ['How do I reset my password?', 'Use Forgot password from the login page. In local development, the API returns a secure reset preview link.'],
  ['Does ClinicOps provide medical advice?', 'No. AI is limited to administrative summaries and operational insights. Patient-facing summaries include a disclaimer.'],
  ['How do payments work?', 'Phase 12 includes mock Stripe-style checkout and subscription records. Real Stripe keys can be wired for production.'],
  ['Can clinics have separate data?', 'Yes. Clinic membership and role checks scope protected data by clinic.']
];

export default function HelpPage() {
  return <MarketingShell><section className="mx-auto max-w-5xl px-6 py-16 md:py-24"><HelpCircle className="h-10 w-10 text-cyan-600" /><h1 className="mt-5 text-5xl font-black tracking-tight text-ink">Help center</h1><p className="mt-4 text-lg text-muted">Answers for common ClinicOps setup, workflow, billing, and safety questions.</p><div className="mt-10 grid gap-4">{faqs.map(([q, a]) => <Card key={q} className="bg-white/90"><h2 className="text-lg font-bold">{q}</h2><p className="mt-2 text-sm leading-6 text-muted">{a}</p></Card>)}</div></section></MarketingShell>;
}
