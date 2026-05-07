import { EmptyState } from '@/components/common/empty-state';

export function DataTable<T extends Record<string, unknown>>({ columns, rows }: { columns: { key: keyof T; label: string }[]; rows: T[] }) {
  if (rows.length === 0) return <EmptyState title="No records found" description="Try changing filters or creating a new record." />;
  return <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white"><table className="w-full text-left text-sm"><thead className="bg-slate-50 text-xs uppercase tracking-wide text-muted"><tr>{columns.map((column) => <th className="p-3" key={String(column.key)}>{column.label}</th>)}</tr></thead><tbody>{rows.map((row, i) => <tr className="border-t border-slate-100" key={i}>{columns.map((column) => <td className="p-3" key={String(column.key)}>{String(row[column.key] ?? '')}</td>)}</tr>)}</tbody></table></div>;
}
