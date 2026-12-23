import {
  QUESTION_PRIORITY_ORDER,
  type RequirementCategory,
} from "./constants";
import { normalizeKey, tokenSimilarity } from "./evidence";
import type {
  AnalysisResult,
  ClarificationQuestion,
  QuestionPriority,
} from "./types";

function getPriorityRank(category: RequirementCategory): number {
  const idx = QUESTION_PRIORITY_ORDER.indexOf(category);
  return idx === -1 ? QUESTION_PRIORITY_ORDER.length : idx;
}

function derivePriority(
  category: RequirementCategory,
  sourceStatus: ClarificationQuestion["sourceStatus"]
): QuestionPriority {
  if (sourceStatus === "CONFLICT") return "CRITICAL";
  const rank = getPriorityRank(category);
  if (rank <= 4) return "CRITICAL"; // Scope, Timeline, Ownership, Content, Acceptance
  if (rank <= 8) return "IMPORTANT"; // Features, Objective, Dependencies, NFR
  return "OPTIONAL"; // Design, Target Users, Technical, Budget
}

function ensureQuestionMark(text: string): string {
  const trimmed = text.trim();
  if (!trimmed) return "";
  return trimmed.endsWith("?") ? trimmed : `${trimmed.replace(/\.$/, "")}?`;
}

/**
 * Generates prioritised, deduplicated, client-friendly clarification questions
 * strictly from CONFLICTS, UNCLEAR, and MISSING items in the validated analysis.
 * Uses CRITICAL / IMPORTANT / OPTIONAL priority tiers.
 */
export function generateClarificationQuestions(
  analysis: Pick<AnalysisResult, "confirmed" | "unclear" | "missing"> & {
    conflicts?: AnalysisResult["conflicts"];
  }
): ClarificationQuestion[] {
  const candidates: ClarificationQuestion[] = [];

  for (const conflict of analysis.conflicts ?? []) {
    const q = ensureQuestionMark(conflict.clarification);
    if (!q) continue;
    candidates.push({
      id: `q-${conflict.id}`,
      question: q,
      category: "Scope and Deliverables",
      priority: "CRITICAL",
      reason: conflict.description,
      relatedRequirement: `Conflict: ${conflict.title}`,
      sourceStatus: "CONFLICT",
      linkedItemId: conflict.id,
      answer: "",
      resolutionStatus: "UNANSWERED",
    });
  }

  for (const item of analysis.unclear) {
    const q = ensureQuestionMark(item.clarification);
    if (!q) continue;
    candidates.push({
      id: `q-${item.id}`,
      question: q,
      category: item.category,
      priority: derivePriority(item.category, "UNCLEAR"),
      reason: item.reason,
      relatedRequirement: item.requirement,
      sourceStatus: "UNCLEAR",
      linkedItemId: item.id,
      answer: "",
      resolutionStatus: "UNANSWERED",
    });
  }

  for (const item of analysis.missing) {
    const q = ensureQuestionMark(item.clarification);
    if (!q) continue;
    candidates.push({
      id: `q-${item.id}`,
      question: q,
      category: item.category,
      priority: derivePriority(item.category, "MISSING"),
      reason: item.reason,
      relatedRequirement: item.requirement,
      sourceStatus: "MISSING",
      linkedItemId: item.id,
      answer: "",
      resolutionStatus: "UNANSWERED",
    });
  }

  const priOrder: Record<QuestionPriority, number> = {
    CRITICAL: 0,
    IMPORTANT: 1,
    OPTIONAL: 2,
  };

  candidates.sort((a, b) => {
    const priDiff = priOrder[a.priority] - priOrder[b.priority];
    if (priDiff !== 0) return priDiff;
    const rankDiff = getPriorityRank(a.category) - getPriorityRank(b.category);
    if (rankDiff !== 0) return rankDiff;
    const srcRank = (s: ClarificationQuestion["sourceStatus"]) =>
      s === "CONFLICT" ? 0 : s === "UNCLEAR" ? 1 : 2;
    return srcRank(a.sourceStatus) - srcRank(b.sourceStatus);
  });

  const deduped: ClarificationQuestion[] = [];
  for (const q of candidates) {
    const isDuplicate = deduped.some(
      (existing) =>
        normalizeKey(existing.question) === normalizeKey(q.question) ||
        (tokenSimilarity(existing.question, q.question) >= 0.72 &&
          existing.category === q.category)
    );
    if (!isDuplicate) {
      deduped.push(q);
    }
  }

  return deduped;
}
