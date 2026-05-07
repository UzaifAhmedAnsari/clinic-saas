'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useMemo, useState } from 'react';
import { Bell, LogOut, Search, Settings, Stethoscope, UserCircle2 } from 'lucide-react';
import { api } from '@/lib/api-client';
import { cn } from '@/lib/utils';
import { ChatWidget } from '@/components/public/chat-widget';

type CurrentUser = {
  id: string;
  name: string;
  email: string;
  phone?: string | null;
  role: string;
  clinicMembers?: { clinicId: string; role: string; clinic?: { name: string; slug: string } }[];
};

export function AppShell({ navItems, children, title }: { navItems: string[][]; children: React.ReactNode; title: string }) {
  const pathname = usePathname();
  const router = useRouter();
  const [user, setUser] = useState<CurrentUser | null>(null);

  useEffect(() => {
    let mounted = true;
    api<CurrentUser>('/auth/me').then((currentUser) => { if (mounted) setUser(currentUser); }).catch(() => { if (mounted) setUser(null); });
    return () => { mounted = false; };
  }, []);

  const profileHref = useMemo(() => {
    if (pathname.startsWith('/super-admin')) return '/super-admin/profile';
    if (pathname.startsWith('/reception')) return '/reception/profile';
    if (pathname.startsWith('/doctor')) return '/doctor/profile';
    if (pathname.startsWith('/patient')) return '/patient/profile';
    return '/admin/profile';
  }, [pathname]);

  async function logout() {
    try { await api('/auth/logout', { method: 'POST' }); } catch { /* local logout still succeeds */ }
    localStorage.removeItem('clinicops.accessToken');
    router.push('/login');
  }

  const initials = user?.name?.split(' ').map((part) => part[0]).join('').slice(0, 2).toUpperCase() || 'CO';

  return <div className="min-h-screen bg-surface">
    <aside className="fixed inset-y-0 left-0 hidden w-72 border-r border-slate-200 bg-white/90 p-4 backdrop-blur-xl lg:flex lg:flex-col">
      <Link href="/" className="flex items-center gap-3 rounded-2xl bg-ink p-3 text-white shadow-soft"><Stethoscope className="h-5 w-5" /><span className="font-semibold">ClinicOps</span></Link>
      <nav className="mt-6 flex-1 space-y-1">
        {navItems.map(([label, href]) => <Link key={href} href={href} className={cn('block rounded-xl px-3 py-2 text-sm font-medium transition', pathname === href ? 'bg-cyan-50 text-cyan-700' : 'text-slate-600 hover:bg-slate-100 hover:text-ink')}>{label}</Link>)}
      </nav>
      <div className="space-y-2 border-t border-slate-200 pt-4">
        <Link href={profileHref} className={cn('flex items-center gap-3 rounded-2xl p-3 transition', pathname === profileHref ? 'bg-cyan-50 text-cyan-700' : 'hover:bg-slate-100')}>
          <span className="flex h-10 w-10 items-center justify-center rounded-full bg-ink text-sm font-bold text-white">{initials}</span>
          <span className="min-w-0"><span className="block truncate text-sm font-bold">{user?.name ?? 'Workspace user'}</span><span className="block truncate text-xs text-muted">{user?.email ?? title}</span></span>
        </Link>
        <button onClick={() => void logout()} className="flex w-full items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"><LogOut className="h-4 w-4" /> Log out</button>
      </div>
    </aside>
    <div className="lg:pl-72">
      <header className="sticky top-0 z-10 border-b border-slate-200 bg-white/80 backdrop-blur-xl">
        <div className="flex h-16 items-center justify-between px-4 md:px-8">
          <div><p className="text-xs font-medium uppercase tracking-[0.2em] text-cyan-600">{title}</p><h1 className="text-lg font-semibold text-ink">Operations workspace</h1></div>
          <div className="flex items-center gap-2">
            <div className="hidden items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 md:flex"><Search className="h-4 w-4 text-muted" /><span className="text-sm text-muted">Search records</span></div>
            <button className="rounded-xl border border-slate-200 bg-white p-2"><Bell className="h-4 w-4" /></button>
            <Link href={profileHref} className="hidden items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-semibold text-slate-700 md:flex"><UserCircle2 className="h-4 w-4" /> Profile</Link>
            <button onClick={() => void logout()} className="rounded-xl border border-slate-200 bg-white p-2 text-slate-700 transition hover:bg-slate-50" title="Log out"><LogOut className="h-4 w-4" /></button>
          </div>
        </div>
      </header>
      <main className="px-4 py-6 md:px-8">{children}</main>
      <nav className="fixed inset-x-0 bottom-0 z-20 grid grid-cols-5 gap-1 border-t border-slate-200 bg-white p-2 lg:hidden">
        {navItems.slice(0, 4).map(([label, href]) => <Link key={href} href={href} className={cn('rounded-xl px-2 py-2 text-center text-xs', pathname === href ? 'bg-cyan-50 text-cyan-700' : 'text-slate-500')}>{label}</Link>)}
        <Link href={profileHref} className={cn('rounded-xl px-2 py-2 text-center text-xs', pathname === profileHref ? 'bg-cyan-50 text-cyan-700' : 'text-slate-500')}><Settings className="mx-auto h-4 w-4" /><span>Profile</span></Link>
      </nav>
    </div>
    <ChatWidget />
  </div>;
}
