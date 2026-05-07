export type Role = 'SUPER_ADMIN' | 'CLINIC_ADMIN' | 'DOCTOR' | 'RECEPTIONIST' | 'PATIENT';

export type ClinicMember = {
  id: string;
  role: Role;
  createdAt: string;
  user: {
    id: string;
    name: string;
    email: string;
    phone?: string | null;
    role: Role;
    isActive: boolean;
  };
};

export type Clinic = {
  id: string;
  name: string;
  slug: string;
  address?: string | null;
  phone?: string | null;
  email?: string | null;
  logoUrl?: string | null;
  timezone: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
  members?: ClinicMember[];
  _count?: {
    appointments?: number;
    members?: number;
    doctorProfiles?: number;
    patientProfiles?: number;
    invoices?: number;
  };
};

export type ClinicStats = {
  appointments: number;
  todayAppointments: number;
  waitingQueue: number;
  revenue: { _sum?: { paidAmount?: string | number | null; total?: string | number | null } } | unknown;
  patients: number;
  doctors: number;
  members: number;
};

export const assignableRoles: Role[] = ['CLINIC_ADMIN', 'DOCTOR', 'RECEPTIONIST', 'PATIENT'];
