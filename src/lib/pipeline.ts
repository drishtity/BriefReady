import { runDeterministicDemoAnalysis } from "./ai/deterministic-demo";
import { resolveAIProvider } from "./ai/provider";
import { AIProviderError } from "./ai/types";
import { runDeterministicAmbiguityChecks } from "./ambiguity";
import { detectConflicts } from "./conflicts";
import {
  deduplicateConfirmed,
  deduplicateMissing,
  deduplicateUnclear,
  verifyEvidencePhrase,
} from "./evidence";
import { detectMissingDecisions } from "./missing-decisions";
import {
  AnalyzeRequestSchema,
  AnalysisResultSchema,
  RawAnalysisPayloadSchema,
} from "./schemas";
import type {
  AnalysisErrorResponse,
  AnalysisMode,
  AnalysisResult,
  ConfirmedRequirement,
  ConflictItem,
  MissingRequirement,
  RawAnalysisPayload,
  UnclearRequirement,
} from "./types";

export class PipelineError extends Error {
  constructor(
    public readonly statusCode: number,
    public readonly payload: AnalysisErrorResponse
  ) {
    super(payload.error.message);
    this.name = "PipelineError";
  }
}

export interface PipelineOptions {
  /** Optional custom raw payload injector used in unit/integration tests. */
  injectedRawPayload?: unknown;
  /** Optional custom provider metadata for injected payloads. */
  injectedProvider?: {
    source: "ai" | "deterministic-demo";
    provider: string;
    model: string | null;
  };
}

/**
 * BriefReady validated processing pipeline:
 *  1. Receive original request
 *  2. Validate input with Zod
 *  3. Call server-side AI provider (Gemini primary / OpenAI alt) or explicit Demo Mode
 *  4. Obtain structured JSON output
 *  5. Validate JSON shape with Zod schema
 *  6. Verify every evidence quote (primary, additionalEvidence, and conflict pairs) verbatim
 *  7. Run deterministic contextual ambiguity & contradiction checks
 *  8. Remove unsupported / invalid evidence claims & deduplicate
 *  9. Enforce strict three-status rules + detect genuinely missing decisions
 * 10. Validate final AnalysisResult and return
 */
export async function executeAnalysisPipeline(
  rawInput: { request: unknown; mode?: AnalysisMode },
  options?: PipelineOptions
): Promise<AnalysisResult> {
  const parsedInput = AnalyzeRequestSchema.safeParse(rawInput);
  if (!parsedInput.success) {
    const firstMsg =
      parsedInput.error.issues[0]?.message ??
      "Invalid project request provided.";
    throw new PipelineError(400, {
      error: {
        code: "INVALID_INPUT",
        message: firstMsg,
        details: parsedInput.error.issues.map((i) => i.message),
        canUseDemoMode: false,
      },
    });
  }

  const originalRequest = parsedInput.data.request;
  const mode = parsedInput.data.mode;
  const warnings: string[] = [];

  let rawJson: unknown;
  let source: "ai" | "deterministic-demo" = "ai";
  let providerName = "Unknown";
  let modelName: string | null = null;

  if (options?.injectedRawPayload !== undefined) {
    rawJson = options.injectedRawPayload;
    source = options.injectedProvider?.source ?? "ai";
    providerName = options.injectedProvider?.provider ?? "Injected Test Provider";
    modelName = options.injectedProvider?.model ?? null;
  } else if (mode === "demo") {
    rawJson = runDeterministicDemoAnalysis(originalRequest);
    source = "deterministic-demo";
    providerName = "Deterministic Demo Analyzer";
    modelName = "rule-engine-v2";
    warnings.push(
      "NOT AI-GENERATED: Deterministic Demo Mode is active. Results were produced by local rule-based checks, not an external AI model."
    );
  } else {
    const provider = resolveAIProvider();
    if (!provider) {
      throw new PipelineError(503, {
        error: {
          code: "AI_NOT_CONFIGURED",
          message:
            "No AI provider API key is configured on the server. Add GEMINI_API_KEY (recommended) or OPENAI_API_KEY in .env.local / Vercel environment variables, or switch to the clearly labelled Deterministic Demo Mode.",
          canUseDemoMode: true,
        },
      });
    }

    try {
      const aiOutput = await provider.analyze(originalRequest);
      providerName = aiOutput.provider;
      modelName = aiOutput.model;
      source = "ai";

      try {
        rawJson = JSON.parse(aiOutput.rawJsonText);
      } catch {
        throw new PipelineError(502, {
          error: {
            code: "AI_INVALID_RESPONSE",
            message:
              "The AI service returned malformed JSON that could not be parsed safely. Please retry.",
            canUseDemoMode: true,
          },
        });
      }
    } catch (err) {
      if (err instanceof PipelineError) throw err;
      if (err instanceof AIProviderError) {
        const status =
          err.code === "AI_TIMEOUT"
            ? 504
            : err.code === "AI_RATE_LIMITED"
              ? 429
              : err.code === "AI_NOT_CONFIGURED"
                ? 503
                : 502;
        throw new PipelineError(status, {
          error: {
            code: err.code,
            message: err.message,
            canUseDemoMode: true,
          },
        });
      }
      throw new PipelineError(500, {
        error: {
          code: "INTERNAL_ERROR",
          message: "An unexpected server error occurred during analysis.",
          canUseDemoMode: true,
        },
      });
    }
  }

  const validatedRaw = RawAnalysisPayloadSchema.safeParse(rawJson);
  if (!validatedRaw.success) {
    throw new PipelineError(502, {
      error: {
        code: "SCHEMA_VALIDATION_FAILED",
        message:
          "The analysis response failed strict schema validation and was rejected to prevent unreliable results.",
        details: validatedRaw.error.issues.map(
          (issue) => `${issue.path.join(".") || "root"}: ${issue.message}`
        ),
        canUseDemoMode: source === "ai",
      },
    });
  }

  const payload: RawAnalysisPayload = validatedRaw.data;

  let droppedUnverifiedCount = 0;
  const verifiedConfirmed: ConfirmedRequirement[] = [];
  const verifiedUnclear: UnclearRequirement[] = [];
  const sanitizedMissing: MissingRequirement[] = [];
  const verifiedConflicts: ConflictItem[] = [];

  const verifyAdditional = (
    primary: string,
    extras?: string[]
  ): string[] | undefined => {
    if (!extras || extras.length === 0) return undefined;
    const valid: string[] = [];
    for (const q of extras) {
      const m = verifyEvidencePhrase(originalRequest, q);
      if (!m) {
        droppedUnverifiedCount += 1;
        continue;
      }
      if (
        m.exactQuote.toLowerCase() !== primary.toLowerCase() &&
        !valid.some((v) => v.toLowerCase() === m.exactQuote.toLowerCase())
      ) {
        valid.push(m.exactQuote);
      }
    }
    return valid.length > 0 ? valid : undefined;
  };

  payload.confirmed.forEach((item, index) => {
    const match = verifyEvidencePhrase(originalRequest, item.evidence);
    if (!match) {
      droppedUnverifiedCount += 1;
      return;
    }
    verifiedConfirmed.push({
      id: item.id || `c-${index + 1}`,
      requirement: item.requirement,
      category: item.category,
      evidence: match.exactQuote,
      additionalEvidence: verifyAdditional(
        match.exactQuote,
        item.additionalEvidence
      ),
      status: "CONFIRMED",
      sourceStart: match.start,
      sourceEnd: match.end,
      manuallyReviewed: false,
    });
  });

  payload.unclear.forEach((item, index) => {
    const match = verifyEvidencePhrase(originalRequest, item.evidence);
    if (!match) {
      droppedUnverifiedCount += 1;
      return;
    }
    verifiedUnclear.push({
      id: item.id || `u-${index + 1}`,
      requirement: item.requirement,
      category: item.category,
      evidence: match.exactQuote,
      additionalEvidence: verifyAdditional(
        match.exactQuote,
        item.additionalEvidence
      ),
      reason: item.reason,
      clarification: item.clarification,
      status: "UNCLEAR",
      sourceStart: match.start,
      sourceEnd: match.end,
      manuallyReviewed: false,
    });
  });

  payload.missing.forEach((item, index) => {
    if (typeof item.evidence === "string" && item.evidence.trim().length > 0) {
      droppedUnverifiedCount += 1;
    }
    sanitizedMissing.push({
      id: item.id || `m-${index + 1}`,
      requirement: item.requirement,
      category: item.category,
      evidence: null,
      reason: item.reason,
      clarification: item.clarification,
      status: "MISSING",
      manuallyReviewed: false,
    });
  });

  (payload.conflicts ?? []).forEach((item, index) => {
    const matchA = verifyEvidencePhrase(originalRequest, item.evidenceA);
    const matchB = verifyEvidencePhrase(originalRequest, item.evidenceB);
    if (!matchA || !matchB) {
      droppedUnverifiedCount += 1;
      return;
    }
    verifiedConflicts.push({
      id: item.id || `conflict-${index + 1}`,
      title: item.title,
      description: item.description,
      evidenceA: matchA.exactQuote,
      evidenceB: matchB.exactQuote,
      clarification: item.clarification,
    });
  });

  // Deterministic contextual ambiguity checks
  const { addedUnclear, demotedConfirmedIds } = runDeterministicAmbiguityChecks(
    originalRequest,
    verifiedUnclear,
    verifiedConfirmed
  );

  // Deterministic contradiction checks
  const detConflicts = detectConflicts(originalRequest, verifiedConflicts);

  const filteredConfirmed = verifiedConfirmed.filter(
    (c) => !demotedConfirmedIds.has(c.id)
  );
  const mergedUnclear = [...verifiedUnclear, ...addedUnclear];

  const finalConfirmed = deduplicateConfirmed(filteredConfirmed);
  const finalUnclear = deduplicateUnclear(mergedUnclear);
  const finalConflicts = [...verifiedConflicts, ...detConflicts];

  const deterministicMissing = detectMissingDecisions(
    originalRequest,
    finalConfirmed,
    finalUnclear,
    sanitizedMissing
  );
  const finalMissing = deduplicateMissing([
    ...sanitizedMissing,
    ...deterministicMissing,
  ]);

  if (droppedUnverifiedCount > 0) {
    warnings.push(
      `${droppedUnverifiedCount} unverified quote${droppedUnverifiedCount === 1 ? "" : "s"} could not be matched verbatim to your original request and ${droppedUnverifiedCount === 1 ? "was" : "were"} removed.`
    );
  }

  if (demotedConfirmedIds.size > 0) {
    warnings.push(
      `${demotedConfirmedIds.size} vague phrase${demotedConfirmedIds.size === 1 ? "" : "s"} initially marked confirmed ${demotedConfirmedIds.size === 1 ? "was" : "were"} reclassified as unclear.`
    );
  }

  const usedIds = new Set<string>();
  const ensureUniqueId = (id: string, prefix: string): string => {
    let candidate = id;
    let suffix = 1;
    while (usedIds.has(candidate)) {
      candidate = `${prefix}-${suffix++}`;
    }
    usedIds.add(candidate);
    return candidate;
  };

  const uniqueConfirmed = finalConfirmed.map((item) => ({
    ...item,
    id: ensureUniqueId(item.id, "confirmed"),
  }));
  const uniqueUnclear = finalUnclear.map((item) => ({
    ...item,
    id: ensureUniqueId(item.id, "unclear"),
  }));
  const uniqueMissing = finalMissing.map((item) => ({
    ...item,
    id: ensureUniqueId(item.id, "missing"),
  }));
  const uniqueConflicts = finalConflicts.map((item) => ({
    ...item,
    id: ensureUniqueId(item.id, "conflict"),
  }));

  const result: AnalysisResult = {
    originalRequest,
    confirmed: uniqueConfirmed,
    unclear: uniqueUnclear,
    missing: uniqueMissing,
    conflicts: uniqueConflicts,
    summary: {
      confirmedCount: uniqueConfirmed.length,
      unclearCount: uniqueUnclear.length,
      missingCount: uniqueMissing.length,
      conflictsCount: uniqueConflicts.length,
      totalCount:
        uniqueConfirmed.length + uniqueUnclear.length + uniqueMissing.length,
      droppedUnverifiedCount,
      deterministicFlagsAdded:
        addedUnclear.length + deterministicMissing.length + detConflicts.length,
    },
    source,
    provider: providerName,
    model: modelName,
    warnings,
    analyzedAt: new Date().toISOString(),
  };

  const finalCheck = AnalysisResultSchema.safeParse(result);
  if (!finalCheck.success) {
    throw new PipelineError(500, {
      error: {
        code: "SCHEMA_VALIDATION_FAILED",
        message: "Final analysis failed internal consistency verification.",
        canUseDemoMode: false,
      },
    });
  }

  return finalCheck.data;
}
