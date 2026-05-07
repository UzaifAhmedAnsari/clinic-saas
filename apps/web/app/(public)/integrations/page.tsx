import { Bot, Calendar, CreditCard, Mail, MessageSquare, Webhook } from 'lucide-react';
import { Card } from '@/components/ui/card';
import { MarketingShell } from '@/components/public/site-shell';

const integrations = [
  { icon: CreditCard, title: 'Stripe-style checkout', text: 'Local mock checkout sessions today, with clear production slots for Stripe keys and webhooks.' },
  { icon: Mail, title: 'Email templates', text: 'Password reset, welcome, appointment, invoice, and sales templates are previewable and ready for provider wiring.' },
  { icon: Bot, title: 'AI providers', text: 'Mock AI fallback plus OpenAI/Gemini adapter slots for administrative summaries and insights.' },
  { icon: MessageSquare, title: 'Support chat', text: 'Product help chat captures support messages and returns guided operational answers.' },
  { icon: Calendar, title: 'Calendar-ready architecture', text: 'Availability and slots are structured for future Google Calendar or Outlook sync.' },
  { icon: Webhook, title: 'Webhook-ready billing', text: 'Stripe webhook endpoint is present for production payment event handling.' }
];

export default function IntegrationsPage() {
  return <MarketingShell><section className="mx-auto max-w-7xl px-6 py-16 md:py-24"><div className="max-w-3xl"><p className="text-sm font-bold uppercase tracking-[0.25em] text-cyan-700">Integrations</p><h1 className="mt-3 text-5xl font-black tracking-tight text-ink md:text-6xl">Built to connect with the tools real clinics expect.</h1><p className="mt-5 text-lg leading-8 text-muted">Phase 12 adds integration surfaces instead of hardcoding fake features: billing checkout, email previews, AI providers, support chat, and webhook foundations.</p></div><div className="mt-12 grid gap-5 md:grid-cols-2 lg:grid-cols-3">{integrations.map((item) => <Card key={item.title} className="bg-white/90"><item.icon className="h-8 w-8 text-cyan-600" /><h2 className="mt-5 text-xl font-bold">{item.title}</h2><p className="mt-3 text-sm leading-6 text-muted">{item.text}</p></Card>)}</div></section></MarketingShell>;
}
