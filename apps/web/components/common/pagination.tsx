'use client';

import { Button } from '@/components/ui/button';

export function Pagination({ page, totalPages, onPageChange }: { page: number; totalPages: number; onPageChange?: (page: number) => void }) {
  return <div className="flex items-center justify-between rounded-2xl border border-slate-200 bg-white p-3 text-sm"><span className="text-muted">Page {page} of {totalPages}</span><div className="flex gap-2"><Button variant="secondary" disabled={page <= 1} onClick={() => onPageChange?.(page - 1)}>Previous</Button><Button variant="secondary" disabled={page >= totalPages} onClick={() => onPageChange?.(page + 1)}>Next</Button></div></div>;
}
