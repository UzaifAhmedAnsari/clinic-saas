import { AppointmentManagementClient } from '@/features/appointments/appointment-management-client';

export default function Page() {
  return <AppointmentManagementClient roleView="admin" title="Appointments" description="Confirm, cancel, reschedule, and review clinic appointment requests." />;
}
