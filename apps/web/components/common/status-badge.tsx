import { cn } from '@/lib/utils';

export function StatusBadge({ status }: { status: string }) {
  const tone = status.includes('PAID') || status.includes('COMPLETED') || status.includes('CONFIRMED') ? 'bg-emerald-50 text-emerald-700 ring-emerald-200' : status.includes('CANCEL') || status.includes('NO_SHOW') ? 'bg-red-50 text-red-700 ring-red-200' : 'bg-cyan-50 text-cyan-700 ring-cyan-200';
  return <span className={cn('inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ring-1', tone)}>{status.replaceAll('_', ' ')}</span>;
}
