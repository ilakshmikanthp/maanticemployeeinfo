import { NextResponse } from "next/server";

import { fetchVendorDeveloperDetails } from "@/lib/dataSources";
import type { TicketDetailRow } from "@/lib/types";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

interface StoriesAllRequest {
  start?: string;
  end?: string;
  projectKeys?: string[];
  sprintIds?: string[];
  emails?: string[];
}

function toStringArray(value: unknown): string[] {
  if (Array.isArray(value)) {
    return value.filter((v): v is string => typeof v === "string" && v.trim() !== "");
  }
  return [];
}

// Run promise-producing tasks with a bounded concurrency to avoid hammering the API.
async function mapWithConcurrency<T, R>(
  items: T[],
  limit: number,
  worker: (item: T) => Promise<R>
): Promise<R[]> {
  const results: R[] = new Array(items.length);
  let cursor = 0;

  async function run(): Promise<void> {
    while (cursor < items.length) {
      const index = cursor;
      cursor += 1;
      results[index] = await worker(items[index]);
    }
  }

  const runners = Array.from({ length: Math.min(limit, items.length) }, () => run());
  await Promise.all(runners);
  return results;
}

export async function POST(request: Request): Promise<NextResponse> {
  let body: StoriesAllRequest;
  try {
    body = (await request.json()) as StoriesAllRequest;
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const start = typeof body.start === "string" ? body.start : "";
  const end = typeof body.end === "string" ? body.end : "";
  const emails = toStringArray(body.emails).map((e) => e.trim()).filter(Boolean);

  if (!start || !end || emails.length === 0) {
    return NextResponse.json(
      { error: "start, end, and at least one email are required." },
      { status: 400 }
    );
  }

  const projectKey = toStringArray(body.projectKeys).join(",");
  const sprintId = toStringArray(body.sprintIds).join(",");
  const errors: string[] = [];

  const perEmail = await mapWithConcurrency(emails, 5, async (email) => {
    try {
      const data = await fetchVendorDeveloperDetails({
        start,
        end,
        projectKey,
        sprintId,
        email
      });
      return data.ticket_details?.rows ?? [];
    } catch (error) {
      const message = error instanceof Error ? error.message : "Unknown error";
      errors.push(`${email}: ${message}`);
      return [] as TicketDetailRow[];
    }
  });

  const rows = perEmail.flat();
  return NextResponse.json({ rows, errors });
}
