import { PublicBookingClient } from '@/features/appointments/booking-client';

export default function PublicBookingPage({ params }: { params: { clinicSlug: string } }) {
  return <PublicBookingClient clinicSlug={params.clinicSlug} />;
}
