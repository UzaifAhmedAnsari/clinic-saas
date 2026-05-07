import { AppointmentManagementClient } from '@/features/appointments/appointment-management-client';

export default function Page() {
  return <AppointmentManagementClient roleView="doctor" title="Doctor appointments" description="See assigned appointments and move checked-in patients into consultation." />;
}
