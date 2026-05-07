export type AnalyticsScope = {
  role: string;
  doctorId?: string | null;
  financialsIncluded?: boolean;
};

export type AnalyticsStatusCount = {
  status: string;
  count: number;
};

export type AnalyticsRevenueTotals = {
  invoiceCount: number;
  totalBilled: number;
  paidAmount: number;
  outstanding: number;
  collectionRate: number;
  averageInvoiceValue: number;
};

export type AnalyticsOverview = {
  range: { dateFrom: string; dateTo: string };
  scope: AnalyticsScope;
  stats: {
    totalAppointments: number;
    activeAppointments: number;
    completedAppointments: number;
    cancelledAppointments: number;
    noShowAppointments: number;
    cancellationRate: number;
    noShowRate: number;
    averageWaitMins: number;
    newPatients: number;
    returningPatients: number;
    uniquePatients: number;
  };
  revenue: (AnalyticsRevenueTotals & { byStatus: unknown[] }) | null;
  statusCounts: AnalyticsStatusCount[];
};

export type AppointmentDailyPoint = {
  date: string;
  total: number;
  pending: number;
  confirmed: number;
  checkedIn: number;
  inConsultation: number;
  completed: number;
  cancelled: number;
  noShow: number;
};

export type AppointmentAnalytics = {
  range: { dateFrom: string; dateTo: string };
  scope: AnalyticsScope;
  totals: {
    totalAppointments: number;
    cancellationRate: number;
    noShowRate: number;
    newPatients: number;
    returningPatients: number;
    uniquePatients: number;
  };
  statusCounts: AnalyticsStatusCount[];
  dailySeries: AppointmentDailyPoint[];
};

export type RevenueAnalytics = {
  range: { dateFrom: string; dateTo: string };
  scope: AnalyticsScope;
  totals: AnalyticsRevenueTotals;
  byStatus: { status: string; count: number; total: number; paidAmount: number }[];
  dailySeries: { date: string; totalBilled: number; paidAmount: number; outstanding: number; invoiceCount: number }[];
  topItems: { description: string; quantity: number; total: number; invoiceLines: number }[];
};

export type DoctorAnalytics = {
  range: { dateFrom: string; dateTo: string };
  scope: AnalyticsScope;
  doctors: {
    doctorId: string;
    name: string;
    email: string;
    specialization: string;
    totalAppointments: number;
    completedAppointments: number;
    cancelledAppointments: number;
    noShowAppointments: number;
    uniquePatients: number;
    completionRate: number;
    cancellationRate: number;
    averageConsultationMins: number;
    revenue: { totalBilled: number; paidAmount: number } | null;
  }[];
};
