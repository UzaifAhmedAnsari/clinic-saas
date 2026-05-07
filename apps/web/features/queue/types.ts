import type { QueueStatus } from '@clinicops/shared';
import type { Appointment } from '@/features/appointments/types';

export type QueueToken = {
  id: string;
  clinicId: string;
  appointmentId?: string | null;
  tokenNumber: string;
  status: QueueStatus;
  createdAt: string;
  calledAt?: string | null;
  completedAt?: string | null;
  appointment?: Appointment | null;
};
