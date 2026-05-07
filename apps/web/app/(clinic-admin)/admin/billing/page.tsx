import { InvoiceManagementClient } from '@/features/billing/invoice-management-client';

export default function Page() {
  return <InvoiceManagementClient roleView="admin" title="Billing" description="Create appointment-linked invoices, record payments, and manage clinic billing status." />;
}
