import type { RequirementCategory } from "./constants";
import type {
  ConfirmedRequirement,
  MissingRequirement,
  UnclearRequirement,
} from "./types";

interface MissingDecisionRule {
  id: string;
  requirement: string;
  category: RequirementCategory;
  reason: string;
  clarification: string;
  /** If true, the original request or extracted items already address this topic. */
  isAddressed: (
    text: string,
    confirmed: ConfirmedRequirement[],
    unclear: UnclearRequirement[]
  ) => boolean;
}

const CONCRETE_DEADLINE_REGEX =
  /\b(?:by\s+(?:\d{1,2}\s+)?(?:jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:t(?:ember)?)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)|within\s+(?:\d+|one|two|three|four|five|six|seven|eight|nine|ten|twelve)\s+(?:day|week|month|year)s?|deadline\s*(?:is|:)?\s*\S+|due\s+(?:on|by)\s+\S+|in\s+\d+\s+(?:day|week|month)s?|20\d{2}-\d{2}-\d{2}|\d{1,2}[/-]\d{1,2}[/-]\d{2,4}|q[1-4]\s+20\d{2}|end of (?:the )?(?:week|month|quarter|year))\b/i;

const VAGUE_TIMELINE_REGEX =
  /\b(?:quickly|fast|as soon as possible|asap|urgent(?:ly)?|soon|right away|deadline|timeline|launch date|complete(?:d)? by)\b/i;

const MISSING_DECISION_RULES: MissingDecisionRule[] = [
  {
    id: "missing-deadline",
    requirement: "Project deadline and milestones",
    category: "Timeline and Deadlines",
    reason:
      "The request does not specify a target completion date or intermediate milestones.",
    clarification:
      "What is the expected project completion date and are there any key milestone dates?",
    isAddressed: (text, confirmed, unclear) =>
      CONCRETE_DEADLINE_REGEX.test(text) ||
      VAGUE_TIMELINE_REGEX.test(text) ||
      confirmed.some((c) => c.category === "Timeline and Deadlines") ||
      unclear.some((u) => u.category === "Timeline and Deadlines"),
  },
  {
    id: "missing-content-ownership",
    requirement: "Website content ownership",
    category: "Content and Assets",
    reason:
      "The request does not state who will write, edit, and supply the copy and text content.",
    clarification:
      "Who will provide the final written content (copywriting), and when will it be ready?",
    isAddressed: (text, confirmed, unclear) => {
      const mentionsUndecided =
        /\b(?:haven'?t decided|not sure|undecided|tbd)[^.!?\n]{0,60}(?:content|copy|text|write)\b/i.test(
          text
        );
      if (mentionsUndecided) return true; // Captured as UNCLEAR instead of silently duplicated
      return (
        /\b(?:i|we|client|you|team|agency|copywriter)\s+(?:will|shall|can|are going to)\s+(?:provide|supply|write|deliver|send|create|handle)\s+(?:the\s+|all\s+)?(?:written\s+)?(?:content|copy|text)\b/i.test(
          text
        ) ||
        /\b(?:content|copy)\s+(?:is\s+|will\s+be\s+)?(?:provided|supplied|written|ready)\b/i.test(
          text
        ) ||
        unclear.some((u) =>
          /\b(?:content|copy)\b/i.test(u.requirement)
        ) ||
        confirmed.some(
          (c) =>
            (c.category === "Content and Assets" ||
              c.category === "Ownership and Responsibilities") &&
            /\b(?:content|copy|text)\b/i.test(c.requirement)
        )
      );
    },
  },
  {
    id: "missing-assets-ownership",
    requirement: "Visual assets and image ownership",
    category: "Content and Assets",
    reason:
      "The request does not clarify who will provide images, photography, icons, or brand assets.",
    clarification:
      "Who will supply the images, photos, and brand assets (or should stock/custom assets be sourced)?",
    isAddressed: (text, confirmed, unclear) => {
      const hasImageOwnership =
        /\b(?:provide|supply|deliver|send|have|include)\b[^.!?\n]{0,40}\b(?:images?|photos?|photography|brand assets?|illustrations?|videos?)\b/i.test(
          text
        );
      if (hasImageOwnership) return true;
      return (
        confirmed.some(
          (c) =>
            /\b(?:image|photo|asset|illustration|video)\b/i.test(c.requirement) &&
            /\b(?:provide|supply|ownership|will|deliver)\b/i.test(
              c.requirement + " " + c.evidence
            )
        ) ||
        unclear.some((u) => /\b(?:image|photo|asset)\b/i.test(u.requirement))
      );
    },
  },
  {
    id: "missing-approval-owner",
    requirement: "Final approval responsibility",
    category: "Acceptance Criteria and Approvals",
    reason:
      "The request does not identify who has authority to review and approve deliverables and final sign-off.",
    clarification:
      "Who will review milestones and provide final sign-off for the completed project?",
    isAddressed: (text, confirmed, unclear) =>
      /\b(?:approv(?:e|al|ed|es)|sign[- ]?off|stakeholder|decision[- ]maker|reviewer)\b/i.test(
        text
      ) ||
      confirmed.some((c) => c.category === "Acceptance Criteria and Approvals") ||
      unclear.some((u) =>
        /\b(?:approv|sign[- ]?off)\b/i.test(u.requirement)
      ),
  },
  {
    id: "missing-acceptance-criteria",
    requirement: "Acceptance criteria and definition of done",
    category: "Acceptance Criteria and Approvals",
    reason:
      "No measurable conditions are defined for when the project is considered complete and ready for handover.",
    clarification:
      "What specific conditions must be satisfied for the project to be considered complete and accepted?",
    isAddressed: (text, confirmed) =>
      /\b(?:acceptance criteria|definition of done|considered complete|launch checklist|qa criteria|testing criteria)\b/i.test(
        text
      ) ||
      confirmed.some((c) =>
        /\b(?:acceptance|definition of done|complete when)\b/i.test(c.requirement)
      ),
  },
  {
    id: "missing-target-audience",
    requirement: "Target audience definition",
    category: "Design and User Experience",
    reason:
      "The request does not define who the primary users or target customers are, which affects messaging, layout, and UX.",
    clarification:
      "Who is the primary target audience for this project, and what main action should they take?",
    isAddressed: (text, confirmed) =>
      /\b(?:target audience|designed for|built for|aimed at|for\s+(?:b2b|b2c|small business|consumers|students|doctors|patients|developers|parents|enterprise|customers|freelancers|agencies))\b/i.test(
        text
      ) || confirmed.some((c) => /\b(?:audience|target user)\b/i.test(c.requirement)),
  },
  {
    id: "missing-budget",
    requirement: "Budget and resource constraints",
    category: "Budget and Resources",
    reason:
      "No budget range or spending limit is stated, making it difficult to recommend the right scope and tooling.",
    clarification:
      "What is the approximate budget range for this project, including any ongoing hosting or third-party tool costs?",
    isAddressed: (text, confirmed, unclear) =>
      /\b(?:\$|£|€|₹|usd|gbp|eur|inr|budget|cost|price|affordable|cheap|funding)\b/i.test(
        text
      ) ||
      confirmed.some((c) => c.category === "Budget and Resources") ||
      unclear.some((u) => u.category === "Budget and Resources"),
  },
  {
    id: "missing-technical-hosting",
    requirement: "Platform, domain, and hosting ownership",
    category: "Technical Constraints",
    reason:
      "The request does not mention preferred platforms, tech stack, domain ownership, or hosting responsibilities.",
    clarification:
      "Do you have an existing domain, hosting setup, or preferred platform (e.g., CMS, framework, or no-code tool)?",
    isAddressed: (text, confirmed) =>
      /\b(?:wordpress|shopify|webflow|next\.?js|react|vue|wix|squarespace|aws|vercel|netlify|hosting|domain|cms|tech stack|platform)\b/i.test(
        text
      ) || confirmed.some((c) => c.category === "Technical Constraints"),
  },
  {
    id: "missing-scope-pages",
    requirement: "Specific pages or deliverables",
    category: "Scope and Deliverables",
    reason:
      "The request does not list which specific pages, screens, or deliverables must be built.",
    clarification:
      "How many pages or screens are required, and what are each of their names and purposes?",
    isAddressed: (text, confirmed) =>
      /\b(?:homepage|home page|about page|contact page|product pages?|landing page|pricing page|blog|portfolio|dashboard|checkout|login|\d+\s+pages?|\d+\s+screens?)\b/i.test(
        text
      ) ||
      confirmed.some(
        (c) =>
          c.category === "Scope and Deliverables" &&
          /\b(?:page|screen|deliverable|section|portal|app)\b/i.test(c.requirement)
      ),
  },
];

/**
 * Identifies critical missing decisions that are genuinely absent from the request.
 * Always sets `evidence: null` — NEVER fabricates source quotations.
 */
export function detectMissingDecisions(
  originalRequest: string,
  confirmed: ConfirmedRequirement[],
  unclear: UnclearRequirement[],
  existingMissing: MissingRequirement[]
): MissingRequirement[] {
  const results: MissingRequirement[] = [];
  const existingMissingText = existingMissing
    .map((m) => `${m.requirement} ${m.clarification}`.toLowerCase())
    .join(" ");

  for (const rule of MISSING_DECISION_RULES) {
    if (rule.isAddressed(originalRequest, confirmed, unclear)) {
      continue;
    }

    // Avoid duplicating a missing decision already returned by the AI model
    const keyTokens = rule.requirement
      .toLowerCase()
      .split(/\s+/)
      .filter((t) => t.length > 4);
    const alreadyCoveredByModel = existingMissing.some((m) => {
      if (m.category !== rule.category) return false;
      const mText = m.requirement.toLowerCase();
      return keyTokens.some((token) => mText.includes(token));
    });

    if (alreadyCoveredByModel) continue;

    // Extra guard for content/assets overlap
    if (
      rule.id === "missing-content-ownership" &&
      /\b(?:content ownership|who supplies content|who writes)\b/i.test(
        existingMissingText
      )
    ) {
      continue;
    }

    results.push({
      id: rule.id,
      requirement: rule.requirement,
      category: rule.category,
      evidence: null,
      reason: rule.reason,
      clarification: rule.clarification,
      status: "MISSING",
    });
  }

  return results;
}
