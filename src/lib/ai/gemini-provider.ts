import { ANALYSIS_SYSTEM_PROMPT, buildUserPrompt } from "./prompt";
import {
  AIProviderError,
  extractJsonText,
  getAITimeoutMs,
  type AIProvider,
  type AIProviderOutput,
} from "./types";

export class GeminiProvider implements AIProvider {
  readonly name = "Google Gemini";
  readonly model: string;
  private readonly apiKey: string;

  constructor() {
    this.apiKey = (process.env.GEMINI_API_KEY ?? "").trim();
    this.model = (process.env.GEMINI_MODEL ?? "gemini-3.5-flash-lite").trim();
  }

  isConfigured(): boolean {
    return this.apiKey.length > 0;
  }

  async analyze(originalRequest: string): Promise<AIProviderOutput> {
    if (!this.isConfigured()) {
      throw new AIProviderError(
        "AI_NOT_CONFIGURED",
        "Gemini API key is not configured on the server."
      );
    }

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), getAITimeoutMs());
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
      this.model
    )}:generateContent`;

    try {
      const requestBody = JSON.stringify({
        systemInstruction: {
          parts: [{ text: ANALYSIS_SYSTEM_PROMPT }],
        },
        contents: [
          {
            role: "user",
            parts: [{ text: buildUserPrompt(originalRequest) }],
          },
        ],
        generationConfig: {
          temperature: 0,
          responseMimeType: "application/json",
        },
      });

      let response: Response | null = null;
      const maxAttempts = 2;
      for (let attempt = 1; attempt <= maxAttempts; attempt++) {
        response = await fetch(url, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "x-goog-api-key": this.apiKey,
          },
          body: requestBody,
          signal: controller.signal,
        });
        if (response.status !== 503 || attempt === maxAttempts) break;
        await new Promise((r) => setTimeout(r, 800));
      }

      if (!response) {
        throw new AIProviderError(
          "AI_UNAVAILABLE",
          "Unable to reach the Gemini API. Please try again."
        );
      }

      if (response.status === 429) {
        throw new AIProviderError(
          "AI_RATE_LIMITED",
          "Gemini API rate limit reached. Please wait a moment and retry, or use Deterministic Demo Mode."
        );
      }

      if (response.status === 401 || response.status === 403) {
        throw new AIProviderError(
          "AI_UNAVAILABLE",
          "Gemini API key was rejected (unauthorized). Verify GEMINI_API_KEY and model permissions in your server environment."
        );
      }

      if (response.status === 404) {
        throw new AIProviderError(
          "AI_UNAVAILABLE",
          `Gemini model "${this.model}" was not found. Check GEMINI_MODEL in your server environment.`
        );
      }

      if (!response.ok) {
        throw new AIProviderError(
          "AI_UNAVAILABLE",
          `Gemini API returned HTTP ${response.status}. Please try again shortly.`
        );
      }

      const data = (await response.json()) as {
        candidates?: Array<{
          content?: { parts?: Array<{ text?: string }> };
        }>;
      };
      const content = data?.candidates?.[0]?.content?.parts?.[0]?.text;
      if (typeof content !== "string" || content.trim().length === 0) {
        throw new AIProviderError(
          "AI_INVALID_RESPONSE",
          "The Gemini API returned an empty response."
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
          "The Gemini API took too long to respond. Please retry or use Deterministic Demo Mode."
        );
      }
      throw new AIProviderError(
        "AI_UNAVAILABLE",
        "Unable to reach the Gemini API. Please check your network and server configuration."
      );
    } finally {
      clearTimeout(timer);
    }
  }
}
