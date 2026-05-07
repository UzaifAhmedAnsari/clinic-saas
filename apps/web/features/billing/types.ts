export type InvoiceStatus = 'DRAFT' | 'ISSUED' | 'PAID' | 'PARTIALLY_PAID' | 'CANCELLED' | 'REFUNDED';

export type MoneyLike = number | string;

export type UserSummary = { id: string; name: string; email: string; phone?: string | null };
export type Clinic = { id: string; name: string; slug: string };
export type PatientProfile = { id: string; userId: string; clinicId?: string | null; user: UserSummary };
export type AppointmentOption = {
  id: string;
  startTime: string;
  endTime: string;
  status: string;
  patientId: string;
  patient: PatientProfile;
  doctor: { id: string; specialization: string; user: UserSummary };
  service?: { id: string; name: string; price: MoneyLike; durationMins: number } | null;
  invoice?: { id: string } | null;
};

export type InvoiceItem = { id?: string; description: string; quantity: number; unitPrice: MoneyLike; total: MoneyLike };
export type Payment = { id: string; amount: MoneyLike; method: string; reference?: string | null; createdAt: string };

export type Invoice = {
  id: string;
  clinicId: string;
  patientId: string;
  appointmentId?: string | null;
  invoiceNumber: string;
  status: InvoiceStatus;
  subtotal: MoneyLike;
  discount: MoneyLike;
  tax: MoneyLike;
  total: MoneyLike;
  paidAmount: MoneyLike;
  createdAt: string;
  clinic?: { id: string; name: string; slug: string; address?: string | null; phone?: string | null; email?: string | null };
  patient: PatientProfile;
  appointment?: AppointmentOption | null;
  items: InvoiceItem[];
  payments: Payment[];
};
