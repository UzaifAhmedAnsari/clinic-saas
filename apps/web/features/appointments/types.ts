import type { AppointmentStatus } from '@clinicops/shared';

export type PublicClinic = {
  id: string;
  name: string;
  slug: string;
  address?: string | null;
  phone?: string | null;
  email?: string | null;
  timezone: string;
};

export type ClinicService = {
  id: string;
  clinicId: string;
  name: string;
  price: string | number;
  durationMins: number;
  isActive: boolean;
};

export type DoctorProfile = {
  id: string;
  clinicId: string;
  specialization: string;
  bio?: string | null;
  consultationFee: string | number;
  isActive: boolean;
  user: { id: string; name: string; email: string; phone?: string | null };
};

export type PatientProfile = {
  id: string;
  clinicId?: string | null;
  user: { id: string; name: string; email: string; phone?: string | null };
};

export type VisitNotePreview = {
  id: string;
  appointmentId: string;
  rawNotes?: string;
  aiSummary?: string | null;
  patientSafeSummary?: string | null;
  safetyDisclaimer?: string;
  followUpDate?: string | null;
  createdAt?: string;
  updatedAt?: string;
};

export type Appointment = {
  id: string;
  clinicId: string;
  doctorId: string;
  patientId: string;
  serviceId?: string | null;
  status: AppointmentStatus;
  startTime: string;
  endTime: string;
  reason?: string | null;
  cancellationReason?: string | null;
  doctor: DoctorProfile;
  patient: PatientProfile;
  service?: ClinicService | null;
  queueToken?: { id: string; tokenNumber: string; status: string } | null;
  visitNote?: VisitNotePreview | null;
};

export type Slot = {
  startTime: string;
  endTime: string;
  available: boolean;
  reason?: string;
};

export type BookingOptions = {
  clinic: PublicClinic;
  doctors: DoctorProfile[];
  services: ClinicService[];
};
