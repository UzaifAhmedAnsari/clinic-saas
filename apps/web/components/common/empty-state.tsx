import { ClipboardList } from 'lucide-react';
import { Card } from '@/components/ui/card';

export function EmptyState({ title = 'Nothing here yet', description = 'Create a record to get started.' }: { title?: string; description?: string }) {
  return <Card className="flex flex-col items-center justify-center py-12 text-center"><ClipboardList className="h-10 w-10 text-cyan-500" /><h3 className="mt-4 text-base font-semibold">{title}</h3><p className="mt-1 max-w-sm text-sm text-muted">{description}</p></Card>;
}
