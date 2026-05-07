import { InvoiceManagementClient } from '@/features/billing/invoice-management-client';

export default function Page() {
  return <InvoiceManagementClient roleView="reception" title="Reception billing" description="Fast invoice creation and payment collection for front-desk workflows." />;
}
