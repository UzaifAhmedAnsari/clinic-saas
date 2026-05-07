import { AppShell } from '@/components/layout/app-shell';
import { nav } from '@/lib/routes';

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return <AppShell title="Clinic admin" navItems={nav.admin}>{children}</AppShell>;
}
