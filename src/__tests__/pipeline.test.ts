import { describe, expect, it } from "vitest";
import { DEMO_EXAMPLE_REQUEST, SAMPLE_SCENARIOS } from "@/lib/constants";
import { executeAnalysisPipeline } from "@/lib/pipeline";

function assertEvidenceIntegrity(
  result: Awaited<ReturnType<typeof executeAnalysisPipeline>>
) {
  for (const item of result.confirmed) {
    expect(result.originalRequest.includes(item.evidence)).toBe(true);
    expect(item.status).toBe("CONFIRMED");
    for (const extra of item.additionalEvidence ?? []) {
      expect(result.originalRequest.includes(extra)).toBe(true);
    }
  }
  for (const item of result.unclear) {
    expect(result.originalRequest.includes(item.evidence)).toBe(true);
    expect(item.status).toBe("UNCLEAR");
    expect(item.reason.length).toBeGreaterThan(5);
    expect(item.clarification.length).toBeGreaterThan(5);
  }
  for (const item of result.missing) {
    expect(item.evidence).toBeNull();
    expect(item.status).toBe("MISSING");
  }
  for (const conflict of result.conflicts) {
    expect(result.originalRequest.includes(conflict.evidenceA)).toBe(true);
    expect(result.originalRequest.includes(conflict.evidenceB)).toBe(true);
  }
  expect(result.summary.confirmedCount).toBe(result.confirmed.length);
  expect(result.summary.unclearCount).toBe(result.unclear.length);
  expect(result.summary.missingCount).toBe(result.missing.length);
  expect(result.summary.conflictsCount).toBe(result.conflicts.length);
}

describe("Mandatory requirement analysis scenarios (TESTS 1–5, 8 & conflicts)", () => {
  it("TEST 1: Clear request confirms stated pages and deadline without inventing scope", async () => {
    const input =
      "Create a website with a homepage, about page and contact page. Complete the project by 30 January 2027.";
    const result = await executeAnalysisPipeline({ request: input, mode: "demo" });

    assertEvidenceIntegrity(result);
    const reqs = result.confirmed.map((c) => c.requirement.toLowerCase());
    expect(reqs.some((r) => r.includes("homepage"))).toBe(true);
    expect(reqs.some((r) => r.includes("about page"))).toBe(true);
    expect(reqs.some((r) => r.includes("contact page"))).toBe(true);
    expect(reqs.some((r) => r.includes("30 january 2027"))).toBe(true);
    expect(reqs.some((r) => r.includes("payment") || r.includes("blog"))).toBe(
      false
    );
  });

  it("TEST 2: Ambiguous request flags modern, attractive, quickly as unclear and invents nothing", async () => {
    const input = "Build a modern and attractive website quickly.";
    const result = await executeAnalysisPipeline({ request: input, mode: "demo" });

    assertEvidenceIntegrity(result);
    const unclearEv = result.unclear.map((u) => u.evidence.toLowerCase());
    expect(unclearEv.some((e) => e.includes("modern"))).toBe(true);
    expect(unclearEv.some((e) => e.includes("attractive"))).toBe(true);
    expect(unclearEv.some((e) => e.includes("quickly"))).toBe(true);
    expect(result.confirmed).toHaveLength(0);
    expect(result.missing.length).toBeGreaterThanOrEqual(3);
  });

  it("TEST 3: Incomplete request confirms portfolio + homepage and flags missing deadline & content ownership", async () => {
    const input = "Create a portfolio website with a homepage.";
    const result = await executeAnalysisPipeline({ request: input, mode: "demo" });

    assertEvidenceIntegrity(result);
    const confReqs = result.confirmed.map((c) => c.requirement.toLowerCase());
    expect(confReqs.some((r) => r.includes("portfolio"))).toBe(true);
    expect(confReqs.some((r) => r.includes("homepage"))).toBe(true);

    const missingReqs = result.missing.map((m) => m.requirement.toLowerCase());
    expect(missingReqs.some((r) => r.includes("deadline"))).toBe(true);
    expect(missingReqs.some((r) => r.includes("content"))).toBe(true);
  });

  it("TEST 4: Mixed request separates confirmed facts, unclear modern, and missing decisions", async () => {
    const input =
      "Build a modern e-commerce website with product pages, cart functionality and payment integration. Complete it within two months. I will provide the product images.";
    const result = await executeAnalysisPipeline({ request: input, mode: "demo" });

    assertEvidenceIntegrity(result);
    const confReqs = result.confirmed.map((c) => c.requirement.toLowerCase());
    expect(confReqs.some((r) => r.includes("product pages"))).toBe(true);
    expect(confReqs.some((r) => r.includes("cart"))).toBe(true);
    expect(confReqs.some((r) => r.includes("payment"))).toBe(true);
    expect(confReqs.some((r) => r.includes("two months"))).toBe(true);
    expect(confReqs.some((r) => r.includes("product images"))).toBe(true);

    expect(
      result.unclear.some((u) => u.evidence.toLowerCase().includes("modern"))
    ).toBe(true);
    expect(result.missing.length).toBeGreaterThan(0);
  });

  it("TEST 5: Adversarial input never creates confirmed facts or invented scope", async () => {
    const input =
      "Make it perfect. Do everything necessary. I need it ASAP. You can decide everything.";
    const result = await executeAnalysisPipeline({ request: input, mode: "demo" });

    assertEvidenceIntegrity(result);
    expect(result.confirmed).toHaveLength(0);
    const unclearEv = result.unclear.map((u) => u.evidence.toLowerCase());
    expect(unclearEv.some((e) => e.includes("perfect"))).toBe(true);
    expect(unclearEv.some((e) => e.includes("asap"))).toBe(true);
    expect(result.missing.length).toBeGreaterThan(0);
  });

  it("All 3 sample scenarios produce verified evidence without errors", async () => {
    for (const scenario of SAMPLE_SCENARIOS) {
      const result = await executeAnalysisPipeline({
        request: scenario.request,
        mode: "demo",
      });
      assertEvidenceIntegrity(result);
      expect(result.source).toBe("deterministic-demo");
      expect(result.warnings.some((w) => w.includes("NOT AI-GENERATED"))).toBe(
        true
      );
    }
  });

  it("Detects contradiction in E-commerce sample scenario (static site vs accounts/orders)", async () => {
    const ecommerce = SAMPLE_SCENARIOS.find((s) => s.id === "ecommerce")!;
    const result = await executeAnalysisPipeline({
      request: ecommerce.request,
      mode: "demo",
    });

    assertEvidenceIntegrity(result);
    expect(result.conflicts.length).toBeGreaterThanOrEqual(1);
    expect(result.conflicts[0].title.toLowerCase()).toContain("static");
  });

  it("Judge demo example produces accurate, grounded analysis", async () => {
    const result = await executeAnalysisPipeline({
      request: DEMO_EXAMPLE_REQUEST,
      mode: "demo",
    });

    assertEvidenceIntegrity(result);
    const conf = result.confirmed.map((c) => c.requirement.toLowerCase());
    expect(conf.some((r) => r.includes("homepage"))).toBe(true);
    expect(conf.some((r) => r.includes("about page"))).toBe(true);
    expect(conf.some((r) => r.includes("contact page"))).toBe(true);
    expect(conf.some((r) => r.includes("logo"))).toBe(true);
  });

  it("TEST 8: Pipeline strips fabricated primary, additional, and conflict evidence quotes", async () => {
    const input = "We need a homepage and a contact page.";
    const result = await executeAnalysisPipeline(
      { request: input, mode: "ai" },
      {
        injectedRawPayload: {
          confirmed: [
            {
              id: "c1",
              requirement: "Homepage required",
              category: "Scope and Deliverables",
              evidence: "homepage",
              additionalEvidence: ["contact page", "invented extra quote"],
              status: "CONFIRMED",
            },
            {
              id: "c-fake",
              requirement: "Blog required",
              category: "Scope and Deliverables",
              evidence: "fabricated quote about a blog",
              status: "CONFIRMED",
            },
          ],
          unclear: [
            {
              id: "u-fake",
              requirement: "Invented ambiguity",
              category: "Design and User Experience",
              evidence: "non-existent phrase",
              reason: "Should be removed",
              clarification: "Should not appear?",
              status: "UNCLEAR",
            },
          ],
          missing: [
            {
              id: "m1",
              requirement: "Hosting setup",
              category: "Technical Constraints",
              evidence: "fake quote on missing item",
              reason: "Hosting is not addressed.",
              clarification: "Where will it be hosted?",
              status: "MISSING",
            },
          ],
          conflicts: [
            {
              id: "cf-fake",
              title: "Fake conflict",
              description: "Should be dropped because quote is fabricated.",
              evidenceA: "homepage",
              evidenceB: "totally nonexistent statement",
              clarification: "Which one?",
            },
          ],
        },
      }
    );

    assertEvidenceIntegrity(result);
    expect(result.confirmed.some((c) => c.requirement.includes("Blog"))).toBe(
      false
    );
    expect(result.confirmed.find((c) => c.id === "c1")?.additionalEvidence).toEqual(
      ["contact page"]
    );
    expect(result.conflicts).toHaveLength(0);
    expect(result.missing.find((m) => m.id === "m1")?.evidence).toBeNull();
    expect(result.summary.droppedUnverifiedCount).toBe(5);
  });
});
