export function DateRangePicker({ from, to, onChange }: { from?: string; to?: string; onChange?: (range: { from: string; to: string }) => void }) {
  return <div className="flex flex-wrap gap-2"><input className="h-10 rounded-xl border border-slate-200 bg-white px-3 text-sm" type="date" value={from} onChange={(event) => onChange?.({ from: event.target.value, to: to ?? '' })} /><input className="h-10 rounded-xl border border-slate-200 bg-white px-3 text-sm" type="date" value={to} onChange={(event) => onChange?.({ from: from ?? '', to: event.target.value })} /></div>;
}
