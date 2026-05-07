'use client';

import { useState } from 'react';
import { CreditCard } from 'lucide-react';
import { api } from '@/lib/api-client';
import { Button } from '@/components/ui/button';

type CheckoutResponse = { checkoutUrl: string; id: string; plan: { name: string }; amount: number; currency: string };

export function SubscriptionCheckoutButton({ planKey, label }: { planKey: string; label?: string }) {
  const [status, setStatus] = useState('');
  const [loading, setLoading] = useState(false);
  async function start() {
    setLoading(true); setStatus('');
    try {
      const data = await api<CheckoutResponse>('/billing/checkout-sessions', { method: 'POST', body: JSON.stringify({ planKey, seats: 1 }) });
      window.location.href = data.checkoutUrl;
    } catch (error) {
      setStatus(error instanceof Error ? error.message : 'Unable to start checkout.');
    } finally {
      setLoading(false);
    }
  }
  return <div><Button onClick={() => void start()} disabled={loading} className="mt-5 w-full"><CreditCard className="mr-2 h-4 w-4" />{loading ? 'Starting checkout...' : (label ?? 'Start checkout')}</Button>{status ? <p className="mt-3 rounded-xl bg-amber-50 p-3 text-xs text-amber-800">{status}</p> : null}</div>;
}
