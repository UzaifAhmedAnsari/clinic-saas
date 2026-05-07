import { supportChatSchema, contactSalesSchema } from '@clinicops/shared';
import { prisma } from '../db/prisma.js';

const suggestions = [
  'Book appointments from the public booking page or patient portal.',
  'Reception can confirm appointments, check patients in, and manage the live queue.',
  'Doctors can open consultations, save notes, and generate administrative summaries.',
  'Clinic admins can review billing, revenue, cancellation rate, queue wait time, and doctor volume.',
  'Use the Security page to understand role-based access and clinic isolation.'
];

function createResponse(message: string) {
  const lower = message.toLowerCase();
  if (lower.includes('price') || lower.includes('billing') || lower.includes('stripe') || lower.includes('payment')) {
    return 'ClinicOps supports plan checkout in sandbox mode, invoice creation, payment recording, and subscription workspace foundations. Use Pricing or Billing to start a mock Stripe-style checkout.';
  }
  if (lower.includes('password') || lower.includes('login') || lower.includes('auth')) {
    return 'You can sign in with email and password, start a social-login provider handoff, or use Forgot password to generate a secure reset token in local development.';
  }
  if (lower.includes('queue') || lower.includes('walk')) {
    return 'The reception queue supports appointment check-in, walk-ins, token calling, consultation start, completion, and live Socket.io updates.';
  }
  if (lower.includes('ai') || lower.includes('summary')) {
    return 'AI features are administrative-only: visit summaries, patient-safe summaries with disclaimer, and operations insights. The app falls back to mock AI without a real provider key.';
  }
  return `ClinicOps helps clinics run appointments, reception, consultations, billing, analytics, and safe AI workflows in one workspace. Suggested next step: ${suggestions[Math.floor(Math.random() * suggestions.length)]}`;
}

export async function answerSupportChat(input: unknown, userId?: string) {
  const data = supportChatSchema.parse(input);
  const response = createResponse(data.message);
  const saved = await prisma.supportMessage.create({
    data: {
      clinicId: data.clinicId,
      userId,
      visitorName: data.visitorName,
      visitorEmail: data.visitorEmail,
      subject: data.subject,
      message: data.message,
      response,
      channel: 'chat'
    }
  });
  return { id: saved.id, response, suggestions };
}

export async function createSalesLead(input: unknown) {
  const data = contactSalesSchema.parse(input);
  const response = 'Thanks — your request was captured. A ClinicOps product specialist can follow up with rollout, security, migration, and plan details.';
  const saved = await prisma.supportMessage.create({
    data: {
      visitorName: data.name,
      visitorEmail: data.email,
      subject: `Sales inquiry${data.clinicName ? ` · ${data.clinicName}` : ''}`,
      message: data.message,
      response,
      channel: 'sales',
      status: 'OPEN'
    }
  });
  return { id: saved.id, response };
}
