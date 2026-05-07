'use client';

import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useState } from 'react';
import { CheckCircle2, CreditCard } from 'lucide-react';
import { api } from '@/lib/api-client';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { MarketingShell } from '@/components/public/site-shell';

export default function MockCheckoutPage() {
  const params = useSearchParams();
  const sessionId = params.get('sessionId') ?? '';
  const [status, setStatus] = useState('');
  const [loading, setLoading] = useState(false);
  async function complete() {
    setLoading(true); setStatus('');
    try { await api(`/billing/checkout-sessions/${sessionId}/complete`, { method: 'POST' }); setStatus('Payment completed in mock Stripe mode. Subscription record is active when a clinic was attached.'); }
    catch (e) { setStatus(e instanceof Error ? e.message : 'Checkout failed'); }
    finally { setLoading(false); }
  }
  return <MarketingShell><section className="mx-auto flex max-w-3xl items-center justify-center px-6 py-16 md:py-24"><Card className="w-full bg-white/90"><div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-cyan-50 text-cyan-700"><CreditCard className="h-7 w-7" /></div><h1 className="mt-5 text-4xl font-black tracking-tight">Mock Stripe checkout</h1><p className="mt-3 text-muted">Use this local checkout simulator to validate the subscription flow without charging a real card.</p><div className="mt-6 rounded-2xl bg-slate-50 p-4 text-sm"><p><strong>Session:</strong> {sessionId || 'Missing session id'}</p><p className="mt-2"><strong>Test card:</strong> 4242 4242 4242 4242</p><p className="mt-2"><strong>CVC:</strong> Any 3 digits · <strong>Expiry:</strong> Any future date</p></div><Button onClick={() => void complete()} disabled={loading || !sessionId} className="mt-6 w-full">{loading ? 'Processing...' : 'Complete mock payment'}</Button>{status ? <p className="mt-5 rounded-xl bg-cyan-50 p-3 text-sm text-cyan-800"><CheckCircle2 className="mr-2 inline h-4 w-4" />{status}</p> : null}<Link href="/admin/dashboard" className="mt-5 block text-center text-sm font-bold text-cyan-700">Return to workspace</Link></Card></section></MarketingShell>;
}
