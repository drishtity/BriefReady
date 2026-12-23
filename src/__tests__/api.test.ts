import { afterEach, describe, expect, it } from "vitest";
import { POST } from "@/app/api/analyze/route";
import { GET as healthGET } from "@/app/api/health/route";
import { copyTextToClipboard } from "@/lib/clipboard";

const originalOpenAI = process.env.OPENAI_API_KEY;
const originalGemini = process.env.GEMINI_API_KEY;

afterEach(() => {
  process.env.OPENAI_API_KEY = originalOpenAI;
  process.env.GEMINI_API_KEY = originalGemini;
});

function makeAnalyzeRequest(body: unknown): Request {
  return new Request("http://localhost:3000/api/analyze", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: typeof body === "string" ? body : JSON.stringify(body),
  });
}

describe("API integration tests (TESTS 6, 7, 10)", () => {
  it("GET /api/health returns provider status without exposing keys", async () => {
    const res = await healthGET();
    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json.status).toBe("ok");
    expect(json.app).toBe("BriefReady");
    expect(json.demoModeAvailable).toBe(true);
    expect(JSON.stringify(json)).not.toContain("sk-");
  });

  it("TEST 6: POST /api/analyze rejects empty and whitespace input with 400", async () => {
    const resEmpty = await POST(makeAnalyzeRequest({ request: "" }));
    expect(resEmpty.status).toBe(400);
    const dataEmpty = await resEmpty.json();
    expect(dataEmpty.error.code).toBe("INVALID_INPUT");

    const resWs = await POST(makeAnalyzeRequest({ request: "   \n  " }));
    expect(resWs.status).toBe(400);
  });

  it("rejects malformed JSON body with 400", async () => {
    const res = await POST(makeAnalyzeRequest("{bad-json"));
    expect(res.status).toBe(400);
    const data = await res.json();
    expect(data.error.code).toBe("INVALID_INPUT");
  });

  it("TEST 7: returns honest 503 AI_NOT_CONFIGURED (never fake AI data) when no API key is set", async () => {
    delete process.env.OPENAI_API_KEY;
    delete process.env.GEMINI_API_KEY;

    const res = await POST(
      makeAnalyzeRequest({
        request: "Build a website with a homepage and contact page.",
        mode: "ai",
      })
    );
    expect(res.status).toBe(503);
    const data = await res.json();
    expect(data.error.code).toBe("AI_NOT_CONFIGURED");
    expect(data.error.canUseDemoMode).toBe(true);
    expect(data.confirmed).toBeUndefined();
  });

  it("returns clearly labelled deterministic-demo results when mode='demo'", async () => {
    const res = await POST(
      makeAnalyzeRequest({
        request: "Build a modern website with a homepage and contact page.",
        mode: "demo",
      })
    );
    expect(res.status).toBe(200);
    const data = await res.json();
    expect(data.source).toBe("deterministic-demo");
    expect(data.provider).toBe("Deterministic Demo Analyzer");
    expect(Array.isArray(data.confirmed)).toBe(true);
    expect(Array.isArray(data.unclear)).toBe(true);
    expect(Array.isArray(data.missing)).toBe(true);
  });

  it("TEST 10: clipboard helper handles unavailable browser clipboard gracefully", async () => {
    const result = await copyTextToClipboard("Sample brief content");
    expect(result.success).toBe(false);
    expect(typeof result.error).toBe("string");
    expect(result.error!.length).toBeGreaterThan(10);

    const emptyResult = await copyTextToClipboard("");
    expect(emptyResult.success).toBe(false);
  });
});
