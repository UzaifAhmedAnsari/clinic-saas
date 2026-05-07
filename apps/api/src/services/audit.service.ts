import { prisma } from '../db/prisma.js';

export async function audit(input: { clinicId?: string; userId?: string; action: string; entity: string; entityId?: string; metadata?: unknown }) {
  return prisma.auditLog.create({ data: { ...input, metadata: input.metadata as object | undefined } });
}
