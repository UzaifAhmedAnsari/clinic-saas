export type AiStructuredOutput = {
  summary: string;
  followUpItems?: string[];
  adminNotes?: string;
  trends?: string[];
  bottlenecks?: string[];
  adminActions?: string[];
  safetyDisclaimer?: string;
};

export type AiWorkflowResponse = {
  feature: 'consultation-summary' | 'admin-insights' | 'patient-safe-summary';
  provider: string;
  output: AiStructuredOutput;
  display: string;
  safetyDisclaimer?: string;
  metrics?: Record<string, unknown>;
};

export type AiLog = {
  id: string;
  clinicId?: string | null;
  userId?: string | null;
  feature: string;
  input: string;
  output: string;
  provider: string;
  createdAt: string;
  user?: { id: string; name: string; email: string; role: string } | null;
};
