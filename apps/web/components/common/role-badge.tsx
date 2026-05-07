export function RoleBadge({ role }: { role: string }) {
  return <span className="inline-flex rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-700 ring-1 ring-slate-200">{role.replaceAll('_', ' ')}</span>;
}
