import type { RequirementCategory } from "./constants";
import type { ConfirmedRequirement, UnclearRequirement } from "./types";
import { verifyEvidencePhrase } from "./evidence";

interface AmbiguityRule {
  id: string;
  pattern: RegExp;
  label: string;
  category: RequirementCategory;
  reason: string;
  clarification: string;
  /** If this regex matches the local clause around the hit, skip flagging as vague. */
  concreteContextBypass?: RegExp;
}

const AMBIGUITY_RULES: AmbiguityRule[] = [
  {
    id: "modern",
    pattern: /\bmodern(?:\s+(?:website|site|design|look|ui|interface|app|layout|feel|style))?\b/gi,
    label: "Modern design expectation is undefined",
    category: "Design and User Experience",
    reason:
      '"Modern" is subjective and does not specify a concrete visual direction, layout style, colour palette, or reference sites.',
    clarification:
      "What specific design style, brand guidelines, or 2–3 reference websites represent the look you want?",
    concreteContextBypass:
      /\b(?:like|such as|matching|following|brand guide|design system|figma|inspired by)\b/i,
  },
  {
    id: "attractive",
    pattern: /\b(?:attractive|beautiful|stunning|gorgeous|eye-catching|cool|nice-looking|visually appealing|sleek|clean look)\b/gi,
    label: "Visual quality expectation is subjective",
    category: "Design and User Experience",
    reason:
      "Subjective appearance terms do not provide measurable design expectations or approval criteria.",
    clarification:
      "Which visual references, brand colours, typography, or layout preferences should guide the design?",
    concreteContextBypass: /\b(?:figma|brand guide|design system|hex|#|pantone)\b/i,
  },
  {
    id: "professional",
    pattern: /\b(?:look|feel|be|very|more)?\s*professional(?:\s+(?:website|design|look|appearance|site|feel))?\b/gi,
    label: '"Professional" appearance is not defined',
    category: "Design and User Experience",
    reason:
      '"Professional" varies widely by industry and brand tone; no concrete style, tone, or reference examples are specified.',
    clarification:
      "What tone and visual cues convey professionalism for your audience (e.g., minimalist, corporate, editorial, or reference sites)?",
    concreteContextBypass: /\b(?:brand guide|design system|figma|following|matching)\b/i,
  },
  {
    id: "simple",
    pattern: /\b(?:simple|minimal|minimalist|basic|lightweight)\b/gi,
    label: "Simplicity scope is undefined",
    category: "Scope and Deliverables",
    reason:
      '"Simple" or "basic" can mean very different things in terms of page count, interactivity, and custom functionality.',
    clarification:
      "Which exact pages, features, and interactions should be included—and which can be left out?",
    concreteContextBypass: /\b(?:only\s+\d+|single[- ]page|1\s+page|static\s+html)\b/i,
  },
  {
    id: "quickly",
    pattern: /\b(?:quickly|fast|as soon as possible|asap|urgent(?:ly)?|soon|right away|in no time|promptly|speedily)\b/gi,
    label: "Delivery timeline is ambiguous",
    category: "Timeline and Deadlines",
    reason:
      "Urgency language does not establish a concrete deadline, target launch date, or milestone schedule.",
    clarification:
      "What is the exact target completion date or launch deadline for this project?",
    concreteContextBypass:
      /\b(?:\d{1,2}\s+(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)|(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)\s+\d{1,2}|20\d{2}-\d{2}-\d{2}|by\s+\d+)\b/i,
  },
  {
    id: "user-friendly",
    pattern: /\b(?:user[- ]friendly|easy to use|intuitive|seamless|smooth experience)\b/gi,
    label: "Usability expectation is not measurable",
    category: "Design and User Experience",
    reason:
      '"User-friendly" and "easy to use" do not specify target user flows, accessibility standards, or device expectations.',
    clarification:
      "Who are the primary users, which key tasks must be effortless, and are there specific accessibility targets (e.g., WCAG AA)?",
    concreteContextBypass: /\b(?:wcag|aria|screen reader|keyboard)\b/i,
  },
  {
    id: "high-quality",
    pattern: /\b(?:high[- ]quality|top[- ]notch|best[- ]in[- ]class|world[- ]class|premium|excellent|perfect)\b/gi,
    label: "Quality benchmark is undefined",
    category: "Acceptance Criteria and Approvals",
    reason:
      "Absolute quality terms cannot be objectively verified without measurable standards or acceptance criteria.",
    clarification:
      "What concrete quality standards or acceptance checks (e.g., performance score, browser support, QA review) must be met?",
    concreteContextBypass: /\b(?:lighthouse|wcag|sla|99\.9|score of \d+)\b/i,
  },
  {
    id: "affordable",
    pattern: /\b(?:affordable|cheap|budget[- ]friendly|cost[- ]effective|reasonable price|low cost)\b/gi,
    label: "Budget range is undefined",
    category: "Budget and Resources",
    reason:
      "Relative pricing terms do not specify an actual budget range or spending limit.",
    clarification:
      "What is your target budget range or maximum budget allocated for this project?",
    concreteContextBypass: /\b(?:\$|£|€|usd|gbp|eur|inr|₹)\s*\d|\d+\s*(?:dollars|pounds|euros|rupees|k\b)/i,
  },
  {
    id: "scalable",
    pattern: /\b(?:scalable|future[- ]proof|enterprise[- ]grade|robust|flexible)\b/gi,
    label: "Scalability target is undefined",
    category: "Technical Constraints",
    reason:
      "Without expected traffic, data volume, or growth targets, technical scalability requirements cannot be sized accurately.",
    clarification:
      "What expected user traffic, data volume, or future expansion plans should the architecture support?",
    concreteContextBypass: /\b(?:\d[\d,]*\s*(?:users|requests|visitors|rpm|rps|orders))\b/i,
  },
  {
    id: "contact-way",
    pattern: /\ba way for (?:customers|users|visitors|clients|people) to contact us\b/gi,
    label: "Contact mechanism is unspecified",
    category: "Features and Functionality",
    reason:
      "Requesting a way to contact the business does not specify whether this means a form, email link, live chat, booking tool, or CRM integration.",
    clarification:
      "What contact method do you need (e.g., contact form with email notifications, phone/WhatsApp link, or calendar booking), and where should submissions go?",
  },
  {
    id: "open-ended-scope",
    pattern: /\b(?:do everything necessary|whatever it takes|you (?:can )?decide everything|handle everything|everything needed|etc\.?|and more|and so on)\b/gi,
    label: "Project boundaries are left open-ended",
    category: "Scope and Deliverables",
    reason:
      "Open-ended delegation leaves scope undefined and creates high risk of misaligned assumptions during delivery.",
    clarification:
      "Can you confirm the exact deliverables and boundaries so nothing is assumed or unexpectedly left out?",
  },
  {
    id: "undecided-content",
    pattern: /\b(?:haven'?t decided|not sure|undecided|tbd|to be decided)[^.!?\n]{0,80}(?:content|copy|text|images|photos|logo|assets)/gi,
    label: "Content or asset ownership is unresolved",
    category: "Ownership and Responsibilities",
    reason:
      "The request explicitly leaves responsibility for content or assets undecided, which can block design and launch schedules.",
    clarification:
      "Who will be responsible for writing and supplying the website copy and assets, and by when will they be ready?",
  },
];

/**
 * Returns the local sentence or clause around a match index for contextual evaluation.
 */
function getLocalClause(text: string, start: number, end: number): string {
  const before = text.slice(Math.max(0, start - 60), start);
  const after = text.slice(end, Math.min(text.length, end + 80));
  const sentenceStart = Math.max(
    before.lastIndexOf("."),
    before.lastIndexOf("!"),
    before.lastIndexOf("?"),
    before.lastIndexOf("\n")
  );
  const clauseBefore = sentenceStart >= 0 ? before.slice(sentenceStart + 1) : before;

  const afterBreakMatch = /[.!?\n]/.exec(after);
  const clauseAfter =
    afterBreakMatch && afterBreakMatch.index !== undefined
      ? after.slice(0, afterBreakMatch.index)
      : after;

  return `${clauseBefore}${text.slice(start, end)}${clauseAfter}`.trim();
}

/**
 * Runs contextual deterministic ambiguity checks on the original request.
 * Avoids flagging terms inside concrete quantified contexts or duplicating existing unclear flags.
 */
export function runDeterministicAmbiguityChecks(
  originalRequest: string,
  existingUnclear: UnclearRequirement[],
  existingConfirmed: ConfirmedRequirement[]
): {
  addedUnclear: UnclearRequirement[];
  demotedConfirmedIds: Set<string>;
} {
  const addedUnclear: UnclearRequirement[] = [];
  const demotedConfirmedIds = new Set<string>();
  const lowerExistingEvidence = existingUnclear.map((u) => u.evidence.toLowerCase());

  for (const rule of AMBIGUITY_RULES) {
    rule.pattern.lastIndex = 0;
    const match = rule.pattern.exec(originalRequest);
    if (!match || match.index === undefined) continue;

    const rawPhrase = match[0].trim();
    const matchStart = match.index + match[0].indexOf(rawPhrase);
    const matchEnd = matchStart + rawPhrase.length;

    const localClause = getLocalClause(originalRequest, matchStart, matchEnd);

    // Skip literal negations like "not modern" only when explaining exclusions (rare),
    // and skip if local context explicitly supplies concrete measurable definitions.
    if (rule.concreteContextBypass && rule.concreteContextBypass.test(localClause)) {
      continue;
    }

    // Check if an existing unclear item already covers this phrase or overlaps it heavily
    const alreadyCovered = lowerExistingEvidence.some(
      (ev) =>
        ev.includes(rawPhrase.toLowerCase()) ||
        rawPhrase.toLowerCase().includes(ev) ||
        existingUnclear.some(
          (u) =>
            u.evidence.toLowerCase() === ev &&
            u.category === rule.category &&
            ev.length > 0 &&
            Math.abs((u.sourceStart ?? -999) - matchStart) < 20
        )
    );

    // Check if the phrase was mistakenly placed in CONFIRMED
    for (const c of existingConfirmed) {
      const evLower = c.evidence.toLowerCase();
      const phraseLower = rawPhrase.toLowerCase();
      // Only demote if the confirmed item's sole substance is this vague phrase
      const isSolelyVague =
        evLower === phraseLower ||
        (c.requirement.toLowerCase().includes(rule.id.replace("-", " ")) &&
          evLower.includes(phraseLower) &&
          evLower.length <= phraseLower.length + 18);
      if (isSolelyVague) {
        demotedConfirmedIds.add(c.id);
      }
    }

    if (alreadyCovered) continue;

    const verified = verifyEvidencePhrase(originalRequest, rawPhrase, matchStart);
    if (!verified) continue;

    addedUnclear.push({
      id: `unclear-det-${rule.id}`,
      requirement: rule.label,
      category: rule.category,
      evidence: verified.exactQuote,
      reason: rule.reason,
      clarification: rule.clarification,
      status: "UNCLEAR",
      sourceStart: verified.start,
      sourceEnd: verified.end,
    });
  }

  return { addedUnclear, demotedConfirmedIds };
}
