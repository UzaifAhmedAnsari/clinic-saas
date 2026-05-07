import type { NextFunction, Request, Response } from 'express';
import type { Role } from '@prisma/client';
import { ApiError } from '../utils/api-error.js';

export function requireRole(...roles: Role[]) {
  return (req: Request, _res: Response, next: NextFunction) => {
    if (!req.user) throw new ApiError(401, 'Authentication required', 'AUTH_REQUIRED');
    if (!roles.includes(req.user.role)) throw new ApiError(403, 'You do not have permission for this action', 'FORBIDDEN');
    next();
  };
}
