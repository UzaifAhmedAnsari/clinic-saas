export function FormField({ label, error, children }: { label: string; error?: string; children: React.ReactNode }) {
  return <label className="block text-sm font-medium text-slate-700"><span>{label}</span><div className="mt-1">{children}</div>{error ? <p className="mt-1 text-xs text-red-600">{error}</p> : null}</label>;
}
