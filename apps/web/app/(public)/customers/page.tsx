import { Quote, Star } from 'lucide-react';
import { Card } from '@/components/ui/card';
import { MarketingShell } from '@/components/public/site-shell';

const stories = [
  { name: 'Northside Family Clinic', role: 'Primary care team', quote: 'Our reception desk can see bookings, walk-ins, waiting patients, and billing without jumping between tools.' },
  { name: 'CityCare Medical Group', role: 'Multi-doctor clinic', quote: 'Doctors get a clean schedule and consultation workspace while admins track performance and revenue.' },
  { name: 'Harbor Wellness Center', role: 'Specialty clinic', quote: 'The patient portal and invoice flow make the experience feel organized from booking to payment.' }
];

export default function CustomersPage() {
  return <MarketingShell>
    <section className="mx-auto max-w-7xl px-6 py-16 md:py-24">
      <div className="max-w-3xl"><p className="text-sm font-bold uppercase tracking-[0.25em] text-cyan-700">Customers</p><h1 className="mt-3 text-5xl font-black tracking-tight md:text-6xl">Designed for real clinic teams, not isolated admin screens.</h1><p className="mt-5 text-lg leading-8 text-muted">ClinicOps supports the full patient journey across front desk, doctor, patient, and clinic-owner workflows.</p></div>
      <div className="mt-12 grid gap-5 md:grid-cols-3">{stories.map((story) => <Card key={story.name} className="relative"><Quote className="h-8 w-8 text-cyan-600" /><p className="mt-5 text-lg font-semibold leading-8 text-ink">“{story.quote}”</p><div className="mt-6 flex gap-1">{Array.from({ length: 5 }).map((_, i) => <Star key={i} className="h-4 w-4 fill-cyan-500 text-cyan-500" />)}</div><p className="mt-5 font-bold">{story.name}</p><p className="text-sm text-muted">{story.role}</p></Card>)}</div>
    </section>
  </MarketingShell>;
}
