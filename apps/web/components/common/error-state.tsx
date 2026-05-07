import { Card } from '@/components/ui/card';

export function ErrorState({ message = 'Something went wrong.' }: { message?: string }) {
  return <Card className="border-red-100 bg-red-50/70 text-red-700">{message}</Card>;
}
