import type { ButtonHTMLAttributes, PropsWithChildren } from 'react';
import { cn } from '@/lib/utils';

type Props = ButtonHTMLAttributes<HTMLButtonElement> & { variant?: 'primary' | 'secondary' | 'ghost' | 'danger' };

export function Button({ className, variant = 'primary', children, ...props }: PropsWithChildren<Props>) {
  const variants = {
    primary: 'bg-ink text-white hover:bg-slate-800 disabled:bg-slate-300',
    secondary: 'bg-white text-ink border border-slate-200 hover:bg-slate-50',
    ghost: 'bg-transparent text-slate-600 hover:bg-slate-100',
    danger: 'bg-red-600 text-white hover:bg-red-700'
  };
  return <button className={cn('inline-flex h-10 items-center justify-center rounded-xl px-4 text-sm font-semibold transition disabled:cursor-not-allowed', variants[variant], className)} {...props}>{children}</button>;
}
