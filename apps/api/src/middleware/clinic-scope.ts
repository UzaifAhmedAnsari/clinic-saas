import type { NextFunction, Request, Response } from 'express';
import { Role } from '@prisma/client';
import { prisma } from '../db/prisma.js';
import { ApiError } from '../utils/api-error.js';

function getClinicId(req: Request) {
  const value = req.params.clinicId ?? req.body.clinicId ?? req.query.clinicId;
  return typeof value === 'string' ? value : undefined;
}

export async function loadClinicMember(req: Request) {
  const clinicId = getClinicId(req);
  if (!req.user) throw new ApiError(401, 'Authentication required', 'AUTH_REQUIRED');
  if (!clinicId) throw new ApiError(400, 'clinicId is required', 'CLINIC_ID_REQUIRED');

  const clinic = await prisma.clinic.findUnique({ where: { id: clinicId }, select: { id: true, isActive: true } });
  if (!clinic || !clinic.isActive) throw new ApiError(404, 'Clinic not found', 'CLINIC_NOT_FOUND');

  if (req.user.role === Role.SUPER_ADMIN) {
    req.clinicContext = { clinicId, role: Role.SUPER_ADMIN };
    return { clinicId, role: Role.SUPER_ADMIN };
  }

  const member = await prisma.clinicMember.findUnique({
    where: { clinicId_userId: { clinicId, userId: req.user.id } },
    select: { id: true, role: true }
  });

  if (!member) throw new ApiError(403, 'Clinic access denied', 'CLINIC_ACCESS_DENIED');
  if (!req.user.clinicIds.includes(clinicId)) req.user.clinicIds.push(clinicId);
  req.clinicContext = { clinicId, memberId: member.id, role: member.role };
  return req.clinicContext;
}

export function requireClinicAccess(req: Request, _res: Response, next: NextFunction) {
  void loadClinicMember(req).then(() => next()).catch(next);
}

export function requireClinicRole(...roles: Role[]) {
  return (req: Request, _res: Response, next: NextFunction) => {
    void (async () => {
      const context = req.clinicContext ?? await loadClinicMember(req);
      if (req.user?.role === Role.SUPER_ADMIN) return next();
      if (!roles.includes(context.role)) {
        throw new ApiError(403, 'You do not have permission for this clinic action', 'CLINIC_ROLE_FORBIDDEN');
      }
      return next();
    })().catch(next);
  };
}
