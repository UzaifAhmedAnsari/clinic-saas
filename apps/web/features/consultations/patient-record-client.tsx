'use client';

import { useEffect, useMemo, useState } from 'react';
import { FileArchive, History, Upload } from 'lucide-react';
import { EmptyState } from '@/components/common/empty-state';
import { ErrorState } from '@/components/common/error-state';
import { LoadingSkeleton } from '@/components/common/loading-skeleton';
import { StatusBadge } from '@/components/common/status-badge';
import { StatCard } from '@/components/common/stat-card';
import { Button } from '@/components/ui/button';
import { Card, CardHeader } from '@/components/ui/card';
import { api, apiFormData } from '@/lib/api-client';
import { formatDate } from '@/lib/utils';
import type { PatientProfile } from '@/features/appointments/types';
import type { MedicalFile, VisitNote } from './types';
import { PatientSafeSummaryButton } from '@/features/ai/patient-safe-summary-button';

type PatientWithCounts = PatientProfile & {
  dateOfBirth?: string | null;
  gender?: string | null;
  address?: string | null;
  emergencyContact?: string | null;
  appointments?: { id: string; startTime: string; status: string; doctor?: { user: { name: string } }; service?: { name: string } | null }[];
};

export function PatientRecordClient({ patientId, readonly = false }: { patientId: string; readonly?: boolean }) {
  const [patient, setPatient] = useState<PatientWithCounts | null>(null);
  const [visits, setVisits] = useState<VisitNote[]>([]);
  const [files, setFiles] = useState<MedicalFile[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const completedVisits = useMemo(() => visits.length, [visits]);
  const followUps = useMemo(() => visits.filter((visit) => visit.followUpDate).length, [visits]);

  async function load() {
    setLoading(true);
    setError('');
    try {
      const [patientRow, visitRows, fileRows] = await Promise.all([
        api<PatientWithCounts>(`/patients/${patientId}`),
        api<VisitNote[]>(`/patients/${patientId}/visits`),
        api<MedicalFile[]>(`/patients/${patientId}/files`)
      ]);
      setPatient(patientRow);
      setVisits(visitRows);
      setFiles(fileRows);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load patient record');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { void load(); }, [patientId]);

  async function uploadFile(file?: File) {
    if (!file) return;
    setUploading(true);
    setError('');
    setNotice('');
    try {
      const form = new FormData();
      form.append('file', file);
      await apiFormData<MedicalFile>(`/patients/${patientId}/files`, form);
      setNotice('File uploaded to this patient record.');
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to upload file');
    } finally {
      setUploading(false);
    }
  }

  async function deleteFile(fileId: string) {
    setError('');
    setNotice('');
    try {
      await api<MedicalFile>(`/files/${fileId}`, { method: 'DELETE' });
      setNotice('File removed.');
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to delete file');
    }
  }

  if (loading) return <LoadingSkeleton />;
  if (error && !patient) return <ErrorState message={error} />;
  if (!patient) return <EmptyState title="Patient not found" description="The patient record could not be loaded." />;

  return <div className="space-y-6">
    <div><h2 className="text-3xl font-bold tracking-tight text-ink">{patient.user.name}</h2><p className="mt-1 text-sm text-muted">{patient.user.email}{patient.user.phone ? ` · ${patient.user.phone}` : ''}</p></div>
    <div className="grid gap-4 md:grid-cols-3"><StatCard label="Visit notes" value={completedVisits} icon={History} helper="Chronological history" /><StatCard label="Files" value={files.length} icon={FileArchive} helper="Uploaded documents" /><StatCard label="Follow ups" value={followUps} icon={Upload} helper="Notes with follow-up date" /></div>
    {error ? <p className="rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</p> : null}{notice ? <p className="rounded-xl bg-emerald-50 p-3 text-sm text-emerald-700">{notice}</p> : null}

    <Card><CardHeader title="Visit timeline" description="Patients and receptionists see patient-safe administrative summaries; doctors and admins see authorized notes." />
      {visits.length === 0 ? <EmptyState title="No visit notes yet" description="Completed consultations will appear here in chronological order." /> : <div className="space-y-4">{visits.map((visit) => <article key={visit.id} className="rounded-2xl border border-slate-200 bg-white p-4"><div className="flex flex-wrap items-center justify-between gap-3"><div><p className="font-semibold text-ink">{visit.appointment?.service?.name ?? 'Consultation'}</p><p className="text-xs text-muted">{formatDate(visit.createdAt)}{visit.doctor?.user.name ? ` · ${visit.doctor.user.name}` : ''}</p></div>{visit.appointment?.status ? <StatusBadge status={visit.appointment.status} /> : null}</div><div className="mt-3 whitespace-pre-wrap text-sm leading-6 text-slate-700">{visit.rawNotes ?? visit.patientSafeSummary ?? visit.aiSummary ?? 'No patient-safe summary is available yet.'}</div><PatientSafeSummaryButton visitNoteId={visit.id} />{visit.followUpDate ? <p className="mt-3 rounded-xl bg-cyan-50 px-3 py-2 text-xs font-medium text-cyan-700">Follow up: {formatDate(visit.followUpDate)}</p> : null}{visit.safetyDisclaimer ? <p className="mt-3 text-xs text-muted">{visit.safetyDisclaimer}</p> : null}</article>)}</div>}
    </Card>

    <Card><CardHeader title="Files" description="Upload approved clinic documents. For production, connect your compliance-approved storage policy." action={!readonly ? <label className="inline-flex h-10 cursor-pointer items-center rounded-xl bg-ink px-4 text-sm font-semibold text-white hover:bg-slate-800"><input className="hidden" type="file" accept=".pdf,.png,.jpg,.jpeg,.webp,.txt" disabled={uploading} onChange={(event) => void uploadFile(event.target.files?.[0])} />{uploading ? 'Uploading...' : 'Upload file'}</label> : null} />
      {files.length === 0 ? <EmptyState title="No files uploaded" description="Documents linked to this patient appear here." /> : <div className="overflow-hidden rounded-2xl border border-slate-200"><table className="min-w-full divide-y divide-slate-200 text-sm"><thead className="bg-slate-50 text-left text-xs uppercase tracking-wide text-slate-500"><tr><th className="px-4 py-3">File</th><th className="px-4 py-3">Uploaded</th><th className="px-4 py-3">Size</th><th className="px-4 py-3">Actions</th></tr></thead><tbody className="divide-y divide-slate-100 bg-white">{files.map((file) => <tr key={file.id}><td className="px-4 py-3"><a className="font-medium text-ink hover:underline" href={`${process.env.NEXT_PUBLIC_API_ORIGIN ?? 'http://localhost:4000'}${file.fileUrl}`} target="_blank" rel="noreferrer">{file.fileName}</a><p className="text-xs text-muted">{file.mimeType}</p></td><td className="px-4 py-3">{formatDate(file.createdAt)}</td><td className="px-4 py-3">{Math.round(file.sizeBytes / 1024)} KB</td><td className="px-4 py-3">{!readonly ? <Button type="button" variant="ghost" onClick={() => void deleteFile(file.id)}>Delete</Button> : <span className="text-xs text-muted">View only</span>}</td></tr>)}</tbody></table></div>}
    </Card>
  </div>;
}
