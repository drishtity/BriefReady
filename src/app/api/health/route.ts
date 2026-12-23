import { NextResponse } from "next/server";
import { getProviderStatus } from "@/lib/ai/provider";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const status = getProviderStatus();
  return NextResponse.json(
    {
      status: "ok",
      app: "BriefReady",
      team: "Team CodeX",
      ai: status,
      demoModeAvailable: true,
    },
    {
      headers: {
        "Cache-Control": "no-store, max-age=0",
      },
    }
  );
}
