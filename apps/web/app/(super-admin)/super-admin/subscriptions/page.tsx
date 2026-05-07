import { CheckCircle2, CreditCard, ShieldCheck, TrendingUp } from 'lucide-react';
import { StatCard } from '@/components/common/stat-card';
import { Card, CardHeader } from '@/components/ui/card';
import { SubscriptionCheckoutButton } from '@/features/billing/subscription-checkout-client';

export default function Page() {
  const plans = [
    { key: 'starter', name: 'Starter Clinic', price: '$49/mo', details: ['Single-clinic workspace', 'Appointments and live queue', 'Safe AI summaries'] },
    { key: 'clinic-pro', name: 'Clinic Pro', price: '$129/mo', details: ['Revenue analytics', 'Consultation records', 'AI insights', 'Mock Stripe checkout'] },
    { key: 'network', name: 'Network', price: '$399/mo', details: ['Multi-tenant controls', 'Audit and analytics', 'Deployment assistance'] }
  ];
  return <div className="space-y-6">
    <div><h2 className="text-3xl font-bold tracking-tight text-ink">Subscriptions</h2><p className="mt-1 text-sm text-muted">Plan management workspace with local mock Stripe checkout and subscription records.</p></div>
    <div className="grid gap-4 md:grid-cols-3"><StatCard label="Billing mode" value="Checkout" icon={CreditCard} helper="Mock Stripe locally" /><StatCard label="Scope" value="Multi-tenant" icon={ShieldCheck} helper="Clinic-level subscriptions" /><StatCard label="Revenue" value="Trackable" icon={TrendingUp} helper="Ready for webhooks" /></div>
    <div className="grid gap-4 lg:grid-cols-3">{plans.map((plan) => <Card key={plan.name}><CardHeader title={plan.name} description={plan.price} /><ul className="space-y-2 text-sm text-slate-600">{plan.details.map((item) => <li key={item} className="flex gap-2"><CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-cyan-600" />{item}</li>)}</ul><SubscriptionCheckoutButton planKey={plan.key} /></Card>)}</div>
  </div>;
}
