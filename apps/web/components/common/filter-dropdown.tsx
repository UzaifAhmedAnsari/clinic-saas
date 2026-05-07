export function FilterDropdown({ value, onChange, options }: { value?: string; onChange?: (value: string) => void; options: string[] }) {
  return <select className="h-10 rounded-xl border border-slate-200 bg-white px-3 text-sm" value={value} onChange={(event) => onChange?.(event.target.value)}>{options.map((option) => <option key={option} value={option}>{option}</option>)}</select>;
}
