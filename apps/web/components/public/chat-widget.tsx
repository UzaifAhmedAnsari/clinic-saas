'use client';

import { useState } from 'react';
import { Bot, MessageCircle, Send, X } from 'lucide-react';
import { api } from '@/lib/api-client';
import { Button } from '@/components/ui/button';

type ChatTurn = { role: 'user' | 'assistant'; text: string };

type ChatResponse = { response: string; suggestions?: string[] };

export function ChatWidget() {
  const [open, setOpen] = useState(false);
  const [message, setMessage] = useState('');
  const [turns, setTurns] = useState<ChatTurn[]>([
    { role: 'assistant', text: 'Hi, I can help with ClinicOps features, pricing, booking, queue, billing, security, and setup.' }
  ]);
  const [loading, setLoading] = useState(false);

  async function submit(text = message) {
    if (!text.trim()) return;
    setMessage('');
    setTurns((items) => [...items, { role: 'user', text }]);
    setLoading(true);
    try {
      const data = await api<ChatResponse>('/support/chat', { method: 'POST', body: JSON.stringify({ message: text }) });
      setTurns((items) => [...items, { role: 'assistant', text: data.response }]);
    } catch (error) {
      setTurns((items) => [...items, { role: 'assistant', text: error instanceof Error ? error.message : 'I could not answer that right now.' }]);
    } finally {
      setLoading(false);
    }
  }

  if (!open) {
    return <button onClick={() => setOpen(true)} className="fixed bottom-5 right-5 z-50 inline-flex h-14 items-center gap-3 rounded-2xl bg-ink px-5 text-sm font-bold text-white shadow-2xl transition hover:-translate-y-1 hover:bg-slate-800">
      <MessageCircle className="h-5 w-5" /> Ask ClinicOps
    </button>;
  }

  return <div className="fixed bottom-5 right-5 z-50 w-[calc(100vw-2rem)] max-w-sm overflow-hidden rounded-[1.5rem] border border-slate-200 bg-white shadow-2xl">
    <div className="flex items-center justify-between bg-ink p-4 text-white">
      <div className="flex items-center gap-3"><span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-white/10"><Bot className="h-5 w-5" /></span><div><p className="text-sm font-bold">ClinicOps assistant</p><p className="text-xs text-cyan-100">Product, billing, queue, and setup help</p></div></div>
      <button onClick={() => setOpen(false)} className="rounded-xl p-2 hover:bg-white/10"><X className="h-4 w-4" /></button>
    </div>
    <div className="max-h-80 space-y-3 overflow-y-auto bg-slate-50 p-4">
      {turns.map((turn, index) => <div key={`${turn.role}-${index}`} className={turn.role === 'user' ? 'ml-8 rounded-2xl bg-cyan-600 p-3 text-sm text-white' : 'mr-8 rounded-2xl border border-slate-200 bg-white p-3 text-sm text-slate-700'}>{turn.text}</div>)}
      {loading ? <div className="mr-8 rounded-2xl border border-slate-200 bg-white p-3 text-sm text-muted">Thinking...</div> : null}
    </div>
    <div className="border-t border-slate-200 p-3">
      <div className="mb-2 flex flex-wrap gap-2">
        {['Pricing', 'Queue workflow', 'Security'].map((item) => <button key={item} onClick={() => void submit(item)} className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-600 hover:bg-cyan-50 hover:text-cyan-700">{item}</button>)}
      </div>
      <form onSubmit={(event) => { event.preventDefault(); void submit(); }} className="flex gap-2">
        <input value={message} onChange={(event) => setMessage(event.target.value)} placeholder="Ask a question..." className="min-w-0 flex-1 rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none ring-cyan-100 focus:ring-4" />
        <Button disabled={loading} className="px-3"><Send className="h-4 w-4" /></Button>
      </form>
    </div>
  </div>;
}
