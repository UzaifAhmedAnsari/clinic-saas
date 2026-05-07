import type { AiProvider, AiRequest } from './ai.provider.js';

export class OpenAiProvider implements AiProvider {
  name = 'openai';
  async generate(request: AiRequest) {
    // Placeholder adapter. Wire the official OpenAI SDK here when an API key is configured.
    return { output: JSON.stringify({ summary: request.input.slice(0, 300), providerNote: 'OpenAI adapter is configured but live network generation is disabled in this build.' }), provider: this.name };
  }
}
