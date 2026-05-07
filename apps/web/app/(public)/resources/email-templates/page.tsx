import { Mail } from 'lucide-react';
import { Card } from '@/components/ui/card';
import { MarketingShell } from '@/components/public/site-shell';

const templates = [
  ['password-reset', 'Password reset', 'Secure reset link with expiry language.'],
  ['welcome', 'Welcome email', 'New workspace onboarding message.'],
  ['appointment-confirmed', 'Appointment confirmed', 'Patient appointment confirmation.'],
  ['invoice-paid', 'Invoice paid', 'Payment receipt confirmation.'],
  ['sales-lead', 'Sales lead reply', 'Product walkthrough follow-up.']
];

export default function EmailTemplatesPage() {
  return <MarketingShell><section className="mx-auto max-w-7xl px-6 py-16 md:py-24"><Mail className="h-10 w-10 text-cyan-600" /><h1 className="mt-5 text-5xl font-black tracking-tight text-ink">Email template library</h1><p className="mt-4 max-w-2xl text-lg text-muted">Templates are available through the API at <code>/api/v1/email-templates</code> and <code>/api/v1/email-templates/:key/preview</code>.</p><div className="mt-10 grid gap-5 md:grid-cols-2 lg:grid-cols-3">{templates.map(([key, title, text]) => <Card key={key} className="bg-white/90"><p className="text-xs font-bold uppercase tracking-[0.2em] text-cyan-700">{key}</p><h2 className="mt-3 text-xl font-black">{title}</h2><p className="mt-2 text-sm leading-6 text-muted">{text}</p><p className="mt-4 rounded-xl bg-slate-50 p-3 text-xs text-slate-600">Preview endpoint: /api/v1/email-templates/{key}/preview</p></Card>)}</div></section></MarketingShell>;
}
