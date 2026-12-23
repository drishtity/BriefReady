import { verifyEvidencePhrase } from "./evidence";
import type { ConflictItem } from "./types";

interface ConflictRule {
  id: string;
  title: string;
  description: string;
  patternA: RegExp;
  patternB: RegExp;
  clarification: string;
}

const CONFLICT_RULES: ConflictRule[] = [
  {
    id: "conflict-static-vs-dynamic",
    title: "Static-only site conflicts with dynamic accounts/orders",
    description:
      "A purely static site with no backend or database cannot natively support persistent customer accounts, authentication, or order history.",
    patternA:
      /\b(?:completely\s+)?static\s+(?:website|site)|no\s+backend(?:\s+or\s+database)?|without\s+(?:a\s+)?(?:backend|database)\b/i,
    patternB:
      /\b(?:create\s+accounts?|user\s+accounts?|login|authentication|order\s+history|past\s+orders|checkout\s+with\s+payment|shopping\s+cart)\b/i,
    clarification:
      "Should this project include a backend/database (or third-party platform like Shopify/Auth) to support customer accounts and order history, or should those dynamic features be removed?",
  },
  {
    id: "conflict-no-login-vs-accounts",
    title: "No-login requirement conflicts with personalised accounts",
    description:
      "One statement says no login/authentication is needed while another requests user-specific accounts, profiles, or saved history.",
    patternA: /\b(?:no\s+login|no\s+sign[- ]?up|without\s+login|no\s+accounts?)\b/i,
    patternB:
      /\b(?:user\s+dashboard|personal\s+profile|saved\s+preferences|order\s+history|past\s+orders|member\s+area|track\s+workouts)\b/i,
    clarification:
      "Do users need personal accounts and login to save or view their history, or should the experience remain fully public without authentication?",
  },
  {
    id: "conflict-minimal-vs-everything",
    title: "Minimal/simple scope conflicts with comprehensive feature expectations",
    description:
      "Asking for a minimal or single-page product while also requesting broad or open-ended functionality creates scope ambiguity.",
    patternA: /\b(?:single[- ]page|one[- ]page|very\s+simple|strictly\s+minimal)\b/i,
    patternB:
      /\b(?:do\s+everything\s+necessary|full\s+e-?commerce|admin\s+panel|multiple\s+pages|product\s+pages\s+and\s+checkout)\b/i,
    clarification:
      "Which exact deliverables take priority if the scope must stay minimal—or should the project be expanded into multiple pages/phases?",
  },
  {
    id: "conflict-free-vs-complex",
    title: "Zero/low budget conflicts with custom multi-feature build",
    description:
      "Stating a zero/minimal budget alongside complex integrations, native mobile apps, or custom backend systems may not be feasible as requested.",
    patternA: /\b(?:free|no\s+budget|\$0|minimal\s+cost|almost\s+no\s+budget)\b/i,
    patternB:
      /\b(?:ios\s+and\s+android|payment\s+integration|custom\s+backend|enterprise|scalable\s+platform)\b/i,
    clarification:
      "What realistic budget range is available for development, or which features should be deferred to a later phase?",
  },
];

/**
 * Deterministically checks the original request for clear factual contradictions.
 * Both `evidenceA` and `evidenceB` MUST be verified verbatim substrings from the source.
 */
export function detectConflicts(
  originalRequest: string,
  existingConflicts: ConflictItem[]
): ConflictItem[] {
  const added: ConflictItem[] = [];

  for (const rule of CONFLICT_RULES) {
    const matchA = rule.patternA.exec(originalRequest);
    const matchB = rule.patternB.exec(originalRequest);
    if (!matchA || !matchB) continue;

    const verA = verifyEvidencePhrase(originalRequest, matchA[0], matchA.index);
    const verB = verifyEvidencePhrase(originalRequest, matchB[0], matchB.index);
    if (!verA || !verB) continue;

    const duplicate = existingConflicts.some(
      (c) =>
        (c.evidenceA.toLowerCase().includes(verA.exactQuote.toLowerCase()) &&
          c.evidenceB.toLowerCase().includes(verB.exactQuote.toLowerCase())) ||
        c.title.toLowerCase() === rule.title.toLowerCase()
    );
    if (duplicate) continue;

    added.push({
      id: rule.id,
      title: rule.title,
      description: rule.description,
      evidenceA: verA.exactQuote,
      evidenceB: verB.exactQuote,
      clarification: rule.clarification,
    });
  }

  return added;
}
