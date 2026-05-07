import { AppointmentManagementClient } from '@/features/appointments/appointment-management-client';

export default function Page() {
  return <AppointmentManagementClient roleView="patient" title="My appointments" description="Review upcoming appointments, pending requests, and allowed cancellations." />;
}
