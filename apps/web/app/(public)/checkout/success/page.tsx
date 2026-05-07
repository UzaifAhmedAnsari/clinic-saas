import Link from 'next/link';
import { CheckCircle2 } from 'lucide-react';
import { Card } from '@/components/ui/card';
import { MarketingShell } from '@/components/public/site-shell';

export default function CheckoutSuccessPage() {
  return <MarketingShell><section className="mx-auto flex max-w-3xl items-center justify-center px-6 py-16 md:py-24"><Card className="w-full bg-white/90 text-center"><CheckCircle2 className="mx-auto h-14 w-14 text-emerald-600" /><h1 className="mt-5 text-4xl font-black tracking-tight">Subscription activated</h1><p className="mt-3 text-muted">Your ClinicOps billing workspace is ready.</p><Link href="/admin/dashboard" className="mt-6 inline-flex h-11 items-center rounded-2xl bg-ink px-5 text-sm font-bold text-white">Open dashboard</Link></Card></section></MarketingShell>;
}
