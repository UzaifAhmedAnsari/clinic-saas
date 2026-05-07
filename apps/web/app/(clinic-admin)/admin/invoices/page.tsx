import { InvoiceManagementClient } from '@/features/billing/invoice-management-client';

export default function Page() {
  return <InvoiceManagementClient roleView="admin" title="Invoices" description="Search invoices, download PDFs, and monitor balances across the clinic." />;
}
