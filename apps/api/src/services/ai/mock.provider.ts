import { AI_PATIENT_SAFE_DISCLAIMER } from '@clinicops/shared';
import type { AiProvider, AiRequest } from './ai.provider.js';

function compact(input: string) {
  return input.replace(/\s+/g, ' ').trim().slice(0, 480);
}

export class MockAiProvider implements AiProvider {
  name = 'mock';

  async generate(request: AiRequest) {
    const source = compact(request.input);
    if (request.feature === 'admin-insights') {
      return {
        provider: this.name,
        metadata: { mocked: true },
        output: JSON.stringify({
          summary: 'Clinic operations look stable in the selected period. Watch queue pressure, pending appointments, and unpaid invoices before the end of the day.',
          trends: ['Appointment volume is steady', 'Queue activity is concentrated around peak front-desk hours', 'Revenue follow-up depends on collecting partial payments'],
          bottlenecks: ['Pending appointment confirmations', 'Waiting tokens that have not been called', 'Partially paid or issued invoices'],
          adminActions: ['Confirm pending appointments', 'Call or complete stale queue tokens', 'Review open invoices with the billing desk']
        })
      };
    }

    if (request.feature === 'patient-safe-summary') {
      return {
        provider: this.name,
        metadata: { mocked: true },
        output: JSON.stringify({
          summary: source || 'No source notes were provided for this administrative summary.',
          followUpItems: ['Review any follow-up date or admin instruction documented by the clinic'],
          adminNotes: 'Generated from existing clinic notes only. No new medical guidance was added.',
          safetyDisclaimer: AI_PATIENT_SAFE_DISCLAIMER
        })
      };
    }

    return {
      provider: this.name,
      metadata: { mocked: true },
      output: JSON.stringify({
        summary: source || 'No notes were provided.',
        followUpItems: ['Review documented follow-up date if present'],
        adminNotes: 'Administrative summary generated from existing notes only.',
        safetyDisclaimer: AI_PATIENT_SAFE_DISCLAIMER
      })
    };
  }
}
