'use client';

import { useState } from 'react';
import { Sparkles } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { api } from '@/lib/api-client';
import type { AiWorkflowResponse } from './types';

export function PatientSafeSummaryButton({ visitNoteId, onGenerated }: { visitNoteId: string; onGenerated?: (response: AiWorkflowResponse) => void }) {
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState('');
  const [summary, setSummary] = useState<AiWorkflowResponse | null>(null);

  async function generate() {
    setGenerating(true);
    setError('');
    try {
      const response = await api<AiWorkflowResponse>('/ai/patient-safe-summary', { method: 'POST', body: JSON.stringify({ visitNoteId }) });
      setSummary(response);
      onGenerated?.(response);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to generate patient-safe summary');
    } finally {
      setGenerating(false);
    }
  }

  return <div className="mt-3 space-y-2">
    <Button type="button" variant="secondary" disabled={generating} onClick={() => void generate()}><Sparkles className="mr-2 h-4 w-4" />{generating ? 'Generating...' : 'Generate patient-safe summary'}</Button>
    {error ? <p className="rounded-xl bg-red-50 p-2 text-xs text-red-700">{error}</p> : null}
    {summary ? <div className="whitespace-pre-wrap rounded-2xl bg-cyan-50 p-3 text-xs leading-5 text-cyan-900">{summary.display}</div> : null}
  </div>;
}
