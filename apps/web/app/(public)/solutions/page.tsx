import { Building2, HeartPulse, Network, UsersRound } from 'lucide-react';
import { Card } from '@/components/ui/card';
import { MarketingShell } from '@/components/public/site-shell';

const solutions = [
  { icon: Building2, title: 'Single-location clinics', text: 'Launch booking, reception queue, doctor workspace, patient portal, billing, and analytics without stitching tools together.' },
  { icon: Network, title: 'Multi-clinic groups', text: 'Separate clinic data, manage teams by location, and monitor operational performance across every clinic workspace.' },
  { icon: UsersRound, title: 'Front desk teams', text: 'Confirm visits, check in patients, create walk-ins, call tokens, and keep doctors aware of who is next.' },
  { icon: HeartPulse, title: 'Care delivery teams', text: 'Give doctors a clean schedule, consultation workspace, patient timeline, and safe administrative summaries.' }
];

export default function SolutionsPage() {
  return <MarketingShell><section className="mx-auto max-w-7xl px-6 py-16 md:py-24"><div className="max-w-3xl"><p className="text-sm font-bold uppercase tracking-[0.25em] text-cyan-700">Solutions</p><h1 className="mt-3 text-5xl font-black tracking-tight text-ink md:text-6xl">One platform, tailored to every clinic team.</h1><p className="mt-5 text-lg leading-8 text-muted">ClinicOps gives each role the right tools without exposing the wrong data.</p></div><div className="mt-12 grid gap-5 md:grid-cols-2">{solutions.map((item) => <Card key={item.title} className="bg-white/90"><item.icon className="h-8 w-8 text-cyan-600" /><h2 className="mt-5 text-2xl font-black">{item.title}</h2><p className="mt-3 text-sm leading-6 text-muted">{item.text}</p></Card>)}</div></section></MarketingShell>;
}
