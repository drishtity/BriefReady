import { NOT_SPECIFIED_LABEL, type RequirementCategory } from "./constants";
import type {
  AnalysisResult,
  BriefSection,
  ClarificationQuestion,
  ConfirmedRequirement,
  ProjectBrief,
} from "./types";

function formatBullets(items: ConfirmedRequirement[]): string {
  return items.map((item) => `- ${item.requirement}`).join("\n");
}

function formatClarifiedBullets(questions: ClarificationQuestion[]): string {
  return questions
    .map(
      (q) =>
        `- [Confirmed via Clarification] ${q.relatedRequirement}: ${q.answer.trim()}`
    )
    .join("\n");
}

function confirmedByCategories(
  confirmed: ConfirmedRequirement[],
  categories: RequirementCategory[]
): ConfirmedRequirement[] {
  return confirmed.filter((item) => categories.includes(item.category));
}

function resolvedByCategories(
  questions: ClarificationQuestion[],
  categories: RequirementCategory[]
): ClarificationQuestion[] {
  return questions.filter(
    (q) =>
      q.resolutionStatus === "RESOLVED" &&
      q.answer.trim().length > 0 &&
      categories.includes(q.category)
  );
}

function buildSection(
  id: string,
  title: string,
  confirmedItems: ConfirmedRequirement[],
  resolvedQuestions: ClarificationQuestion[] = [],
  removable = false
): BriefSection {
  const parts: string[] = [];
  if (confirmedItems.length > 0) {
    parts.push(formatBullets(confirmedItems));
  }
  if (resolvedQuestions.length > 0) {
    parts.push(formatClarifiedBullets(resolvedQuestions));
  }

  if (parts.length === 0) {
    return {
      id,
      title,
      content: NOT_SPECIFIED_LABEL,
      isConfirmedOnly: true,
      hasConfirmedFacts: false,
      hasClarifiedFacts: false,
      removable,
    };
  }

  return {
    id,
    title,
    content: parts.join("\n"),
    isConfirmedOnly: true,
    hasConfirmedFacts: confirmedItems.length > 0,
    hasClarifiedFacts: resolvedQuestions.length > 0,
    removable,
  };
}

/**
 * Generates a structured 14-section Project Brief strictly from verified CONFIRMED facts
 * and explicitly confirmed client clarification answers (kept clearly distinguishable).
 * Unavailable details ALWAYS read: "Not specified in the original client request."
 */
export function generateProjectBrief(
  analysis: AnalysisResult,
  questions: ClarificationQuestion[] = []
): ProjectBrief {
  const { confirmed, unclear, missing, conflicts } = analysis;

  const resolvedMap = new Map<string, ClarificationQuestion>();
  for (const q of questions) {
    if (
      q.resolutionStatus === "RESOLVED" &&
      q.answer.trim().length > 0 &&
      q.linkedItemId
    ) {
      resolvedMap.set(q.linkedItemId, q);
    }
  }

  const scopeItems = confirmedByCategories(confirmed, ["Scope and Deliverables"]);
  const objectiveItems = confirmed.filter(
    (item) =>
      item.category === "Project Overview and Objective" ||
      /\b(?:objective|goal|purpose|sell|showcase|portfolio)\b/i.test(
        item.requirement
      )
  );
  const functionalItems = confirmedByCategories(confirmed, [
    "Features and Functionality",
  ]);
  const nfrItems = confirmedByCategories(confirmed, [
    "Non-Functional Requirements",
  ]);
  const targetUserItems = confirmedByCategories(confirmed, ["Target Users"]);
  const designItems = confirmedByCategories(confirmed, [
    "Design and User Experience",
  ]);
  const techItems = confirmedByCategories(confirmed, ["Technical Constraints"]);
  const timelineItems = confirmedByCategories(confirmed, [
    "Timeline and Deadlines",
  ]);
  const dependencyItems = confirmedByCategories(confirmed, [
    "Dependencies",
    "Ownership and Responsibilities",
    "Content and Assets",
  ]);
  const constraintItems = confirmedByCategories(confirmed, [
    "Budget and Resources",
    "Acceptance Criteria and Approvals",
  ]);

  const overviewLines: string[] = [];
  if (scopeItems.length > 0) {
    overviewLines.push(
      `Structured project brief drafted strictly from verified requirements in the client request:\n${formatBullets(scopeItems)}`
    );
  } else {
    overviewLines.push(NOT_SPECIFIED_LABEL);
  }

  // Problem statement is only populated if explicitly stated; never fabricated
  const problemItems = confirmed.filter((c) =>
    /\b(?:problem|challenge|pain point|issue|struggle|replace legacy)\b/i.test(
      `${c.requirement} ${c.evidence}`
    )
  );

  // Outstanding decisions: exclude items whose clarification question is explicitly RESOLVED
  const outstandingLines: string[] = [];
  for (const c of conflicts ?? []) {
    if (resolvedMap.has(c.id)) continue;
    outstandingLines.push(
      `- [CONFLICT] ${c.title}: "${c.evidenceA}" vs "${c.evidenceB}" — Awaiting resolution.`
    );
  }
  for (const u of unclear) {
    if (resolvedMap.has(u.id)) continue;
    outstandingLines.push(
      `- [UNCLEAR] ${u.requirement} (${u.category}) — ${NOT_SPECIFIED_LABEL}`
    );
  }
  for (const m of missing) {
    if (resolvedMap.has(m.id)) continue;
    outstandingLines.push(
      `- [MISSING] ${m.requirement} (${m.category}) — ${NOT_SPECIFIED_LABEL}`
    );
  }

  // Clarification summary (distinguishes answered/confirmed from pending)
  const resolvedCount = questions.filter(
    (q) => q.resolutionStatus === "RESOLVED"
  ).length;
  const answeredPendingCount = questions.filter(
    (q) => q.resolutionStatus === "ANSWERED_UNCONFIRMED"
  ).length;
  const unansweredCount = questions.filter(
    (q) => q.resolutionStatus === "UNANSWERED"
  ).length;

  const summaryLines: string[] = [
    `Clarification Status: ${resolvedCount} resolved, ${answeredPendingCount} answered (awaiting confirmation), ${unansweredCount} unanswered.`,
  ];
  const resolvedList = questions.filter(
    (q) => q.resolutionStatus === "RESOLVED" && q.answer.trim().length > 0
  );
  if (resolvedList.length > 0) {
    summaryLines.push("");
    summaryLines.push("Confirmed Client Clarifications:");
    for (const q of resolvedList) {
      summaryLines.push(`- ${q.question}\n  Answer: ${q.answer.trim()}`);
    }
  }

  const sections: BriefSection[] = [
    {
      id: "overview",
      title: "1. Project Overview",
      content: overviewLines.join("\n"),
      isConfirmedOnly: true,
      hasConfirmedFacts: scopeItems.length > 0,
      removable: false,
    },
    buildSection("problem", "2. Problem Statement", problemItems, [], true),
    buildSection(
      "objective",
      "3. Project Objective",
      objectiveItems,
      resolvedByCategories(questions, ["Project Overview and Objective"]),
      false
    ),
    buildSection(
      "scope",
      "4. Scope and Deliverables",
      scopeItems,
      resolvedByCategories(questions, ["Scope and Deliverables"]),
      false
    ),
    buildSection(
      "functional",
      "5. Functional Requirements",
      functionalItems,
      resolvedByCategories(questions, ["Features and Functionality"]),
      false
    ),
    buildSection(
      "non-functional",
      "6. Non-Functional Requirements",
      nfrItems,
      resolvedByCategories(questions, ["Non-Functional Requirements"]),
      true
    ),
    buildSection(
      "target-users",
      "7. Target Users",
      targetUserItems,
      resolvedByCategories(questions, ["Target Users"]),
      true
    ),
    buildSection(
      "design",
      "8. Design Requirements",
      designItems,
      resolvedByCategories(questions, ["Design and User Experience"]),
      true
    ),
    buildSection(
      "technical",
      "9. Technical Requirements",
      techItems,
      resolvedByCategories(questions, ["Technical Constraints"]),
      true
    ),
    buildSection(
      "timeline",
      "10. Timeline",
      timelineItems,
      resolvedByCategories(questions, ["Timeline and Deadlines"]),
      false
    ),
    buildSection(
      "dependencies",
      "11. Dependencies",
      dependencyItems,
      resolvedByCategories(questions, [
        "Dependencies",
        "Ownership and Responsibilities",
        "Content and Assets",
      ]),
      true
    ),
    buildSection(
      "constraints",
      "12. Constraints",
      constraintItems,
      resolvedByCategories(questions, [
        "Budget and Resources",
        "Acceptance Criteria and Approvals",
      ]),
      true
    ),
    {
      id: "outstanding-decisions",
      title: "13. Outstanding Decisions",
      content:
        outstandingLines.length > 0
          ? outstandingLines.join("\n")
          : "All flagged decisions have been resolved via client clarification.",
      isConfirmedOnly: false,
      hasConfirmedFacts: false,
      removable: false,
    },
    {
      id: "clarification-summary",
      title: "14. Clarification Summary",
      content: summaryLines.join("\n"),
      isConfirmedOnly: false,
      hasConfirmedFacts: resolvedCount > 0,
      hasClarifiedFacts: resolvedCount > 0,
      removable: false,
    },
  ];

  const primaryScope = scopeItems[0]?.requirement;
  const title = primaryScope
    ? `Project Brief — ${primaryScope}`
    : "Project Brief (Draft — Pending Clarification)";

  return {
    title,
    generatedAt: new Date().toISOString(),
    source: analysis.source,
    provider: analysis.provider,
    model: analysis.model,
    sections,
  };
}

export function formatBriefAsText(brief: ProjectBrief): string {
  const header = [
    brief.title,
    "Generated by BriefReady · Team CodeX",
    "Status: Draft for review (not an approved contract)",
    brief.source === "deterministic-demo"
      ? "Analysis Source: Deterministic Demo Mode (NOT AI-GENERATED)"
      : `Analysis Source: ${brief.provider}${brief.model ? ` (${brief.model})` : ""} with verbatim evidence verification`,
    "",
  ];

  const body = brief.sections.flatMap((section) => [
    `## ${section.title}`,
    section.content.trim() || NOT_SPECIFIED_LABEL,
    "",
  ]);

  return [...header, ...body].join("\n").trim();
}

export function formatSectionAsText(section: BriefSection): string {
  return `## ${section.title}\n${section.content.trim() || NOT_SPECIFIED_LABEL}`;
}
