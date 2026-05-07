'use client';

import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';

export function ConfirmDialog({ open, title, description, onConfirm, onCancel }: { open: boolean; title: string; description: string; onConfirm: () => void; onCancel: () => void }) {
  if (!open) return null;
  return <div className="fixed inset-0 z-50 grid place-items-center bg-slate-950/40 p-4"><Card className="max-w-md"><h2 className="text-lg font-semibold">{title}</h2><p className="mt-2 text-sm text-muted">{description}</p><div className="mt-6 flex justify-end gap-2"><Button variant="secondary" onClick={onCancel}>Cancel</Button><Button variant="danger" onClick={onConfirm}>Confirm</Button></div></Card></div>;
}
