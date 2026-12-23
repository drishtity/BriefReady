import { describe, expect, it } from "vitest";
import { formatBriefAsText, generateProjectBrief } from "@/lib/brief-generator";
import {
  formatChecklistAsText,
  generateChecklist,
} from "@/lib/checklist-generator";
import { NOT_SPECIFIED_LABEL } from "@/lib/constants";
import { executeAnalysisPipeline } from "@/lib/pipeline";
import { generateClarificationQuestions } from "@/lib/questions";

describe("Clarification workflow, 14-section Brief safety, and Checklist", () => {
  it("uses CRITICAL / IMPORTANT / OPTIONAL priorities and orders conflicts first", async () => {
    const analysis = await executeAnalysisPipeline({
      request:
        "Build a completely static website with no backend. Customers must be able to create accounts and view order history.",
      mode: "demo",
    });

    const questions = generateClarificationQuestions(analysis);
    expect(questions.length).toBeGreaterThan(0);
    expect(questions[0].priority).toBe("CRITICAL");
    expect(questions[0].sourceStatus).toBe("CONFLICT");
    expect(questions[0].resolutionStatus).toBe("UNANSWERED");
    expect(
      questions.every((q) =>
        ["CRITICAL", "IMPORTANT", "OPTIONAL"].includes(q.priority)
      )
    ).toBe(true);
  });

  it("generates 14-section brief using 'Not specified in the original client request.' and syncs confirmed clarifications", async () => {
    const analysis = await executeAnalysisPipeline({
      request: "Build a modern website with a homepage and contact page.",
      mode: "demo",
    });

    const questions = generateClarificationQuestions(analysis);
    const initialBrief = generateProjectBrief(analysis, questions);
    expect(initialBrief.sections).toHaveLength(14);

    const timelineBefore = initialBrief.sections.find(
      (s) => s.id === "timeline"
    )!;
    const scope = initialBrief.sections.find((s) => s.id === "scope")!;

    expect(scope.hasConfirmedFacts).toBe(true);
    expect(timelineBefore.hasConfirmedFacts).toBe(false);
    expect(timelineBefore.content).toBe(NOT_SPECIFIED_LABEL);

    // Simulate user confirming a client answer on the timeline question
    const timelineQ = questions.find(
      (q) => q.category === "Timeline and Deadlines"
    )!;
    const updatedQuestions = questions.map((q) =>
      q.id === timelineQ.id
        ? {
            ...q,
            answer: "Target launch date is 15 March 2027.",
            resolutionStatus: "RESOLVED" as const,
            resolvedAt: new Date().toISOString(),
          }
        : q
    );

    const updatedBrief = generateProjectBrief(analysis, updatedQuestions);
    const timelineAfter = updatedBrief.sections.find(
      (s) => s.id === "timeline"
    )!;
    const summarySection = updatedBrief.sections.find(
      (s) => s.id === "clarification-summary"
    )!;

    expect(timelineAfter.hasClarifiedFacts).toBe(true);
    expect(timelineAfter.content).toContain("[Confirmed via Clarification]");
    expect(timelineAfter.content).toContain("15 March 2027");
    expect(summarySection.content).toContain("1 resolved");

    const exported = formatBriefAsText(updatedBrief);
    expect(exported).toContain("Draft for review (not an approved contract)");
    expect(exported).toContain("NOT AI-GENERATED");
  });

  it("generates unchecked checklist items flagged awaitingClarification until confirmed resolved", async () => {
    const analysis = await executeAnalysisPipeline({
      request: "Build a modern website quickly.",
      mode: "demo",
    });

    const questions = generateClarificationQuestions(analysis);
    const checklist = generateChecklist(analysis, questions);

    expect(checklist.length).toBeGreaterThan(0);
    expect(checklist.every((item) => item.checked === false)).toBe(true);
    expect(checklist.some((item) => item.awaitingClarification === true)).toBe(
      true
    );

    const text = formatChecklistAsText(checklist);
    expect(text).toContain("[Awaiting Clarification]");
    expect(text).toContain("- [ ]");
  });
});
