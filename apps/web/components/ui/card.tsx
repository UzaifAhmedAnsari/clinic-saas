import type { PropsWithChildren } from 'react';
import { cn } from '@/lib/utils';

export function Card({ children, className }: PropsWithChildren<{ className?: string }>) {
  return <section className={cn('glass-card rounded-2xl p-6 shadow-soft', className)}>{children}</section>;
}

export function CardHeader({ title, description, action }: { title: string; description?: string; action?: React.ReactNode }) {
  return <div className="mb-5 flex items-start justify-between gap-4"><div><h2 className="text-lg font-semibold tracking-tight text-ink">{title}</h2>{description ? <p className="mt-1 text-sm text-muted">{description}</p> : null}</div>{action}</div>;
}
