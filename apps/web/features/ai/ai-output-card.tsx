'use client';

import { Sparkles } from 'lucide-react';
import { EmptyState } from '@/components/common/empty-state';
import { Card, CardHeader } from '@/components/ui/card';
import type { AiStructuredOutput } from './types';

export function AiOutputCard({ title, description, output, provider }: { title: string; description: string; output?: AiStructuredOutput | null; provider?: string }) {
  return <Card>
    <CardHeader title={title} description={description} action={provider ? <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-600"><Sparkles className="h-3 w-3" />{provider}</span> : null} />
    {!output ? <EmptyState title="No AI output yet" description="Generate a summary from authorized clinic data." /> : <div className="space-y-4 text-sm leading-6 text-slate-700">
      <p className="rounded-2xl border border-slate-200 bg-slate-50 p-4 font-medium text-ink">{output.summary}</p>
      {output.trends?.length ? <Section title="Trends" items={output.trends} /> : null}
      {output.bottlenecks?.length ? <Section title="Bottlenecks" items={output.bottlenecks} /> : null}
      {output.adminActions?.length ? <Section title="Admin actions" items={output.adminActions} /> : null}
      {output.followUpItems?.length ? <Section title="Follow-up items" items={output.followUpItems} /> : null}
      {output.adminNotes ? <p><span className="font-semibold text-ink">Admin notes:</span> {output.adminNotes}</p> : null}
      {output.safetyDisclaimer ? <p className="rounded-2xl bg-cyan-50 p-3 text-xs font-medium text-cyan-800">{output.safetyDisclaimer}</p> : null}
    </div>}
  </Card>;
}

function Section({ title, items }: { title: string; items: string[] }) {
  return <div><p className="font-semibold text-ink">{title}</p><ul className="mt-2 list-disc space-y-1 pl-5">{items.map((item) => <li key={item}>{item}</li>)}</ul></div>;
}
