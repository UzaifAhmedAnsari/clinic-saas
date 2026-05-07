import type { AiProvider, AiRequest } from './ai.provider.js';

export class GeminiProvider implements AiProvider {
  name = 'gemini';
  async generate(request: AiRequest) {
    // Placeholder adapter. Wire Gemini SDK here when an API key is configured.
    return { output: JSON.stringify({ summary: request.input.slice(0, 300), providerNote: 'Gemini adapter is configured but live network generation is disabled in this build.' }), provider: this.name };
  }
}
