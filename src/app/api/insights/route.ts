import { NextResponse } from "next/server";

import { generateInsights } from "@/services/aiInsights";
import type { ReportRow } from "@/lib/types";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function POST(request: Request): Promise<NextResponse> {
  let body: { rows?: ReportRow[] };
  try {
    body = (await request.json()) as { rows?: ReportRow[] };
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const rows = Array.isArray(body.rows) ? body.rows : [];
  if (rows.length === 0) {
    return NextResponse.json(
      { error: "No report rows supplied. Generate a report first." },
      { status: 400 }
    );
  }

  try {
    const insights = await generateInsights(rows);
    return NextResponse.json(insights);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown error";
    return NextResponse.json({ error: `Failed to generate insights: ${message}` }, { status: 502 });
  }
}
