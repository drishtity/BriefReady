import { describe, expect, it } from "vitest";
import {
  deduplicateConfirmed,
  deduplicateUnclear,
  verifyEvidencePhrase,
} from "@/lib/evidence";
import { runDeterministicAmbiguityChecks } from "@/lib/ambiguity";
import { AnalyzeRequestSchema, RawAnalysisPayloadSchema } from "@/lib/schemas";

describe("Input validation schema", () => {
  it("rejects empty and whitespace-only requests (TEST 6)", () => {
    expect(AnalyzeRequestSchema.safeParse({ request: "" }).success).toBe(false);
    expect(
      AnalyzeRequestSchema.safeParse({ request: "   \n\t   " }).success
    ).toBe(false);
  });

  it("rejects extremely short requests", () => {
    const res = AnalyzeRequestSchema.safeParse({ request: "hi" });
    expect(res.success).toBe(false);
  });

  it("rejects extremely long requests over 12,000 chars", () => {
    const res = AnalyzeRequestSchema.safeParse({ request: "a".repeat(12001) });
    expect(res.success).toBe(false);
  });

  it("accepts valid requests and defaults mode to ai", () => {
    const res = AnalyzeRequestSchema.safeParse({
      request: "Build a website with a homepage and contact page.",
    });
    expect(res.success).toBe(true);
    if (res.success) {
      expect(res.data.mode).toBe("ai");
    }
  });
});

describe("Raw AI payload Zod schema", () => {
  it("rejects invalid status values", () => {
    const bad = {
      confirmed: [
        {
          requirement: "Homepage",
          category: "Scope and Deliverables",
          evidence: "homepage",
          status: "ASSUMED",
        },
      ],
      unclear: [],
      missing: [],
    };
    expect(RawAnalysisPayloadSchema.safeParse(bad).success).toBe(false);
  });

  it("rejects invalid category names", () => {
    const bad = {
      confirmed: [
        {
          requirement: "Homepage",
          category: "Random Category",
          evidence: "homepage",
          status: "CONFIRMED",
        },
      ],
      unclear: [],
      missing: [],
    };
    expect(RawAnalysisPayloadSchema.safeParse(bad).success).toBe(false);
  });
});

describe("Evidence verification (TEST 8)", () => {
  const source =
    "We need a Modern Website with a Contact Page and fast delivery.";

  it("matches exact verbatim phrase and preserves source casing", () => {
    const match = verifyEvidencePhrase(source, "contact page");
    expect(match).not.toBeNull();
    expect(match?.exactQuote).toBe("Contact Page");
    expect(source.slice(match!.start, match!.end)).toBe("Contact Page");
  });

  it("strips wrapping quotation marks safely", () => {
    const match = verifyEvidencePhrase(source, '"Modern Website"');
    expect(match?.exactQuote).toBe("Modern Website");
  });

  it("rejects fabricated or paraphrased quotes", () => {
    expect(verifyEvidencePhrase(source, "about page")).toBeNull();
    expect(
      verifyEvidencePhrase(source, "We want a clean contact form")
    ).toBeNull();
  });

  it("rejects ellipsis-stitched quotes", () => {
    expect(
      verifyEvidencePhrase(source, "Modern Website ... fast delivery")
    ).toBeNull();
  });
});

describe("Deduplication", () => {
  it("removes duplicate confirmed items", () => {
    const deduped = deduplicateConfirmed([
      {
        id: "1",
        requirement: "Contact page required",
        category: "Scope and Deliverables",
        evidence: "contact page",
        status: "CONFIRMED",
      },
      {
        id: "2",
        requirement: "Contact page is required",
        category: "Scope and Deliverables",
        evidence: "contact page",
        status: "CONFIRMED",
      },
    ]);
    expect(deduped).toHaveLength(1);
  });

  it("removes duplicate unclear items with matching evidence & category", () => {
    const deduped = deduplicateUnclear([
      {
        id: "u1",
        requirement: "Modern design unclear",
        category: "Design and User Experience",
        evidence: "modern website",
        reason: "No visual style specified.",
        clarification: "What style?",
        status: "UNCLEAR",
      },
      {
        id: "u2",
        requirement: "Design style is undefined",
        category: "Design and User Experience",
        evidence: "modern website",
        reason: "Subjective term.",
        clarification: "Any references?",
        status: "UNCLEAR",
      },
    ]);
    expect(deduped).toHaveLength(1);
  });
});

describe("Contextual deterministic ambiguity checks", () => {
  it("flags vague terms like modern, attractive, and quickly", () => {
    const text = "Build a modern and attractive website quickly.";
    const { addedUnclear } = runDeterministicAmbiguityChecks(text, [], []);
    const quotes = addedUnclear.map((u) => u.evidence.toLowerCase());
    expect(quotes.some((q) => q.includes("modern"))).toBe(true);
    expect(quotes.some((q) => q.includes("attractive"))).toBe(true);
    expect(quotes.some((q) => q.includes("quickly"))).toBe(true);
  });

  it("skips vague term when concrete design system / reference context is given", () => {
    const text =
      "Build a modern website matching our Figma design system and brand guide.";
    const { addedUnclear } = runDeterministicAmbiguityChecks(text, [], []);
    expect(addedUnclear.some((u) => u.id === "unclear-det-modern")).toBe(false);
  });

  it("demotes vague word mistakenly labelled CONFIRMED", () => {
    const text = "We want a modern website.";
    const { demotedConfirmedIds } = runDeterministicAmbiguityChecks(text, [], [
      {
        id: "bad-c1",
        requirement: "Modern website",
        category: "Design and User Experience",
        evidence: "modern website",
        status: "CONFIRMED",
      },
    ]);
    expect(demotedConfirmedIds.has("bad-c1")).toBe(true);
  });
});
