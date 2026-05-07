import { z } from 'zod';

export const roles = ['SUPER_ADMIN', 'CLINIC_ADMIN', 'DOCTOR', 'RECEPTIONIST', 'PATIENT'] as const;
export type Role = (typeof roles)[number];

export const appointmentStatuses = ['PENDING', 'CONFIRMED', 'CHECKED_IN', 'IN_CONSULTATION', 'COMPLETED', 'CANCELLED', 'NO_SHOW'] as const;
export type AppointmentStatus = (typeof appointmentStatuses)[number];

export const queueStatuses = ['WAITING', 'CALLED', 'IN_CONSULTATION', 'COMPLETED', 'SKIPPED', 'CANCELLED'] as const;
export type QueueStatus = (typeof queueStatuses)[number];

export const queueCreateSchema = z.object({
  appointmentId: z.string().optional(),
  doctorId: z.string().optional(),
  serviceId: z.string().optional(),
  patientId: z.string().optional(),
  patientName: z.string().min(2).optional(),
  patientEmail: z.string().email().optional(),
  patientPhone: z.string().optional(),
  reason: z.string().max(500).optional()
}).refine((data) => data.appointmentId || data.doctorId, {
  message: 'Provide appointmentId for check-in or doctorId for walk-in',
  path: ['appointmentId']
}).refine((data) => data.appointmentId || data.patientId || (data.patientName && data.patientEmail), {
  message: 'Walk-ins require an existing patientId or patient name and email',
  path: ['patientEmail']
});

export const queueStatusUpdateSchema = z.object({
  status: z.enum(queueStatuses)
});

export const queueListQuerySchema = z.object({
  status: z.enum(queueStatuses).optional(),
  includeCompleted: z.coerce.boolean().default(false),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Use YYYY-MM-DD date').optional(),
  limit: z.coerce.number().int().min(1).max(100).default(50)
});

export const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8)
});

export const registerSchema = loginSchema.extend({
  name: z.string().min(2),
  phone: z.string().optional(),
  role: z.enum(roles).default('PATIENT')
});


export const memberAssignableRoles = ['CLINIC_ADMIN', 'DOCTOR', 'RECEPTIONIST', 'PATIENT'] as const;
export type MemberAssignableRole = (typeof memberAssignableRoles)[number];

export const memberCreateSchema = z.object({
  email: z.string().email(),
  role: z.enum(memberAssignableRoles)
});

export const memberUpdateSchema = z.object({
  role: z.enum(memberAssignableRoles)
});

export const clinicSchema = z.object({
  name: z.string().min(2),
  slug: z.string().min(2).regex(/^[a-z0-9-]+$/),
  address: z.string().optional(),
  phone: z.string().optional(),
  email: z.string().email().optional(),
  timezone: z.string().default('America/Los_Angeles')
});

export const doctorSchema = z.object({
  name: z.string().min(2),
  email: z.string().email(),
  phone: z.string().optional(),
  specialization: z.string().min(2),
  bio: z.string().optional(),
  consultationFee: z.coerce.number().nonnegative()
});



export const moneySchema = z.coerce.number().nonnegative();

export const serviceSchema = z.object({
  name: z.string().min(2),
  price: moneySchema,
  durationMins: z.coerce.number().int().min(5).max(240),
  isActive: z.boolean().optional()
});

export const doctorUpdateSchema = z.object({
  name: z.string().min(2).optional(),
  phone: z.string().optional().nullable(),
  specialization: z.string().min(2).optional(),
  bio: z.string().optional().nullable(),
  consultationFee: moneySchema.optional(),
  isActive: z.boolean().optional()
});

export const timeStringSchema = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'Use HH:MM 24-hour time');

export const availabilityBaseSchema = z.object({
  dayOfWeek: z.coerce.number().int().min(0).max(6),
  startTime: timeStringSchema,
  endTime: timeStringSchema,
  slotMins: z.coerce.number().int().min(5).max(240).default(30),
  isActive: z.boolean().optional()
});

export const availabilitySchema = availabilityBaseSchema.refine((data) => data.endTime > data.startTime, {
  message: 'End time must be after start time',
  path: ['endTime']
});

export const availabilityUpdateSchema = availabilityBaseSchema.partial();

export const slotsQuerySchema = z.object({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Use YYYY-MM-DD date'),
  durationMins: z.coerce.number().int().min(5).max(240).optional(),
  serviceId: z.string().optional()
});

export const appointmentSchema = z.object({
  doctorId: z.string().min(1),
  patientId: z.string().min(1),
  serviceId: z.string().optional(),
  startTime: z.coerce.date(),
  endTime: z.coerce.date(),
  reason: z.string().max(500).optional()
}).refine((data: { endTime: Date; startTime: Date }) => data.endTime > data.startTime, {
  message: 'End time must be after start time',
  path: ['endTime']
});

export const appointmentSelfSchema = z.object({
  doctorId: z.string().min(1),
  serviceId: z.string().optional(),
  startTime: z.coerce.date(),
  reason: z.string().max(500).optional()
});

export const publicAppointmentSchema = z.object({
  patientName: z.string().min(2),
  patientEmail: z.string().email(),
  patientPhone: z.string().optional(),
  doctorId: z.string().min(1),
  serviceId: z.string().min(1),
  startTime: z.coerce.date(),
  reason: z.string().max(500).optional()
});

export const appointmentStatusUpdateSchema = z.object({
  status: z.enum(appointmentStatuses),
  cancellationReason: z.string().max(300).optional()
});

export const appointmentRescheduleSchema = z.object({
  startTime: z.coerce.date(),
  endTime: z.coerce.date()
}).refine((data: { endTime: Date; startTime: Date }) => data.endTime > data.startTime, {
  message: 'End time must be after start time',
  path: ['endTime']
});



export const visitNoteSchema = z.object({
  rawNotes: z.string().min(3, 'Notes must include at least 3 characters').max(10000),
  followUpDate: z.coerce.date().optional(),
  completeAppointment: z.boolean().default(false)
});

export const visitNoteUpdateSchema = z.object({
  rawNotes: z.string().min(3).max(10000).optional(),
  followUpDate: z.coerce.date().nullable().optional(),
  completeAppointment: z.boolean().optional()
});

export const medicalFileUploadRules = {
  maxSizeBytes: 5 * 1024 * 1024,
  allowedMimeTypes: ['application/pdf', 'image/jpeg', 'image/png', 'image/webp', 'text/plain']
} as const;

export const invoiceStatuses = ['DRAFT', 'ISSUED', 'PAID', 'PARTIALLY_PAID', 'CANCELLED', 'REFUNDED'] as const;
export type InvoiceStatus = (typeof invoiceStatuses)[number];

export const invoiceItemSchema = z.object({
  description: z.string().min(1),
  quantity: z.coerce.number().int().positive(),
  unitPrice: z.coerce.number().nonnegative()
});

export const invoiceSchema = z.object({
  patientId: z.string().min(1),
  appointmentId: z.string().optional(),
  discount: z.coerce.number().nonnegative().default(0),
  tax: z.coerce.number().nonnegative().default(0),
  items: z.array(invoiceItemSchema).min(1),
  status: z.enum(['DRAFT', 'ISSUED']).default('ISSUED')
});

export const invoiceUpdateSchema = z.object({
  discount: z.coerce.number().nonnegative().optional(),
  tax: z.coerce.number().nonnegative().optional(),
  items: z.array(invoiceItemSchema).min(1).optional(),
  status: z.enum(['DRAFT', 'ISSUED', 'CANCELLED', 'REFUNDED']).optional()
}).refine((data) => Object.keys(data).length > 0, { message: 'At least one invoice field is required' });

export const paymentSchema = z.object({
  amount: z.coerce.number().positive(),
  method: z.string().min(2),
  reference: z.string().max(120).optional()
});

export const invoiceListQuerySchema = z.object({
  status: z.enum(invoiceStatuses).optional(),
  patientId: z.string().optional(),
  search: z.string().optional(),
  dateFrom: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  dateTo: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  limit: z.coerce.number().int().min(1).max(100).default(50)
});



export const analyticsRangeQuerySchema = z.object({
  dateFrom: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Use YYYY-MM-DD date').optional(),
  dateTo: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Use YYYY-MM-DD date').optional(),
  doctorId: z.string().optional(),
  status: z.enum(appointmentStatuses).optional(),
  comparePrevious: z.coerce.boolean().default(false)
});

export const analyticsAiSummarySchema = z.object({
  dateFrom: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Use YYYY-MM-DD date').optional(),
  dateTo: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Use YYYY-MM-DD date').optional(),
  includeFinancials: z.coerce.boolean().default(true)
});

export type AnalyticsRangeQuery = z.infer<typeof analyticsRangeQuerySchema>;

export const AI_PATIENT_SAFE_DISCLAIMER = 'This is an administrative summary only and not medical advice. Please consult your doctor for medical guidance.';

export type ApiEnvelope<T> = {
  success: boolean;
  data?: T;
  message?: string;
  code?: string;
  details?: unknown;
};

export const aiFeatures = ['consultation-summary', 'admin-insights', 'patient-safe-summary'] as const;
export type AiFeature = (typeof aiFeatures)[number];

export const aiConsultationSummarySchema = z.object({
  visitNoteId: z.string().optional(),
  appointmentId: z.string().optional(),
  clinicId: z.string().optional(),
  input: z.string().min(1).max(12000).optional()
}).refine((data) => data.visitNoteId || data.appointmentId || (data.input && data.clinicId), {
  message: 'Provide visitNoteId, appointmentId, or input with clinicId',
  path: ['visitNoteId']
});

export const aiAdminInsightsSchema = z.object({
  clinicId: z.string().min(1),
  dateFrom: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  dateTo: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  includeFinancials: z.coerce.boolean().default(true)
});

export const aiPatientSafeSummarySchema = z.object({
  visitNoteId: z.string().optional(),
  appointmentId: z.string().optional(),
  clinicId: z.string().optional(),
  input: z.string().min(1).max(12000).optional()
}).refine((data) => data.visitNoteId || data.appointmentId || (data.input && data.clinicId), {
  message: 'Provide visitNoteId, appointmentId, or input with clinicId',
  path: ['visitNoteId']
});

export const aiLogQuerySchema = z.object({
  feature: z.enum(aiFeatures).optional(),
  limit: z.coerce.number().int().min(1).max(100).default(25)
});

export type AiStructuredOutput = {
  summary: string;
  followUpItems?: string[];
  adminNotes?: string;
  trends?: string[];
  bottlenecks?: string[];
  adminActions?: string[];
  safetyDisclaimer?: string;
};

export const forgotPasswordSchema = z.object({
  email: z.string().email()
});

export const resetPasswordSchema = z.object({
  token: z.string().min(20),
  password: z.string().min(8)
});

export const socialAuthIntentSchema = z.object({
  provider: z.enum(['google', 'github', 'apple', 'microsoft']),
  redirectTo: z.string().optional()
});

export const checkoutSessionSchema = z.object({
  planKey: z.enum(['starter', 'clinic-pro', 'network']),
  clinicId: z.string().optional(),
  seats: z.coerce.number().int().min(1).max(500).default(5),
  successUrl: z.string().url().optional(),
  cancelUrl: z.string().url().optional()
});

export const checkoutCompleteSchema = z.object({
  sessionId: z.string().min(1)
});

export const supportChatSchema = z.object({
  message: z.string().min(2).max(1500),
  visitorName: z.string().max(120).optional(),
  visitorEmail: z.string().email().optional(),
  subject: z.string().max(160).optional(),
  clinicId: z.string().optional()
});

export const contactSalesSchema = z.object({
  name: z.string().min(2),
  email: z.string().email(),
  clinicName: z.string().min(2).optional(),
  teamSize: z.coerce.number().int().min(1).max(10000).optional(),
  message: z.string().min(5).max(2000)
});
