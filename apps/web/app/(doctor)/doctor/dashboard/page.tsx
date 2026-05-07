import { RoleDashboard } from '@/components/dashboard/role-dashboard';
import { DoctorNextPatientClient } from '@/features/queue/doctor-next-patient-client';

export default function Page() { return <div className="space-y-6"><RoleDashboard role="doctor" /><DoctorNextPatientClient /></div>; }
