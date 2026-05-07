import { AI_PATIENT_SAFE_DISCLAIMER, type AiStructuredOutput } from '@clinicops/shared';
import type { AiFeature } from './ai.provider.js';

export const consultationSummaryPrompt = (notes: string) => `You are an administrative medical note summarizer.
Summarize the provided doctor's notes into a clear, concise administrative summary.
Do not add diagnosis, treatment, medication, or advice not present in the original note.
Return compact JSON with: summary, followUpItems, adminNotes, safetyDisclaimer.
The safetyDisclaimer value must be exactly: ${AI_PATIENT_SAFE_DISCLAIMER}

Doctor notes:
${notes}`;

export const patientSafeSummaryPrompt = (notes: string) => `You are creating a patient-safe administrative visit summary.
Use only the provided clinical/admin notes. Do not diagnose, prescribe, or add medical guidance.
Use plain, neutral language and avoid anything not explicitly present in the note.
Return compact JSON with: summary, followUpItems, adminNotes, safetyDisclaimer.
The safetyDisclaimer value must be exactly: ${AI_PATIENT_SAFE_DISCLAIMER}

Source notes:
${notes}`;

export const adminInsightsPrompt = (metrics: Record<string, unknown>) => `You are a clinic operations analyst.
Based only on the provided appointment, queue, and billing metrics, summarize operational insights.
Mention trends, bottlenecks, and admin actions. Do not provide medical advice.
Return compact JSON with: summary, trends, bottlenecks, adminActions.

Metrics:
${JSON.stringify(metrics, null, 2)}`;

export function safeJsonParse(output: string): AiStructuredOutput {
  try {
    const parsed = JSON.parse(output) as AiStructuredOutput;
    if (typeof parsed.summary === 'string' && parsed.summary.trim()) return parsed;
  } catch {
    // Some providers may return prose; normalize it below.
  }
  return { summary: output.trim() || 'No summary was generated.' };
}

export function ensureSafetyDisclaimer(output: AiStructuredOutput): AiStructuredOutput {
  return { ...output, safetyDisclaimer: AI_PATIENT_SAFE_DISCLAIMER };
}

export function serializeAiOutput(feature: AiFeature, output: AiStructuredOutput) {
  const safe = feature === 'consultation-summary' || feature === 'patient-safe-summary' ? ensureSafetyDisclaimer(output) : output;
  return JSON.stringify(safe);
}

export function displaySummary(output: AiStructuredOutput) {
  const lines = [output.summary];
  if (output.followUpItems?.length) lines.push(`Follow-up items: ${output.followUpItems.join('; ')}`);
  if (output.adminNotes) lines.push(`Admin notes: ${output.adminNotes}`);
  if (output.trends?.length) lines.push(`Trends: ${output.trends.join('; ')}`);
  if (output.bottlenecks?.length) lines.push(`Bottlenecks: ${output.bottlenecks.join('; ')}`);
  if (output.adminActions?.length) lines.push(`Admin actions: ${output.adminActions.join('; ')}`);
  if (output.safetyDisclaimer) lines.push(output.safetyDisclaimer);
  return lines.filter(Boolean).join('\n\n');
}
