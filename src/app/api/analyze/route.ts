import { NextResponse } from "next/server";
import { executeAnalysisPipeline, PipelineError } from "@/lib/pipeline";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json(
      {
        error: {
          code: "INVALID_INPUT",
          message: "Request body must be valid JSON.",
          canUseDemoMode: false,
        },
      },
      { status: 400 }
    );
  }

  if (!body || typeof body !== "object") {
    return NextResponse.json(
      {
        error: {
          code: "INVALID_INPUT",
          message: "Request body must be a JSON object with a 'request' field.",
          canUseDemoMode: false,
        },
      },
      { status: 400 }
    );
  }

  const record = body as { request?: unknown; mode?: unknown };
  const mode = record.mode === "demo" ? "demo" : "ai";

  try {
    const result = await executeAnalysisPipeline({
      request: record.request,
      mode,
    });

    return NextResponse.json(result, {
      status: 200,
      headers: {
        "Cache-Control": "no-store, max-age=0",
      },
    });
  } catch (err) {
    if (err instanceof PipelineError) {
      return NextResponse.json(err.payload, {
        status: err.statusCode,
        headers: {
          "Cache-Control": "no-store, max-age=0",
        },
      });
    }

    // Never log full user request bodies; return safe generic error
    return NextResponse.json(
      {
        error: {
          code: "INTERNAL_ERROR",
          message: "An unexpected server error occurred. Please try again.",
          canUseDemoMode: true,
        },
      },
      { status: 500 }
    );
  }
}
