import { RoleDashboard } from '@/components/dashboard/role-dashboard';
import { PatientWaitingClient } from '@/features/queue/patient-waiting-client';

export default function Page() { return <div className="space-y-6"><RoleDashboard role="patient" /><PatientWaitingClient /></div>; }
