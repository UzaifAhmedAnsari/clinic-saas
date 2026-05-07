import { PatientRecordClient } from '@/features/consultations/patient-record-client';

export default function Page({ params }: { params: { patientId: string } }) {
  return <PatientRecordClient patientId={params.patientId} />;
}
