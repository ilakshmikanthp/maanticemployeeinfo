import { NextResponse } from "next/server";

import { buildReport } from "@/lib/aggregate";
import type { ReportFilters } from "@/lib/types";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

function toStringArray(value: unknown): string[] {
  if (Array.isArray(value)) {
    return value.filter((v): v is string => typeof v === "string" && v.trim() !== "");
  }
  return [];
}

export async function POST(request: Request): Promise<NextResponse> {
  let body: Partial<ReportFilters>;
  try {
    body = (await request.json()) as Partial<ReportFilters>;
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const start = typeof body.start === "string" ? body.start : "";
  const end = typeof body.end === "string" ? body.end : "";
  if (!start || !end) {
    return NextResponse.json(
      { error: "start and end dates are required (YYYY-MM-DD)." },
      { status: 400 }
    );
  }

  const filters: ReportFilters = {
    start,
    end,
    projectKeys: toStringArray(body.projectKeys),
    sprintIds: toStringArray(body.sprintIds),
    emails: toStringArray(body.emails),
    vendors: toStringArray(body.vendors),
    includeQmetry: Boolean(body.includeQmetry)
  };

  try {
    const report = await buildReport(filters);
    return NextResponse.json(report);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown error";
    return NextResponse.json(
      { error: `Failed to build report: ${message}` },
      { status: 502 }
    );
  }
}
