import type { RequirementCategory } from "../constants";
import { verifyEvidencePhrase } from "../evidence";
import type { RawAnalysisPayload } from "../types";

interface PatternRule {
  pattern: RegExp;
  label: string | ((match: RegExpExecArray) => string);
  category: RequirementCategory;
}

const CONFIRMED_RULES: PatternRule[] = [
  // Project type & deliverables
  {
    pattern: /\be-?commerce website\b/i,
    label: "E-commerce website required",
    category: "Scope and Deliverables",
  },
  {
    pattern: /\bto sell ([^.!?,]{3,40}?)(?:\s+online)?(?:[.!?,]|$)/i,
    label: (m) => `Objective: sell ${m[1].trim()} online`,
    category: "Project Overview and Objective",
  },
  {
    pattern: /\bportfolio website\b/i,
    label: "Portfolio website required",
    category: "Scope and Deliverables",
  },
  {
    pattern: /\bwebsite for our small business\b|\bsmall business website\b/i,
    label: "Small business website required",
    category: "Scope and Deliverables",
  },
  {
    pattern: /\blanding page\b/i,
    label: "Landing page required",
    category: "Scope and Deliverables",
  },
  {
    pattern: /\bmobile app(?:lication)?(?:\s+for\s+(?:both\s+)?iOS\s+and\s+Android)?\b/i,
    label: (m) =>
      /iOS\s+and\s+Android/i.test(m[0])
        ? "Cross-platform mobile app (iOS and Android) required"
        : "Mobile application required",
    category: "Scope and Deliverables",
  },
  {
    pattern: /\bweb app(?:lication)?\b/i,
    label: "Web application required",
    category: "Scope and Deliverables",
  },
  {
    pattern: /\bfor\s+(?:gym members|small business|customers|students|patients|developers|freelancers|agencies)\b/i,
    label: (m) => `Target users: ${m[0].replace(/^for\s+/i, "").trim()}`,
    category: "Target Users",
  },
  {
    pattern: /\bso\s+gym\s+members\s+can\s+[^.!?\n]{5,70}/i,
    label: (m) => `Objective: ${m[0].replace(/^so\s+/i, "").trim()}`,
    category: "Project Overview and Objective",
  },
  {
    pattern: /\bhomepage\b|\bhome page\b/i,
    label: "Homepage required",
    category: "Scope and Deliverables",
  },
  {
    pattern: /\babout(?:\s+us)?\s+page\b/i,
    label: "About page required",
    category: "Scope and Deliverables",
  },
  {
    pattern: /\bcontact(?:\s+us)?\s+page\b/i,
    label: "Contact page required",
    category: "Scope and Deliverables",
  },
  {
    pattern: /\bproduct pages?\b/i,
    label: "Product pages required",
    category: "Scope and Deliverables",
  },
  {
    pattern: /\bpricing page\b/i,
    label: "Pricing page required",
    category: "Scope and Deliverables",
  },
  {
    pattern: /\bblog(?:\s+(?:page|section))?\b/i,
    label: "Blog section required",
    category: "Scope and Deliverables",
  },
  {
    pattern: /\bfaq(?:\s+page)?\b/i,
    label: "FAQ page required",
    category: "Scope and Deliverables",
  },
  {
    pattern: /\bdashboard\b/i,
    label: "Dashboard required",
    category: "Scope and Deliverables",
  },
  {
    pattern: /\b(\d+)\s+pages?\b/i,
    label: (m) => `${m[1]} pages specified`,
    category: "Scope and Deliverables",
  },

  // Features & Functionality
  {
    pattern: /\b(?:shopping\s+)?cart functionality\b|\bshopping cart\b/i,
    label: "Shopping cart functionality required",
    category: "Features and Functionality",
  },
  {
    pattern: /\bpayment integration\b|\bonline payments?\b|\bcheckout with payment integration\b/i,
    label: "Checkout and payment integration required",
    category: "Features and Functionality",
  },
  {
    pattern: /\border history\b|\bview past orders\b/i,
    label: "Order history for past orders required",
    category: "Features and Functionality",
  },
  {
    pattern: /\b(?:create\s+accounts?|user\s+(?:login|authentication|sign[- ]?up|accounts?)|\blogin\b)/i,
    label: "User accounts / login functionality required",
    category: "Features and Functionality",
  },
  {
    pattern: /\bclass\s+booking\s+calendar\b|\bbooking\s+(?:system|feature|calendar)\b/i,
    label: "Class / appointment booking calendar required",
    category: "Features and Functionality",
  },
  {
    pattern: /\btrack\s+workouts\b/i,
    label: "Workout tracking feature required",
    category: "Features and Functionality",
  },
  {
    pattern: /\bpush\s+notifications?\b/i,
    label: "Push notifications required",
    category: "Features and Functionality",
  },
  {
    pattern: /\bcontact form\b/i,
    label: "Contact form required",
    category: "Features and Functionality",
  },
  {
    pattern: /\bsearch\s+(?:functionality|bar|feature)\b/i,
    label: "Search functionality required",
    category: "Features and Functionality",
  },
  {
    pattern: /\badmin panel\b/i,
    label: "Admin panel required",
    category: "Features and Functionality",
  },
  {
    pattern: /\bnewsletter(?:\s+sign[- ]?up)?\b/i,
    label: "Newsletter sign-up required",
    category: "Features and Functionality",
  },

  // Timelines (concrete only — never "quickly" or "ASAP")
  {
    pattern:
      /\b(?:complete(?:d)?|finish(?:ed)?|launch(?:ed)?|deliver(?:ed)?|due)\s+(?:the\s+project\s+)?by\s+(?:\d{1,2}\s+(?:january|february|march|april|may|june|july|august|september|october|november|december|jan|feb|mar|apr|jun|jul|aug|sep|sept|oct|nov|dec)(?:\s+\d{4})?|(?:january|february|march|april|may|june|july|august|september|october|november|december)\s+\d{1,2}(?:,?\s+\d{4})?|\d{4}-\d{2}-\d{2}|\d{1,2}[/-]\d{1,2}[/-]\d{2,4})\b/i,
    label: (m) => `Explicit completion deadline: ${m[0].replace(/^.*?\bby\s+/i, "")}`,
    category: "Timeline and Deadlines",
  },
  {
    pattern:
      /\b(?:complete(?:d)?(?:\s+it)?\s+|launch\s+)?within\s+(?:\d+|one|two|three|four|five|six|seven|eight|nine|ten|twelve)\s+(?:day|week|month|year)s?\b/i,
    label: (m) => {
      const span = m[0].replace(/^.*?within\s+/i, "");
      return `Target timeline: within ${span}`;
    },
    category: "Timeline and Deadlines",
  },

  // Ownership & Assets
  {
    pattern:
      /\b(?:i|we)\s+will\s+provide\s+(?:the\s+|our\s+|all\s+)?(?:company\s+|brand\s+)?logo(?:\s+and\s+colou?r\s+palette)?\b/i,
    label: (m) =>
      /colou?r\s+palette/i.test(m[0])
        ? "Client will provide brand logo and colour palette"
        : "Client will provide the company logo",
    category: "Content and Assets",
  },
  {
    pattern:
      /\b(?:i|we)\s+will\s+provide\s+(?:the\s+|all\s+)?product\s+images?(?:\s+and\s+descriptions?)?\b/i,
    label: (m) =>
      /descriptions?/i.test(m[0])
        ? "Client will provide product images and descriptions"
        : "Client will provide product images",
    category: "Content and Assets",
  },
  {
    pattern:
      /\b(?:i|we)\s+will\s+provide\s+(?:the\s+|all\s+)?(?:written\s+)?(?:content|copy|text)\b/i,
    label: "Client will provide written content",
    category: "Content and Assets",
  },
  {
    pattern:
      /\b(?:i|we)\s+will\s+provide\s+(?:the\s+|all\s+)?(?:images?|photos?|photography|brand assets?|videos?)\b/i,
    label: (m) => `Client will provide ${m[0].replace(/^.*?provide\s+/i, "")}`,
    category: "Content and Assets",
  },
  {
    pattern:
      /\b(?:our\s+)?([a-z][a-z\s]{1,28})\s+will\s+(?:approve|sign[- ]?off(?:\s+on)?)(?:\s+(?:the\s+)?[a-z\s]{2,20})?/i,
    label: (m) => `Approval owner stated: ${m[0].trim()}`,
    category: "Acceptance Criteria and Approvals",
  },

  // Budget (explicit numeric only)
  {
    pattern:
      /\bbudget\s+(?:of|is|:)?\s*(?:\$|£|€|₹|usd|gbp|eur|inr)\s*[\d,]+(?:\s*(?:k|m))?(?:\s*[-–to]+\s*(?:\$|£|€|₹)?\s*[\d,]+(?:\s*(?:k|m))?)?\b/i,
    label: (m) => `Explicit budget stated (${m[0].trim()})`,
    category: "Budget and Resources",
  },
  {
    pattern: /(?:\$|£|€|₹)\s*[\d,]+(?:\s*(?:k|m))?\s+budget\b/i,
    label: (m) => `Explicit budget stated (${m[0].trim()})`,
    category: "Budget and Resources",
  },

  // Technical Constraints
  {
    pattern:
      /\b(?:completely\s+)?static\s+(?:website|site)(?:\s+with\s+no\s+backend(?:\s+or\s+database)?)?\b/i,
    label: "Constraint: static website without backend/database requested",
    category: "Technical Constraints",
  },
  {
    pattern:
      /\b(?:built (?:with|in|using)|using|hosted on|deploy(?:ed)? on)\s+(?:wordpress|shopify|webflow|next\.?js|react|vue|wix|squarespace|aws|vercel|netlify|stripe|tailwind(?:\s+css)?)\b/i,
    label: (m) => `Technical constraint stated: ${m[0].trim()}`,
    category: "Technical Constraints",
  },
];

/**
 * Deterministic, rule-based analyzer used ONLY when the user explicitly selects
 * "Deterministic Demo Mode" (or when no AI API key is configured on the server).
 *
 * NOT AI-GENERATED. Never invents deliverables or evidence.
 * All results pass through the exact same Zod, evidence verification, ambiguity,
 * conflict, and missing-decision pipeline as AI results.
 */
export function runDeterministicDemoAnalysis(
  originalRequest: string
): RawAnalysisPayload {
  const confirmed: RawAnalysisPayload["confirmed"] = [];
  const unclear: RawAnalysisPayload["unclear"] = [];
  const missing: RawAnalysisPayload["missing"] = [];

  let counter = 1;
  for (const rule of CONFIRMED_RULES) {
    const match = rule.pattern.exec(originalRequest);
    if (!match || match.index === undefined) continue;

    // Avoid duplicating logo / product image with generic image rule
    if (
      rule.category === "Content and Assets" &&
      confirmed.some(
        (c) =>
          c.category === "Content and Assets" &&
          c.evidence.toLowerCase().includes(match[0].toLowerCase().slice(0, 12))
      )
    ) {
      continue;
    }

    const verified = verifyEvidencePhrase(originalRequest, match[0], match.index);
    if (!verified) continue;

    const requirement =
      typeof rule.label === "function" ? rule.label(match) : rule.label;

    confirmed.push({
      id: `c-demo-${counter++}`,
      requirement,
      category: rule.category,
      evidence: verified.exactQuote,
      status: "CONFIRMED",
    });
  }

  // Catch explicit undecided / not finalized statements
  const undecidedRegex =
    /\b(?:haven'?t decided|have not finalized|not finalized|not sure|undecided)\b[^.!?\n]{3,110}/gi;
  let undecidedMatch: RegExpExecArray | null;
  let uCount = 1;
  while ((undecidedMatch = undecidedRegex.exec(originalRequest)) !== null) {
    const verified = verifyEvidencePhrase(
      originalRequest,
      undecidedMatch[0],
      undecidedMatch.index
    );
    if (!verified) continue;

    const lower = verified.exactQuote.toLowerCase();
    const isContent = /\b(?:content|copy|text|write|images?|photos?|logo|assets?)\b/.test(
      lower
    );
    const isTech = /\b(?:payment gateway|gateway|offline mode|backend|hosting|api)\b/.test(
      lower
    );

    unclear.push({
      id: `u-demo-${uCount++}`,
      requirement: isContent
        ? "Content or asset ownership is undecided"
        : isTech
          ? "Technical dependency or feature decision not finalized"
          : "Explicitly undecided requirement",
      category: isContent
        ? "Ownership and Responsibilities"
        : isTech
          ? "Technical Constraints"
          : "Scope and Deliverables",
      evidence: verified.exactQuote,
      reason:
        "The request explicitly states that this decision has not yet been finalised.",
      clarification: isContent
        ? "Who will be responsible for writing and supplying the content, and by when?"
        : "What decision should be confirmed here before development begins?",
      status: "UNCLEAR",
    });
  }

  return { confirmed, unclear, missing, conflicts: [] };
}
