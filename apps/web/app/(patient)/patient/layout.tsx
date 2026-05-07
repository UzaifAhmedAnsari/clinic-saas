import { AppShell } from '@/components/layout/app-shell';
import { nav } from '@/lib/routes';
export default function Layout({ children }: { children: React.ReactNode }) { return <AppShell title="Patient" navItems={nav.patient}>{children}</AppShell>; }
