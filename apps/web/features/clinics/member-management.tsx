'use client';

import { useEffect, useState } from 'react';
import { RoleBadge } from '@/components/common/role-badge';
import { Button } from '@/components/ui/button';
import { api } from '@/lib/api-client';
import type { ClinicMember, Role } from './types';
import { assignableRoles } from './types';

export function MemberManagement({ clinicId, initialMembers, onChanged }: { clinicId: string; initialMembers: ClinicMember[]; onChanged: () => Promise<void> }) {
  const [members, setMembers] = useState(initialMembers);
  const [email, setEmail] = useState('');
  const [role, setRole] = useState<Role>('RECEPTIONIST');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    setMembers(initialMembers);
  }, [initialMembers, clinicId]);

  async function refresh() {
    const rows = await api<ClinicMember[]>(`/clinics/${clinicId}/members`);
    setMembers(rows);
    await onChanged();
  }

  async function add(event: React.FormEvent) {
    event.preventDefault();
    setLoading(true);
    setError('');
    setNotice('');
    try {
      await api<ClinicMember>(`/clinics/${clinicId}/members`, { method: 'POST', body: JSON.stringify({ email, role }) });
      setEmail('');
      setRole('RECEPTIONIST');
      setNotice('Member saved.');
      await refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to add member');
    } finally {
      setLoading(false);
    }
  }

  async function changeRole(memberId: string, nextRole: Role) {
    setError('');
    setNotice('');
    try {
      await api<ClinicMember>(`/clinics/${clinicId}/members/${memberId}`, { method: 'PATCH', body: JSON.stringify({ role: nextRole }) });
      setNotice('Member role updated.');
      await refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update member');
    }
  }

  async function remove(memberId: string) {
    setError('');
    setNotice('');
    const confirmed = window.confirm('Remove this member from the clinic?');
    if (!confirmed) return;
    try {
      await api(`/clinics/${clinicId}/members/${memberId}`, { method: 'DELETE' });
      setNotice('Member removed.');
      await refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to remove member');
    }
  }

  return <div className="space-y-5">
    <form onSubmit={add} className="grid gap-3 rounded-2xl border border-slate-200 bg-slate-50 p-4 md:grid-cols-[1fr_220px_auto]">
      <label className="text-sm font-medium text-slate-700">User email
        <input className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm" type="email" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="doctor@clinicops.dev" required />
      </label>
      <label className="text-sm font-medium text-slate-700">Clinic role
        <select className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm" value={role} onChange={(event) => setRole(event.target.value as Role)}>
          {assignableRoles.map((option) => <option key={option} value={option}>{option.replace('_', ' ')}</option>)}
        </select>
      </label>
      <div className="flex items-end"><Button disabled={loading}>{loading ? 'Saving...' : 'Add member'}</Button></div>
    </form>
    {error ? <p className="rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</p> : null}
    {notice ? <p className="rounded-xl bg-emerald-50 p-3 text-sm text-emerald-700">{notice}</p> : null}
    {members.length === 0 ? <p className="rounded-xl border border-dashed border-slate-300 p-6 text-sm text-muted">No members yet. Add a clinic admin, doctor, receptionist, or patient by email.</p> : <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
      <table className="w-full text-left text-sm">
        <thead className="bg-slate-50 text-xs uppercase tracking-wide text-muted"><tr><th className="p-3">Member</th><th className="p-3">Role</th><th className="p-3">Status</th><th className="p-3 text-right">Actions</th></tr></thead>
        <tbody>{members.map((member) => <tr className="border-t border-slate-100" key={member.id}>
          <td className="p-3"><p className="font-medium text-ink">{member.user.name}</p><p className="text-xs text-muted">{member.user.email}</p></td>
          <td className="p-3"><select className="rounded-xl border border-slate-200 px-2 py-1 text-xs" value={member.role} onChange={(event) => changeRole(member.id, event.target.value as Role)}>{assignableRoles.map((option) => <option key={option} value={option}>{option.replace('_', ' ')}</option>)}</select></td>
          <td className="p-3"><RoleBadge role={member.role} /></td>
          <td className="p-3 text-right"><Button type="button" variant="ghost" onClick={() => remove(member.id)}>Remove</Button></td>
        </tr>)}</tbody>
      </table>
    </div>}
  </div>;
}
