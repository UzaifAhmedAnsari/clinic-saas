import { AppShell } from '@/components/layout/app-shell';
import { nav } from '@/lib/routes';
export default function Layout({ children }: { children: React.ReactNode }) { return <AppShell title="Super admin" navItems={nav.superAdmin}>{children}</AppShell>; }
