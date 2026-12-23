import { GeminiProvider } from "./gemini-provider";
import { OpenAIProvider } from "./openai-provider";
import type { AIProvider } from "./types";

export interface ProviderStatus {
  configured: boolean;
  provider: string | null;
  model: string | null;
  supportedProviders: string[];
  activePreference: string;
}

export function resolveAIProvider(): AIProvider | null {
  const choice = (process.env.AI_PROVIDER ?? "auto").trim().toLowerCase();
  const gemini = new GeminiProvider();
  const openai = new OpenAIProvider();

  if (choice === "gemini") {
    return gemini.isConfigured() ? gemini : null;
  }
  if (choice === "openai") {
    return openai.isConfigured() ? openai : null;
  }

  // auto mode: Google Gemini primary, OpenAI alternative
  if (gemini.isConfigured()) return gemini;
  if (openai.isConfigured()) return openai;
  return null;
}

export function getProviderStatus(): ProviderStatus {
  const active = resolveAIProvider();
  return {
    configured: active !== null,
    provider: active ? active.name : null,
    model: active ? active.model : null,
    supportedProviders: ["Google Gemini", "OpenAI"],
    activePreference: (process.env.AI_PROVIDER ?? "auto").trim().toLowerCase(),
  };
}
