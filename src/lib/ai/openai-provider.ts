import { ANALYSIS_SYSTEM_PROMPT, buildUserPrompt } from "./prompt";
import {
  AIProviderError,
  extractJsonText,
  getAITimeoutMs,
  type AIProvider,
  type AIProviderOutput,
} from "./types";

export class OpenAIProvider implements AIProvider {
  readonly name = "OpenAI";
  readonly model: string;
  private readonly apiKey: string;
  private readonly baseUrl: string;

  constructor() {
    this.apiKey = (process.env.OPENAI_API_KEY ?? "").trim();
    this.model = (process.env.OPENAI_MODEL ?? "gpt-4o-mini").trim();
    this.baseUrl = (
      process.env.OPENAI_BASE_URL ?? "https://api.openai.com/v1"
    )
      .trim()
      .replace(/\/+$/, "");
  }

  isConfigured(): boolean {
    return this.apiKey.length > 0;
  }

  async analyze(originalRequest: string): Promise<AIProviderOutput> {
    if (!this.isConfigured()) {
      throw new AIProviderError(
        "AI_NOT_CONFIGURED",
        "OpenAI API key is not configured on the server."
      );
    }

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), getAITimeoutMs());

    try {
      const response = await fetch(`${this.baseUrl}/chat/completions`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${this.apiKey}`,
        },
        body: JSON.stringify({
          model: this.model,
          temperature: 0,
          response_format: { type: "json_object" },
          messages: [
            { role: "system", content: ANALYSIS_SYSTEM_PROMPT },
            { role: "user", content: buildUserPrompt(originalRequest) },
          ],
        }),
        signal: controller.signal,
      });

      if (response.status === 429) {
        throw new AIProviderError(
          "AI_RATE_LIMITED",
          "OpenAI API rate limit reached. Please wait a moment and retry, or use Deterministic Demo Mode."
        );
      }

      if (response.status === 401 || response.status === 403) {
        throw new AIProviderError(
          "AI_UNAVAILABLE",
          "OpenAI API key was rejected (unauthorized). Verify OPENAI_API_KEY in your server environment."
        );
      }

      if (!response.ok) {
        throw new AIProviderError(
          "AI_UNAVAILABLE",
          `OpenAI API returned HTTP ${response.status}. Please try again shortly.`
        );
      }

      const data = (await response.json()) as {
        choices?: Array<{ message?: { content?: string } }>;
      };
      const content = data?.choices?.[0]?.message?.content;
      if (typeof content !== "string" || content.trim().length === 0) {
        throw new AIProviderError(
          "AI_INVALID_RESPONSE",
          "The OpenAI API returned an empty response."
        );
      }

      return {
        rawJsonText: extractJsonText(content),
        provider: this.name,
        model: this.model,
      };
    } catch (err) {
      if (err instanceof AIProviderError) throw err;
      if (err instanceof Error && err.name === "AbortError") {
        throw new AIProviderError(
          "AI_TIMEOUT",
          "The OpenAI API took too long to respond. Please retry or use Deterministic Demo Mode."
        );
      }
      throw new AIProviderError(
        "AI_UNAVAILABLE",
        "Unable to reach the OpenAI API. Please check your network and server configuration."
      );
    } finally {
      clearTimeout(timer);
    }
  }
}
