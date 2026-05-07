import { env } from '../../config/env.js';
import { prisma } from '../../db/prisma.js';
import { GeminiProvider } from './gemini.provider.js';
import { MockAiProvider } from './mock.provider.js';
import { OpenAiProvider } from './openai.provider.js';
import type { AiFeature, AiResponse } from './ai.provider.js';
import { safeJsonParse, serializeAiOutput } from './prompt-templates.js';

function selectProvider() {
  if (env.AI_PROVIDER === 'openai') return new OpenAiProvider();
  if (env.AI_PROVIDER === 'gemini') return new GeminiProvider();
  return new MockAiProvider();
}

const provider = selectProvider();

export async function generateAi(input: { feature: AiFeature; prompt: string; clinicId?: string; userId?: string; context?: Record<string, unknown> }): Promise<AiResponse> {
  const result = await provider.generate({ feature: input.feature, input: input.prompt, context: input.context });
  const normalizedOutput = serializeAiOutput(input.feature, safeJsonParse(result.output));
  await prisma.aiLog.create({
    data: {
      clinicId: input.clinicId,
      userId: input.userId,
      feature: input.feature,
      input: input.prompt,
      output: normalizedOutput,
      provider: result.provider
    }
  });
  return { ...result, output: normalizedOutput };
}

export { safeJsonParse, displaySummary } from './prompt-templates.js';
