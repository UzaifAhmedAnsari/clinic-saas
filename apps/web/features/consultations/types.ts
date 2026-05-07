import type { Appointment, DoctorProfile, PatientProfile } from '@/features/appointments/types';

export type VisitNote = {
  id: string;
  appointmentId: string;
  patientId: string;
  doctorId: string;
  rawNotes?: string;
  aiSummary?: string | null;
  patientSafeSummary?: string | null;
  safetyDisclaimer?: string;
  followUpDate?: string | null;
  createdAt: string;
  updatedAt: string;
  appointment?: Appointment;
  patient?: PatientProfile;
  doctor?: DoctorProfile;
};

export type MedicalFile = {
  id: string;
  patientId: string;
  clinicId: string;
  uploadedById: string;
  fileName: string;
  fileUrl: string;
  mimeType: string;
  sizeBytes: number;
  createdAt: string;
  uploadedBy?: { id: string; name: string; email: string; role: string };
};
