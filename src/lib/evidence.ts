import type {
  ConfirmedRequirement,
  ConflictItem,
  EvidenceSpan,
  MissingRequirement,
  UnclearRequirement,
} from "./types";

export interface VerifiedEvidenceMatch {
  exactQuote: string;
  start: number;
  end: number;
}

/**
 * Strips wrapping quotation marks if an LLM accidentally wrapped the quoted span.
 */
function stripWrappingQuotes(phrase: string): string {
  let cleaned = phrase.trim();
  if (
    (cleaned.startsWith('"') && cleaned.endsWith('"')) ||
    (cleaned.startsWith("'") && cleaned.endsWith("'")) ||
    (cleaned.startsWith("\u201c") && cleaned.endsWith("\u201d"))
  ) {
    cleaned = cleaned.slice(1, -1).trim();
  }
  return cleaned;
}

/**
 * Verifies that an evidence phrase genuinely appears in the original request.
 * Returns the exact verbatim slice from `originalRequest` (preserving original casing)
 * along with its start and end offsets, or `null` if it cannot be verified.
 *
 * Strictly rejects paraphrased text, fabricated quotes, and ellipsis-joined fragments.
 */
export function verifyEvidencePhrase(
  originalRequest: string,
  candidatePhrase: string | null | undefined,
  preferredStart?: number
): VerifiedEvidenceMatch | null {
  if (!candidatePhrase || !originalRequest) return null;

  const cleaned = stripWrappingQuotes(candidatePhrase);
  if (cleaned.length < 2) return null;

  // Reject ellipsis-patched fragments that do not appear verbatim in source
  if (cleaned.includes("...") || cleaned.includes("\u2026")) {
    return null;
  }

  // 1. Exact case-sensitive match
  const exactFrom =
    preferredStart !== undefined && preferredStart >= 0 ? preferredStart : 0;
  let idx = originalRequest.indexOf(cleaned, exactFrom);
  if (idx === -1 && exactFrom > 0) {
    idx = originalRequest.indexOf(cleaned);
  }
  if (idx !== -1) {
    return {
      exactQuote: originalRequest.slice(idx, idx + cleaned.length),
      start: idx,
      end: idx + cleaned.length,
    };
  }

  // 2. Case-insensitive match, returning the EXACT original substring casing
  const lowerOriginal = originalRequest.toLowerCase();
  const lowerCandidate = cleaned.toLowerCase();
  idx = lowerOriginal.indexOf(lowerCandidate, exactFrom);
  if (idx === -1 && exactFrom > 0) {
    idx = lowerOriginal.indexOf(lowerCandidate);
  }
  if (idx !== -1) {
    return {
      exactQuote: originalRequest.slice(idx, idx + cleaned.length),
      start: idx,
      end: idx + cleaned.length,
    };
  }

  // 3. Collapsed whitespace match (only when words are identical and contiguous in source)
  const tokens = cleaned.split(/\s+/).filter(Boolean);
  if (tokens.length > 1) {
    const escapedTokens = tokens.map((t) =>
      t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")
    );
    const pattern = new RegExp(escapedTokens.join("\\s+"), "i");
    const match = pattern.exec(originalRequest);
    if (match && match.index !== undefined) {
      return {
        exactQuote: originalRequest.slice(
          match.index,
          match.index + match[0].length
        ),
        start: match.index,
        end: match.index + match[0].length,
      };
    }
  }

  return null;
}

/**
 * Generates a normalized dedupe key from a requirement string.
 */
export function normalizeKey(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(
      /\b(the|a|an|is|are|be|to|of|for|and|in|on|with|must|should|needs?|required|will|we|they|client|user|project|website)\b/g,
      " "
    )
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * Computes token Jaccard similarity between two strings.
 */
export function tokenSimilarity(a: string, b: string): number {
  const setA = new Set(normalizeKey(a).split(" ").filter((t) => t.length > 1));
  const setB = new Set(normalizeKey(b).split(" ").filter((t) => t.length > 1));
  if (setA.size === 0 || setB.size === 0) return 0;

  let intersection = 0;
  for (const token of setA) {
    if (setB.has(token)) intersection += 1;
  }
  const union = setA.size + setB.size - intersection;
  return union === 0 ? 0 : intersection / union;
}

export function deduplicateConfirmed(
  items: ConfirmedRequirement[]
): ConfirmedRequirement[] {
  const seen: ConfirmedRequirement[] = [];
  for (const item of items) {
    const isDuplicate = seen.some(
      (existing) =>
        normalizeKey(existing.requirement) === normalizeKey(item.requirement) ||
        (tokenSimilarity(existing.requirement, item.requirement) >= 0.8 &&
          existing.category === item.category)
    );
    if (!isDuplicate) {
      seen.push(item);
    }
  }
  return seen;
}

export function deduplicateUnclear(
  items: UnclearRequirement[]
): UnclearRequirement[] {
  const seen: UnclearRequirement[] = [];
  for (const item of items) {
    const isDuplicate = seen.some((existing) => {
      const sameReq =
        normalizeKey(existing.requirement) === normalizeKey(item.requirement);
      const highSim =
        tokenSimilarity(existing.requirement, item.requirement) >= 0.78 &&
        existing.category === item.category;
      const sameEvidenceAndCategory =
        existing.evidence.toLowerCase() === item.evidence.toLowerCase() &&
        existing.category === item.category;
      return sameReq || highSim || sameEvidenceAndCategory;
    });
    if (!isDuplicate) {
      seen.push(item);
    }
  }
  return seen;
}

export function deduplicateMissing(
  items: MissingRequirement[]
): MissingRequirement[] {
  const seen: MissingRequirement[] = [];
  for (const item of items) {
    const isDuplicate = seen.some(
      (existing) =>
        normalizeKey(existing.requirement) === normalizeKey(item.requirement) ||
        (tokenSimilarity(existing.requirement, item.requirement) >= 0.72 &&
          existing.category === item.category)
    );
    if (!isDuplicate) {
      seen.push(item);
    }
  }
  return seen;
}

/**
 * Builds non-overlapping evidence highlight spans for rendering the Original Request panel.
 * Supports primary evidence, additionalEvidence arrays, and CONFLICT spans.
 * Prefers the actively focused item when spans overlap.
 */
export function buildEvidenceSpans(
  originalRequest: string,
  confirmed: ConfirmedRequirement[],
  unclear: UnclearRequirement[],
  activeItemId?: string | null,
  conflicts: ConflictItem[] = []
): EvidenceSpan[] {
  const rawSpans: EvidenceSpan[] = [];

  for (const conflict of conflicts) {
    for (const quote of [conflict.evidenceA, conflict.evidenceB]) {
      const match = verifyEvidencePhrase(originalRequest, quote);
      if (match) {
        rawSpans.push({
          start: match.start,
          end: match.end,
          status: "CONFLICT",
          itemId: conflict.id,
          requirement: `Conflict: ${conflict.title}`,
          evidence: match.exactQuote,
        });
      }
    }
  }

  for (const item of unclear) {
    const quotes = [item.evidence, ...(item.additionalEvidence ?? [])];
    quotes.forEach((quote, idx) => {
      const match = verifyEvidencePhrase(
        originalRequest,
        quote,
        idx === 0 ? item.sourceStart : undefined
      );
      if (match) {
        rawSpans.push({
          start: match.start,
          end: match.end,
          status: "UNCLEAR",
          itemId: item.id,
          requirement: item.requirement,
          evidence: match.exactQuote,
        });
      }
    });
  }

  for (const item of confirmed) {
    const quotes = [item.evidence, ...(item.additionalEvidence ?? [])];
    quotes.forEach((quote, idx) => {
      const match = verifyEvidencePhrase(
        originalRequest,
        quote,
        idx === 0 ? item.sourceStart : undefined
      );
      if (match) {
        rawSpans.push({
          start: match.start,
          end: match.end,
          status: "CONFIRMED",
          itemId: item.id,
          requirement: item.requirement,
          evidence: match.exactQuote,
        });
      }
    });
  }

  // Sort: active item first, then CONFLICT > UNCLEAR > CONFIRMED, then shorter more specific spans first
  rawSpans.sort((a, b) => {
    const aActive = a.itemId === activeItemId ? 0 : 1;
    const bActive = b.itemId === activeItemId ? 0 : 1;
    if (aActive !== bActive) return aActive - bActive;

    const pri = (s: EvidenceSpan["status"]) =>
      s === "CONFLICT" ? 0 : s === "UNCLEAR" ? 1 : 2;
    const priDiff = pri(a.status) - pri(b.status);
    if (priDiff !== 0) return priDiff;

    return a.end - a.start - (b.end - b.start);
  });

  const accepted: EvidenceSpan[] = [];
  for (const span of rawSpans) {
    const overlaps = accepted.some(
      (existing) => span.start < existing.end && span.end > existing.start
    );
    if (!overlaps) {
      accepted.push(span);
    }
  }

  accepted.sort((a, b) => a.start - b.start);
  return accepted;
}
