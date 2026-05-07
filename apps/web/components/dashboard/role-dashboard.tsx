import { CalendarCheck, ClipboardList, FileText, UserRoundCheck } from 'lucide-react';
import { StatCard } from '@/components/common/stat-card';
import { Card, CardHeader } from '@/components/ui/card';
import { Button } from '@/components/ui/button';

const content = {
  doctor: ['Today\'s appointments', 'Next patient', 'Pending notes', 'Completed consultations'],
  reception: ['Check-in queue', 'Walk-ins today', 'Pending confirmations', 'Invoice actions'],
  patient: ['Next appointment', 'Visit history', 'Pending invoices', 'Book appointment'],
  super: ['Active clinics', 'Platform users', 'Subscriptions', 'Audit events']
};

export function RoleDashboard({ role }: { role: keyof typeof content }) {
  const labels = content[role];
  return <div className="space-y-6"><div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">{labels.map((label, i) => <StatCard key={label} label={label} value={i === 0 ? 12 : i === 1 ? 4 : i === 2 ? 8 : 21} icon={[CalendarCheck, UserRoundCheck, ClipboardList, FileText][i]} />)}</div><Card><CardHeader title="Workflow snapshot" description="Connected to the same app shell and API client structure used across roles." action={<Button>Primary action</Button>} /><div className="grid gap-3 md:grid-cols-3">{['Loading states', 'Empty states', 'Error handling'].map((item) => <div key={item} className="rounded-2xl border border-slate-200 bg-white p-4"><p className="font-medium">{item}</p><p className="mt-1 text-sm text-muted">Implemented as reusable UI primitives for every feature slice.</p></div>)}</div></Card></div>;
}
