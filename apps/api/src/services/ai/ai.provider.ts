export type AiFeature = 'consultation-summary' | 'admin-insights' | 'patient-safe-summary';

export type AiRequest = {
  feature: AiFeature;
  input: string;
  context?: Record<string, unknown>;
};

export type AiResponse = {
  output: string;
  provider: string;
  metadata?: Record<string, unknown>;
};

export interface AiProvider {
  name: string;
  generate(request: AiRequest): Promise<AiResponse>;
}
