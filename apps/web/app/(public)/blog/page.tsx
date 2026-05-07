import { Card } from '@/components/ui/card';
import { MarketingShell } from '@/components/public/site-shell';

const posts = [
  ['How modern clinics reduce front-desk bottlenecks', 'Queue visibility, appointment confirmation, and role-specific workspaces prevent staff from chasing information.'],
  ['What a patient-safe AI summary should and should not do', 'AI should summarize existing administrative notes, never diagnose, prescribe, or replace professional judgment.'],
  ['From booked appointment to paid invoice', 'A connected clinic workflow turns appointments into consultations, visit records, billing events, and analytics.']
];

export default function BlogPage() {
  return <MarketingShell><section className="mx-auto max-w-7xl px-6 py-16 md:py-24"><div className="max-w-3xl"><p className="text-sm font-bold uppercase tracking-[0.25em] text-cyan-700">ClinicOps journal</p><h1 className="mt-3 text-5xl font-black tracking-tight text-ink md:text-6xl">Operational ideas for modern clinics.</h1></div><div className="mt-12 grid gap-5 md:grid-cols-3">{posts.map(([title, text]) => <Card key={title} className="bg-white/90"><p className="text-xs font-bold uppercase tracking-[0.2em] text-cyan-700">Article</p><h2 className="mt-4 text-2xl font-black tracking-tight">{title}</h2><p className="mt-3 text-sm leading-6 text-muted">{text}</p></Card>)}</div></section></MarketingShell>;
}
