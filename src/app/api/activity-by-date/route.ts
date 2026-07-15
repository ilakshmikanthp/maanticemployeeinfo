import { NextResponse } from "next/server";

import {
  fetchQmetryActivityByDate,
  fetchUserCommitsByDate,
  fetchUserJiraUpdatesByDate
} from "@/lib/dataSources";
import type { ActivityByDateResponse } from "@/lib/types";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

interface ActivityRequest {
  email?: string;
  gitlabUser?: string;
  date?: string;
}

function errMessage(reason: unknown, label: string): string {
  const msg = reason instanceof Error ? reason.message : "Unknown error";
  return `${label}: ${msg}`;
}

export async function POST(request: Request): Promise<NextResponse> {
  let body: ActivityRequest;
  try {
    body = (await request.json()) as ActivityRequest;
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const email = typeof body.email === "string" ? body.email.trim() : "";
  const date = typeof body.date === "string" ? body.date.trim() : "";
  const gitlabUser = typeof body.gitlabUser === "string" ? body.gitlabUser.trim() : "";

  if (!email || !date) {
    return NextResponse.json({ error: "email and date are required." }, { status: 400 });
  }

  const errors: string[] = [];

  const [commitsRes, jiraRes, qmetryRes] = await Promise.allSettled([
    gitlabUser
      ? fetchUserCommitsByDate({ email, gitlabUser, date })
      : Promise.reject(new Error("no gitlab username")),
    fetchUserJiraUpdatesByDate({ email, date }),
    fetchQmetryActivityByDate({ email, date })
  ]);

  if (commitsRes.status === "rejected") {
    errors.push(errMessage(commitsRes.reason, "commits"));
  }
  if (jiraRes.status === "rejected") {
    errors.push(errMessage(jiraRes.reason, "jira"));
  }
  if (qmetryRes.status === "rejected") {
    errors.push(errMessage(qmetryRes.reason, "qmetry"));
  }

  const payload: ActivityByDateResponse = {
    date,
    commits: commitsRes.status === "fulfilled" ? commitsRes.value : null,
    jira: jiraRes.status === "fulfilled" ? jiraRes.value : null,
    qmetry: qmetryRes.status === "fulfilled" ? qmetryRes.value : null,
    errors
  };

  return NextResponse.json(payload);
}
