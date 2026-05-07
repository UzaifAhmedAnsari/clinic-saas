import { Bar, BarChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Card, CardHeader } from '@/components/ui/card';

export function ChartCard({ title, description, data }: { title: string; description?: string; data: { name: string; value: number }[] }) {
  return <Card><CardHeader title={title} description={description} /><div className="h-64"><ResponsiveContainer width="100%" height="100%"><BarChart data={data}><XAxis dataKey="name" /><YAxis /><Tooltip /><Bar dataKey="value" radius={[8, 8, 0, 0]} /></BarChart></ResponsiveContainer></div></Card>;
}
