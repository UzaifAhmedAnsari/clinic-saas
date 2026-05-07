import { randomUUID } from 'node:crypto';
import { checkoutCompleteSchema, checkoutSessionSchema } from '@clinicops/shared';
import { prisma } from '../db/prisma.js';
import { ApiError } from '../utils/api-error.js';

export const billingPlans = [
  { key: 'starter', name: 'Starter', monthlyPrice: 49, seats: 5, features: ['1 clinic', 'Appointment booking', 'Patient portal', 'Basic invoices'] },
  { key: 'clinic-pro', name: 'Clinic Pro', monthlyPrice: 129, seats: 25, features: ['Live queue', 'Consultation records', 'Advanced analytics', 'AI admin insights'] },
  { key: 'network', name: 'Network', monthlyPrice: 399, seats: 100, features: ['Multi-clinic controls', 'Audit logs', 'Priority rollout', 'Custom support'] }
] as const;

export function listBillingPlans() {
  return billingPlans;
}

function getPlan(planKey: string) {
  const plan = billingPlans.find((item) => item.key === planKey);
  if (!plan) throw new ApiError(400, 'Unknown billing plan', 'UNKNOWN_PLAN');
  return plan;
}

export async function createCheckoutSession(input: unknown, userId?: string) {
  const data = checkoutSessionSchema.parse(input);
  const plan = getPlan(data.planKey);
  const expiresAt = new Date(Date.now() + 1000 * 60 * 30);
  const amount = plan.monthlyPrice * data.seats;
  const checkout = await prisma.checkoutSession.create({
    data: {
      clinicId: data.clinicId,
      userId,
      planKey: data.planKey,
      amount,
      currency: 'usd',
      status: 'OPEN',
      expiresAt,
      provider: 'mock_stripe',
      providerSessionId: `cs_mock_${randomUUID().replace(/-/g, '')}`,
      checkoutUrl: data.successUrl ?? `/checkout/success?plan=${data.planKey}`
    }
  });
  return {
    id: checkout.id,
    provider: checkout.provider,
    status: checkout.status,
    plan,
    amount,
    currency: checkout.currency,
    checkoutUrl: `/checkout/mock?sessionId=${checkout.id}`,
    expiresAt
  };
}

export async function getCheckoutSession(sessionId: string) {
  const session = await prisma.checkoutSession.findUnique({ where: { id: sessionId } });
  if (!session) throw new ApiError(404, 'Checkout session not found', 'CHECKOUT_NOT_FOUND');
  return session;
}

export async function completeCheckoutSession(input: unknown) {
  const data = checkoutCompleteSchema.parse(input);
  const session = await getCheckoutSession(data.sessionId);
  if (session.status === 'COMPLETE') return session;
  if (session.expiresAt < new Date()) throw new ApiError(400, 'Checkout session expired', 'CHECKOUT_EXPIRED');
  const completed = await prisma.checkoutSession.update({ where: { id: session.id }, data: { status: 'COMPLETE', completedAt: new Date() } });
  if (completed.clinicId) {
    const plan = getPlan(completed.planKey);
    await prisma.subscription.create({
      data: {
        clinicId: completed.clinicId,
        planKey: completed.planKey,
        status: 'ACTIVE',
        seats: plan.seats,
        currentPeriodEnd: new Date(Date.now() + 1000 * 60 * 60 * 24 * 30),
        stripeCustomerId: `cus_mock_${completed.clinicId.slice(0, 8)}`,
        stripeSubscriptionId: `sub_mock_${completed.id.slice(0, 12)}`
      }
    });
  }
  return completed;
}

export async function listClinicSubscriptions(clinicId: string) {
  return prisma.subscription.findMany({ where: { clinicId }, orderBy: { createdAt: 'desc' } });
}
