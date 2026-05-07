import Link from 'next/link';
import { Activity, ArrowRight, BarChart3, Bot, CalendarCheck2, CheckCircle2, Clock3, CreditCard, FileText, HeartPulse, ShieldCheck, Sparkles, Star, UsersRound, Zap } from 'lucide-react';
import { Card } from '@/components/ui/card';
import { MarketingShell, TrustBar } from '@/components/public/site-shell';

const metrics = [
  ['2.4x', 'faster front desk flow'],
  ['18 min', 'wait time visibility'],
  ['99.9%', 'workspace uptime target'],
  ['5 roles', 'secured portals']
];

const modules = [
  { icon: CalendarCheck2, title: 'Smart booking engine', text: 'Public and patient booking with service duration, doctor availability, collision prevention, and clinic confirmation.' },
  { icon: Clock3, title: 'Live queue command center', text: 'Walk-ins, checked-in appointments, token calling, room flow, and real-time waiting-room visibility.' },
  { icon: HeartPulse, title: 'Doctor consultation workspace', text: 'Assigned schedules, consultation notes, patient history, files, follow-ups, and visit completion.' },
  { icon: CreditCard, title: 'Billing and subscriptions', text: 'Invoices, payments, PDF receipts, plan checkout foundations, and clinic subscription status.' },
  { icon: BarChart3, title: 'Analytics studio', text: 'Appointment trends, cancellation rate, revenue, doctor volume, patient mix, and wait-time analytics.' },
  { icon: Bot, title: 'AI operations copilot', text: 'Administrative visit summaries, patient-safe summaries, operations insights, and product support chat.' }
];

const logos = ['Northside Health', 'Riverbend Clinic', 'MetroCare Group', 'BrightPath Medical', 'PulsePoint'];

export default function HomePage() {
  return <MarketingShell>
    <section className="relative mx-auto grid max-w-7xl items-center gap-12 px-6 pb-16 pt-14 lg:grid-cols-[0.98fr_1.02fr] lg:pb-24 lg:pt-20">
      <div>
        <div className="inline-flex rounded-full border border-cyan-200 bg-white/80 px-4 py-2 text-sm font-semibold text-cyan-700 shadow-sm"><Sparkles className="mr-2 h-4 w-4" />The clinic operating system built for the full patient journey</div>
        <h1 className="mt-7 max-w-5xl text-5xl font-black tracking-[-0.05em] text-ink md:text-7xl">A beautiful, real-time command center for modern clinic teams.</h1>
        <p className="mt-6 max-w-2xl text-lg leading-8 text-slate-600">ClinicOps connects public booking, reception queues, doctor consultations, patient history, billing, analytics, and AI-assisted admin workflows in one polished SaaS workspace.</p>
        <div className="mt-8 flex flex-wrap gap-3">
          <Link href="/book/northside-family" className="inline-flex h-12 items-center justify-center rounded-2xl bg-ink px-5 text-sm font-bold text-white shadow-soft transition hover:-translate-y-0.5 hover:bg-slate-800">Book an appointment <ArrowRight className="ml-2 h-4 w-4" /></Link>
          <Link href="/contact" className="inline-flex h-12 items-center rounded-2xl border border-slate-200 bg-white px-5 text-sm font-bold text-ink shadow-sm transition hover:-translate-y-0.5 hover:bg-slate-50">Request walkthrough</Link>
        </div>
        <div className="mt-8 grid max-w-2xl grid-cols-2 gap-3 sm:grid-cols-4">
          {metrics.map(([value, label]) => <div key={label} className="rounded-2xl border border-white bg-white/70 p-4 shadow-sm"><p className="text-2xl font-black text-ink">{value}</p><p className="mt-1 text-xs font-medium leading-5 text-muted">{label}</p></div>)}
        </div>
      </div>
      <HeroDashboard />
    </section>

    <div className="mx-auto max-w-7xl px-6 pb-4">
      <p className="text-center text-xs font-bold uppercase tracking-[0.25em] text-muted">Trusted workflow patterns for growing clinic teams</p>
      <div className="mt-5 grid gap-3 text-center text-sm font-bold text-slate-500 sm:grid-cols-5">{logos.map((logo) => <div key={logo} className="rounded-2xl border border-slate-200 bg-white/70 px-4 py-3 shadow-sm">{logo}</div>)}</div>
    </div>

    <TrustBar />

    <section className="mx-auto max-w-7xl px-6 py-16">
      <div className="max-w-3xl"><p className="text-sm font-bold uppercase tracking-[0.25em] text-cyan-700">Complete clinic workflow</p><h2 className="mt-3 text-4xl font-black tracking-tight text-ink md:text-5xl">Everything your clinic team touches, connected.</h2><p className="mt-4 text-lg leading-8 text-muted">Modern SaaS is not a pile of screens. ClinicOps is organized around operational journeys: book, confirm, check in, consult, bill, report, and improve.</p></div>
      <div className="mt-10 grid gap-5 md:grid-cols-2 lg:grid-cols-3">{modules.map((item) => <Card key={item.title} className="transition hover:-translate-y-1 hover:shadow-xl"><item.icon className="h-8 w-8 text-cyan-600" /><h3 className="mt-5 text-xl font-bold tracking-tight">{item.title}</h3><p className="mt-3 text-sm leading-6 text-muted">{item.text}</p></Card>)}</div>
    </section>

    <section className="mx-auto max-w-7xl px-6 py-16">
      <div className="overflow-hidden rounded-[2rem] bg-ink shadow-soft">
        <div className="grid gap-8 p-8 text-white lg:grid-cols-[0.9fr_1.1fr] lg:p-12">
          <div><p className="text-sm font-bold uppercase tracking-[0.25em] text-cyan-200">SaaS-grade experience</p><h2 className="mt-3 text-4xl font-black tracking-tight">Public site, portals, billing, support, and secure workspaces.</h2><p className="mt-4 text-slate-300">Phase 12 adds the missing product-grade layer: richer marketing pages, social-auth readiness, forgot/reset password flows, email templates, mock Stripe checkout, and an assistant chat.</p><Link href="/features" className="mt-7 inline-flex h-11 items-center rounded-2xl bg-white px-5 text-sm font-bold text-ink">Explore features <ArrowRight className="ml-2 h-4 w-4" /></Link></div>
          <div className="grid gap-3 sm:grid-cols-2">{['Public marketing site', 'Forgot/reset password', 'Social-login readiness', 'Mock Stripe checkout', 'Email template previews', 'Support chatbot', 'Subscription records', 'Resource center'].map((item) => <div key={item} className="rounded-2xl border border-white/10 bg-white/10 p-4 text-sm font-semibold text-cyan-50"><CheckCircle2 className="mb-3 h-5 w-5 text-cyan-200" />{item}</div>)}</div>
        </div>
      </div>
    </section>

    <section className="mx-auto max-w-7xl px-6 py-16">
      <div className="grid gap-5 lg:grid-cols-3">
        {['Patients book online. Reception sees the queue. Doctors complete visits. Billing gets paid.', 'Admin analytics reveal bottlenecks, revenue gaps, cancellations, and team workload.', 'AI assists with administrative summaries only, with patient-safe disclaimers where needed.'].map((quote, index) => <Card key={quote} className="bg-white/90"><div className="flex gap-1 text-amber-500">{Array.from({ length: 5 }).map((_, i) => <Star key={i} className="h-4 w-4 fill-current" />)}</div><p className="mt-4 text-lg font-semibold leading-7 text-ink">“{quote}”</p><p className="mt-5 text-sm text-muted">ClinicOps customer story #{index + 1}</p></Card>)}
      </div>
    </section>
  </MarketingShell>;
}

function HeroDashboard() {
  return <div className="relative">
    <div className="absolute -inset-8 rounded-[3rem] bg-cyan-200/30 blur-3xl" />
    <Card className="relative overflow-hidden border-white/80 bg-white/90 p-0 shadow-2xl">
      <div className="border-b border-slate-200 bg-slate-950 p-5 text-white">
        <div className="flex items-center justify-between"><div><p className="text-xs uppercase tracking-[0.25em] text-cyan-200">Live operations</p><h2 className="mt-2 text-2xl font-bold">Northside Family Clinic</h2></div><Activity className="h-8 w-8 text-cyan-300" /></div>
      </div>
      <div className="grid gap-4 p-5">
        <div className="grid gap-3 sm:grid-cols-3">{[['Today', '28'], ['Waiting', '7'], ['Collected', '$2,840']].map(([label, value]) => <div key={label} className="rounded-2xl bg-slate-50 p-4"><p className="text-xs font-semibold uppercase tracking-[0.18em] text-muted">{label}</p><p className="mt-2 text-3xl font-black text-ink">{value}</p></div>)}</div>
        <div className="rounded-2xl border border-slate-200 p-4"><div className="flex items-center justify-between"><p className="font-bold">Live queue</p><span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-700">Updating live</span></div><div className="mt-4 space-y-3">{['A-014 · called', 'A-015 · waiting', 'W-008 · walk-in'].map((row, index) => <div key={row} className="flex items-center justify-between rounded-xl bg-slate-50 p-3 text-sm"><span>{row}</span><span className="font-semibold text-cyan-700">Room {index + 1}</span></div>)}</div></div>
        <div className="grid gap-3 sm:grid-cols-2"><div className="rounded-2xl bg-cyan-50 p-4 text-sm text-cyan-900"><Zap className="mb-2 h-5 w-5" />Peak reception load predicted between 10:00 and 12:00.</div><div className="rounded-2xl bg-indigo-50 p-4 text-sm text-indigo-900"><FileText className="mb-2 h-5 w-5" />12 invoices ready for payment follow-up.</div></div>
      </div>
    </Card>
  </div>;
}
