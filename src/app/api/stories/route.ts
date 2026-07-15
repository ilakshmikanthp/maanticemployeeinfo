import { NextResponse } from "next/server";

import { fetchVendorDeveloperDetails } from "@/lib/dataSources";
import type { TicketDetails } from "@/lib/types";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

interface StoriesRequest {
  start?: string;
  end?: string;
  projectKeys?: string[];
  sprintIds?: string[];
  email?: string;
}

function toStringArray(value: unknown): string[] {
  if (Array.isArray(value)) {
    return value.filter((v): v is string => typeof v === "string" && v.trim() !== "");
  }
  return [];
}

const EMPTY_DETAILS: TicketDetails = {
  metric: "all",
  email: "",
  rows: [],
  totals: { tickets: 0, effort: 0, burned: 0, done: 0 }
};

export async function POST(request: Request): Promise<NextResponse> {
  let body: StoriesRequest;
  try {
    body = (await request.json()) as StoriesRequest;
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const start = typeof body.start === "string" ? body.start : "";
  const end = typeof body.end === "string" ? body.end : "";
  const email = typeof body.email === "string" ? body.email.trim() : "";

  if (!start || !end || !email) {
    return NextResponse.json(
      { error: "start, end, and email are required." },
      { status: 400 }
    );
  }

  try {
    const data = await fetchVendorDeveloperDetails({
      start,
      end,
      projectKey: toStringArray(body.projectKeys).join(","),
      sprintId: toStringArray(body.sprintIds).join(","),
      email
    });
    return NextResponse.json(data.ticket_details ?? { ...EMPTY_DETAILS, email });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown error";
    return NextResponse.json(
      { error: `Failed to load stories: ${message}` },
      { status: 502 }
    );
  }
}
