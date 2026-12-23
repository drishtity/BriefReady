import type { RequirementCategory } from "./constants";
import type {
  AnalysisResult,
  ChecklistItem,
  ClarificationQuestion,
  QuestionPriority,
} from "./types";

function mapCategoryToGroup(category: RequirementCategory): string {
  switch (category) {
    case "Project Overview and Objective":
    case "Scope and Deliverables":
    case "Features and Functionality":
      return "PROJECT SCOPE";
    case "Design and User Experience":
    case "Target Users":
      return "DESIGN & UX";
    case "Timeline and Deadlines":
      return "TIMELINE";
    case "Ownership and Responsibilities":
    case "Content and Assets":
    case "Dependencies":
      return "OWNERSHIP & DEPENDENCIES";
    case "Budget and Resources":
    case "Technical Constraints":
    case "Non-Functional Requirements":
      return "TECHNICAL & BUDGET";
    case "Acceptance Criteria and Approvals":
      return "FINAL APPROVAL";
    default:
      return "GENERAL";
  }
}

const GROUP_ORDER = [
  "PROJECT SCOPE",
  "TIMELINE",
  "OWNERSHIP & DEPENDENCIES",
  "DESIGN & UX",
  "TECHNICAL & BUDGET",
  "FINAL APPROVAL",
];

function priorityFromCategory(category: RequirementCategory): QuestionPriority {
  if (
    category === "Scope and Deliverables" ||
    category === "Timeline and Deadlines" ||
    category === "Ownership and Responsibilities" ||
    category === "Content and Assets" ||
    category === "Acceptance Criteria and Approvals"
  ) {
    return "CRITICAL";
  }
  if (
    category === "Features and Functionality" ||
    category === "Project Overview and Objective" ||
    category === "Dependencies" ||
    category === "Non-Functional Requirements"
  ) {
    return "IMPORTANT";
  }
  return "OPTIONAL";
}

function toActionTitle(requirement: string): string {
  const cleaned = requirement.trim().replace(/\.$/, "");
  if (/^(confirm|clarify|define|agree|verify|establish|resolve)\b/i.test(cleaned)) {
    return cleaned;
  }
  return `Confirm ${cleaned.charAt(0).toLowerCase()}${cleaned.slice(1)}`;
}

/**
 * Generates an actionable pre-project checklist from unresolved items & conflicts.
 * NEVER auto-marks tasks as completed (`checked: false`).
 * Tasks linked to unanswered/unconfirmed questions are clearly flagged `awaitingClarification`.
 */
export function generateChecklist(
  analysis: Pick<AnalysisResult, "unclear" | "missing"> & {
    conflicts?: AnalysisResult["conflicts"];
  },
  questions: ClarificationQuestion[] = []
): ChecklistItem[] {
  const items: ChecklistItem[] = [];
  const seenText = new Set<string>();

  const questionByItemId = new Map<string, ClarificationQuestion>();
  for (const q of questions) {
    if (q.linkedItemId) {
      questionByItemId.set(q.linkedItemId, q);
    }
  }

  for (const conflict of analysis.conflicts ?? []) {
    const linkedQ = questionByItemId.get(conflict.id);
    const awaiting = linkedQ ? linkedQ.resolutionStatus !== "RESOLVED" : true;
    const title = `Resolve conflict: ${conflict.title}`;
    items.push({
      id: `chk-${conflict.id}`,
      title,
      description: conflict.description,
      text: title,
      group: "PROJECT SCOPE",
      priority: "CRITICAL",
      checked: false,
      awaitingClarification: awaiting,
      relatedRequirement: `Conflict: ${conflict.title}`,
      sourceStatus: "CONFLICT",
      linkedItemId: conflict.id,
      linkedQuestionId: linkedQ?.id,
    });
  }

  const unresolved = [
    ...analysis.unclear.map((u) => ({ ...u, sourceStatus: "UNCLEAR" as const })),
    ...analysis.missing.map((m) => ({ ...m, sourceStatus: "MISSING" as const })),
  ];

  for (const item of unresolved) {
    const title = toActionTitle(item.requirement);
    const key = title.toLowerCase();
    if (seenText.has(key)) continue;
    seenText.add(key);

    const linkedQ = questionByItemId.get(item.id);
    const awaiting = linkedQ ? linkedQ.resolutionStatus !== "RESOLVED" : true;

    items.push({
      id: `chk-${item.id}`,
      title,
      description: item.reason,
      text: title,
      group: mapCategoryToGroup(item.category),
      priority: linkedQ?.priority ?? priorityFromCategory(item.category),
      checked: false, // Never auto-check
      awaitingClarification: awaiting,
      relatedRequirement: item.requirement,
      sourceStatus: item.sourceStatus,
      linkedItemId: item.id,
      linkedQuestionId: linkedQ?.id,
    });
  }

  items.sort((a, b) => {
    const priOrder: Record<QuestionPriority, number> = {
      CRITICAL: 0,
      IMPORTANT: 1,
      OPTIONAL: 2,
    };
    const pDiff = priOrder[a.priority] - priOrder[b.priority];
    if (pDiff !== 0) return pDiff;
    const idxA = GROUP_ORDER.indexOf(a.group);
    const idxB = GROUP_ORDER.indexOf(b.group);
    return (idxA === -1 ? 99 : idxA) - (idxB === -1 ? 99 : idxB);
  });

  return items;
}

export function formatChecklistAsText(items: ChecklistItem[]): string {
  const groups = new Map<string, ChecklistItem[]>();
  for (const item of items) {
    const list = groups.get(item.group) ?? [];
    list.push(item);
    groups.set(item.group, list);
  }

  const lines: string[] = ["Pre-Project Checklist — BriefReady", ""];
  for (const [group, groupItems] of groups) {
    lines.push(group);
    for (const item of groupItems) {
      const waitTag = item.awaitingClarification
        ? " [Awaiting Clarification]"
        : "";
      lines.push(
        `- [${item.checked ? "x" : " "}] (${item.priority}) ${item.title}${waitTag}`
      );
    }
    lines.push("");
  }
  return lines.join("\n").trim();
}
