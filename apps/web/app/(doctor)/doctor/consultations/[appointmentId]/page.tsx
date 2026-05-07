import { DoctorConsultationClient } from '@/features/consultations/doctor-consultation-client';

export default function Page({ params }: { params: { appointmentId: string } }) {
  return <DoctorConsultationClient appointmentId={params.appointmentId} />;
}
