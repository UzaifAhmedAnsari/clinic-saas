import type { LucideIcon } from 'lucide-react';
import { Card } from '@/components/ui/card';

export function StatCard({ label, value, helper, icon: Icon }: { label: string; value: string | number; helper?: string; icon?: LucideIcon }) {
  return <Card className="p-5"><div className="flex items-center justify-between"><p className="text-sm text-muted">{label}</p>{Icon ? <Icon className="h-5 w-5 text-cyan-600" /> : null}</div><p className="mt-3 text-3xl font-semibold tracking-tight">{value}</p>{helper ? <p className="mt-1 text-xs text-muted">{helper}</p> : null}</Card>;
}
