import { Search } from 'lucide-react';

export function SearchInput({ value, onChange, placeholder = 'Search...' }: { value?: string; onChange?: (value: string) => void; placeholder?: string }) {
  return <label className="flex h-10 items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 text-sm"><Search className="h-4 w-4 text-muted" /><input className="w-full bg-transparent outline-none" value={value} onChange={(event) => onChange?.(event.target.value)} placeholder={placeholder} /></label>;
}
