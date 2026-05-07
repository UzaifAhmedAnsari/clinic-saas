import Link from 'next/link';
import { ArrowRight, BookOpen, Mail, Rocket } from 'lucide-react';
import { Card } from '@/components/ui/card';
import { MarketingShell } from '@/components/public/site-shell';

const resources = [
  { icon: Rocket, title: 'Implementation checklist', href: '/resources', text: 'Run database, seed operational data, verify role flows, and deploy with Docker/Vercel-style notes.' },
  { icon: Mail, title: 'Email templates', href: '/resources/email-templates', text: 'Preview password reset, welcome, appointment, invoice, and sales email templates.' },
  { icon: BookOpen, title: 'Product blog', href: '/blog', text: 'Read operational articles about booking, queue management, clinic billing, and analytics.' }
];

export default function ResourcesPage() {
  return <MarketingShell><section className="mx-auto max-w-7xl px-6 py-16 md:py-24"><div className="max-w-3xl"><p className="text-sm font-bold uppercase tracking-[0.25em] text-cyan-700">Resources</p><h1 className="mt-3 text-5xl font-black tracking-tight text-ink md:text-6xl">Guides, templates, and rollout assets.</h1><p className="mt-5 text-lg leading-8 text-muted">A real SaaS needs education, not just dashboards. Start here for setup and product materials.</p></div><div className="mt-12 grid gap-5 md:grid-cols-3">{resources.map((item) => <Card key={item.title} className="bg-white/90"><item.icon className="h-8 w-8 text-cyan-600" /><h2 className="mt-5 text-xl font-bold">{item.title}</h2><p className="mt-3 text-sm leading-6 text-muted">{item.text}</p><Link href={item.href} className="mt-5 inline-flex items-center text-sm font-bold text-cyan-700">Open resource <ArrowRight className="ml-2 h-4 w-4" /></Link></Card>)}</div></section></MarketingShell>;
}
