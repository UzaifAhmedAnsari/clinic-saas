'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import type { Clinic } from './types';

type ClinicFormValue = Pick<Clinic, 'name' | 'slug' | 'address' | 'phone' | 'email' | 'timezone'>;

const blank: ClinicFormValue = { name: '', slug: '', address: '', phone: '', email: '', timezone: 'America/Los_Angeles' };

function normalize(value?: Partial<ClinicFormValue>): ClinicFormValue {
  return {
    ...blank,
    ...value,
    address: value?.address ?? '',
    phone: value?.phone ?? '',
    email: value?.email ?? '',
    timezone: value?.timezone ?? blank.timezone
  };
}

function compact(value: ClinicFormValue) {
  return {
    ...value,
    address: value.address || undefined,
    phone: value.phone || undefined,
    email: value.email || undefined
  };
}

export function ClinicForm({ initialValue, submitLabel, onSubmit }: { initialValue?: Partial<ClinicFormValue>; submitLabel: string; onSubmit: (value: ClinicFormValue) => Promise<void> }) {
  const [value, setValue] = useState<ClinicFormValue>(normalize(initialValue));
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setLoading(true);
    setError('');
    try {
      await onSubmit(compact(value));
      if (!initialValue) setValue(blank);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save clinic');
    } finally {
      setLoading(false);
    }
  }

  function inputClass(hasError = false) {
    return `mt-1 w-full rounded-xl border px-3 py-2 text-sm outline-none transition focus:ring-2 focus:ring-cyan-100 ${hasError ? 'border-red-300' : 'border-slate-200 focus:border-cyan-500'}`;
  }

  return <form onSubmit={submit} className="space-y-4">
    <div className="grid gap-4 md:grid-cols-2">
      <label className="block text-sm font-medium text-slate-700">Clinic name
        <input className={inputClass(value.name.length > 0 && value.name.length < 2)} value={value.name} onChange={(event) => setValue({ ...value, name: event.target.value })} required minLength={2} />
      </label>
      <label className="block text-sm font-medium text-slate-700">Slug
        <input className={inputClass(Boolean(value.slug && !/^[a-z0-9-]+$/.test(value.slug)))} value={value.slug} onChange={(event) => setValue({ ...value, slug: event.target.value.toLowerCase().replace(/\s+/g, '-') })} required pattern="^[a-z0-9-]+$" />
        <span className="mt-1 block text-xs text-muted">Lowercase letters, numbers, and dashes only.</span>
      </label>
      <label className="block text-sm font-medium text-slate-700">Email
        <input className={inputClass()} type="email" value={value.email ?? ''} onChange={(event) => setValue({ ...value, email: event.target.value })} />
      </label>
      <label className="block text-sm font-medium text-slate-700">Phone
        <input className={inputClass()} value={value.phone ?? ''} onChange={(event) => setValue({ ...value, phone: event.target.value })} />
      </label>
      <label className="block text-sm font-medium text-slate-700 md:col-span-2">Address
        <input className={inputClass()} value={value.address ?? ''} onChange={(event) => setValue({ ...value, address: event.target.value })} />
      </label>
      <label className="block text-sm font-medium text-slate-700">Timezone
        <input className={inputClass()} value={value.timezone} onChange={(event) => setValue({ ...value, timezone: event.target.value })} required />
      </label>
    </div>
    {error ? <p className="rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</p> : null}
    <Button disabled={loading}>{loading ? 'Saving...' : submitLabel}</Button>
  </form>;
}
