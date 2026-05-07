export const roleHome: Record<string, string> = {
  SUPER_ADMIN: '/super-admin/dashboard',
  CLINIC_ADMIN: '/admin/dashboard',
  DOCTOR: '/doctor/dashboard',
  RECEPTIONIST: '/reception/dashboard',
  PATIENT: '/patient/dashboard'
};

export const nav = {
  superAdmin: [
    ['Dashboard', '/super-admin/dashboard'], ['Clinics', '/super-admin/clinics'], ['Subscriptions', '/super-admin/subscriptions'], ['Audit logs', '/super-admin/audit-logs'], ['Profile', '/super-admin/profile']
  ],
  admin: [
    ['Dashboard', '/admin/dashboard'], ['Doctors', '/admin/doctors'], ['Receptionists', '/admin/receptionists'], ['Patients', '/admin/patients'], ['Appointments', '/admin/appointments'], ['Billing', '/admin/billing'], ['Invoices', '/admin/invoices'], ['Reports', '/admin/reports'], ['Settings', '/admin/settings'], ['Profile', '/admin/profile']
  ],
  doctor: [
    ['Dashboard', '/doctor/dashboard'], ['Schedule', '/doctor/schedule'], ['Appointments', '/doctor/appointments'], ['Profile', '/doctor/profile']
  ],
  reception: [
    ['Dashboard', '/reception/dashboard'], ['Appointments', '/reception/appointments'], ['Walk-ins', '/reception/walk-ins'], ['Queue', '/reception/queue'], ['Billing', '/reception/billing'], ['Patients', '/reception/patients'], ['Profile', '/reception/profile']
  ],
  patient: [
    ['Dashboard', '/patient/dashboard'], ['Book appointment', '/patient/book-appointment'], ['Appointments', '/patient/appointments'], ['Visits', '/patient/visits'], ['Invoices', '/patient/invoices'], ['Profile', '/patient/profile']
  ]
};
