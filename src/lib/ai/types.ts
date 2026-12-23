export class AIProviderError extends Error {
  constructor(
    public readonly code:
      | "AI_NOT_CONFIGURED"
      | "AI_UNAVAILABLE"
      | "AI_RATE_LIMITED"
      | "AI_TIMEOUT"
      | "AI_INVALID_RESPONSE",
    message: string
  ) {
    super(message);
    this.name = "AIProviderError";
  }
}

export interface AIProviderOutput {
  rawJsonText: string;
  provider: string;
  model: string;
}

export interface AIProvider {
  readonly name: string;
  readonly model: string;
  isConfigured(): boolean;
  analyze(originalRequest: string): Promise<AIProviderOutput>;
}

/**
 * Extracts a JSON object string cleanly if a model accidentally wraps JSON in code fences.
 */
export function extractJsonText(content: string): string {
  const trimmed = content.trim();
  if (trimmed.startsWith("{") && trimmed.endsWith("}")) {
    return trimmed;
  }
  const fenceMatch = /```(?:json)?\s*([\s\S]*?)```/i.exec(trimmed);
  if (fenceMatch && fenceMatch[1]) {
    return fenceMatch[1].trim();
  }
  const firstBrace = trimmed.indexOf("{");
  const lastBrace = trimmed.lastIndexOf("}");
  if (firstBrace !== -1 && lastBrace > firstBrace) {
    return trimmed.slice(firstBrace, lastBrace + 1);
  }
  return trimmed;
}

export function getAITimeoutMs(): number {
  const raw = process.env.AI_TIMEOUT_MS;
  const parsed = raw ? Number(raw) : 30000;
  if (!Number.isFinite(parsed) || parsed < 3000 || parsed > 60000) {
    return 30000;
  }
  return parsed;
}
