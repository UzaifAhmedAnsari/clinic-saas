import { SuperAdminClinicDetailClient } from '@/features/clinics/super-admin-clinic-detail-client';

export default function Page({ params }: { params: { clinicId: string } }) {
  return <SuperAdminClinicDetailClient clinicId={params.clinicId} />;
}
