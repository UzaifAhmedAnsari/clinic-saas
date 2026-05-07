import type { Clinic } from '@/features/clinics/types';

export type DoctorAvailability = {
  id: string;
  doctorId: string;
  dayOfWeek: number;
  startTime: string;
  endTime: string;
  slotMins: number;
  isActive: boolean;
};

export type DoctorProfile = {
  id: string;
  userId: string;
  clinicId: string;
  specialization: string;
  bio?: string | null;
  consultationFee: string | number;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
  user: {
    id: string;
    name: string;
    email: string;
    phone?: string | null;
    role: string;
    isActive: boolean;
  };
  clinic?: Pick<Clinic, 'id' | 'name' | 'slug' | 'timezone'>;
  availabilities: DoctorAvailability[];
  _count?: { appointments?: number; visitNotes?: number };
};

export type ClinicService = {
  id: string;
  clinicId: string;
  name: string;
  price: string | number;
  durationMins: number;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
};

export type DoctorSlot = {
  startTime: string;
  endTime: string;
  available: boolean;
  reason?: string;
};

export const dayNames = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
