import { AppointmentManagementClient } from '@/features/appointments/appointment-management-client';

export default function Page() {
  return <AppointmentManagementClient roleView="reception" title="Reception appointments" description="Confirm requests, check in patients, and manage daily schedule changes." />;
}
