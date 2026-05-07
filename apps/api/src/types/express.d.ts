import type { Role } from '@prisma/client';

declare global {
  namespace Express {
    interface Request {
      user?: {
        id: string;
        email: string;
        role: Role;
        clinicIds: string[];
      };
      clinicContext?: {
        clinicId: string;
        memberId?: string;
        role: Role;
      };
    }
  }
}

export {};
