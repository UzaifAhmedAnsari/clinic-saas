import Link from 'next/link';
import { ArrowRight, CheckCircle2, Github, HeartPulse, Linkedin, ShieldCheck, Twitter } from 'lucide-react';
import { ChatWidget } from './chat-widget';

const navItems = [
  ['Product', '/features'],
  ['Solutions', '/solutions'],
  ['Integrations', '/integrations'],
  ['Customers', '/customers'],
  ['Pricing', '/pricing'],
  ['Resources', '/resources']
];

export function SiteHeader() {
  return <header className="sticky top-0 z-40 border-b border-white/70 bg-white/80 backdrop-blur-xl">
    <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-6">
      <Link href="/" className="flex items-center gap-3 font-semibold tracking-tight text-ink">
        <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-ink text-white shadow-soft"><HeartPulse className="h-5 w-5" /></span>
        <span>ClinicOps</span>
      </Link>
      <nav className="hidden items-center gap-6 text-sm font-medium text-slate-600 lg:flex">
        {navItems.map(([label, href]) => <Link key={href} href={href} className="transition hover:text-ink">{label}</Link>)}
      </nav>
      <div className="flex items-center gap-2">
        <Link href="/login" className="hidden rounded-xl px-4 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-100 sm:inline-flex">Sign in</Link>
        <Link href="/contact" className="hidden h-10 items-center rounded-xl border border-slate-200 bg-white px-4 text-sm font-semibold text-ink shadow-sm transition hover:bg-slate-50 md:inline-flex">Talk to sales</Link>
        <Link href="/book/northside-family" className="inline-flex h-10 items-center rounded-xl bg-ink px-4 text-sm font-semibold text-white shadow-soft transition hover:bg-slate-800">Book appointment <ArrowRight className="ml-2 h-4 w-4" /></Link>
      </div>
    </div>
  </header>;
}

export function SiteFooter() {
  return <footer className="border-t border-slate-200 bg-white">
    <div className="mx-auto grid max-w-7xl gap-10 px-6 py-12 md:grid-cols-[1.4fr_1fr_1fr_1fr_1fr]">
      <div>
        <div className="flex items-center gap-3 font-semibold text-ink"><span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-ink text-white"><HeartPulse className="h-5 w-5" /></span>ClinicOps</div>
        <p className="mt-4 max-w-sm text-sm leading-6 text-muted">ClinicOps is a modern clinic operating system for appointments, queues, consultation records, billing, reporting, and administrative AI workflows.</p>
        <div className="mt-5 inline-flex items-center gap-2 rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700"><ShieldCheck className="h-4 w-4" /> Administrative workflow platform, not diagnosis software</div>
        <div className="mt-5 flex gap-2 text-slate-500">
          <Link href="/resources" className="rounded-xl border border-slate-200 p-2 hover:text-ink"><Twitter className="h-4 w-4" /></Link>
          <Link href="/customers" className="rounded-xl border border-slate-200 p-2 hover:text-ink"><Linkedin className="h-4 w-4" /></Link>
          <Link href="/security" className="rounded-xl border border-slate-200 p-2 hover:text-ink"><Github className="h-4 w-4" /></Link>
        </div>
      </div>
      <FooterColumn title="Product" links={[["Features", "/features"], ["Solutions", "/solutions"], ["Integrations", "/integrations"], ["Pricing", "/pricing"]]} />
      <FooterColumn title="Company" links={[["About", "/about"], ["Customers", "/customers"], ["Security", "/security"], ["Contact", "/contact"]]} />
      <FooterColumn title="Resources" links={[["Help center", "/help"], ["Implementation", "/resources"], ["Blog", "/blog"], ["Email templates", "/resources/email-templates"]]} />
      <FooterColumn title="Workspaces" links={[["Clinic admin", "/login"], ["Reception", "/login"], ["Doctor", "/login"], ["Patient portal", "/login"]]} />
    </div>
    <div className="border-t border-slate-200 px-6 py-5 text-center text-xs text-muted">© 2026 ClinicOps. Built for modern clinic operations.</div>
  </footer>;
}

function FooterColumn({ title, links }: { title: string; links: string[][] }) {
  return <div><p className="font-semibold text-ink">{title}</p><div className="mt-4 grid gap-3 text-sm text-muted">{links.map(([label, href]) => <Link key={href} href={href} className="transition hover:text-ink">{label}</Link>)}</div></div>;
}

export function MarketingShell({ children }: { children: React.ReactNode }) {
  return <main className="min-h-screen overflow-hidden bg-[radial-gradient(circle_at_10%_0%,rgba(34,211,238,0.30),transparent_28%),radial-gradient(circle_at_85%_5%,rgba(99,102,241,0.16),transparent_25%),radial-gradient(circle_at_50%_100%,rgba(14,165,233,0.12),transparent_28%),#f8fafc] text-ink"><SiteHeader />{children}<SiteFooter /><ChatWidget /></main>;
}

export function TrustBar() {
  const items = ['SOC-ready audit trails', 'Multi-clinic roles', 'Real-time reception queues', 'Admin-safe AI summaries'];
  return <div className="mx-auto grid max-w-7xl gap-3 px-6 py-8 sm:grid-cols-2 lg:grid-cols-4">{items.map((item) => <div key={item} className="flex items-center gap-2 rounded-2xl border border-slate-200 bg-white/80 p-4 text-sm font-semibold shadow-sm"><CheckCircle2 className="h-5 w-5 text-cyan-600" />{item}</div>)}</div>;
}
