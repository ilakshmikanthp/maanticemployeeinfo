import type { ReportRow } from "@/lib/types";

export interface InsightResult {
  source: "ai" | "rule-based";
  summary: string;
  highlights: string[];
}

interface Aggregates {
  resourceCount: number;
  totalCommits: number;
  totalLinesAdded: number;
  totalLinesDeleted: number;
  totalJiras: number;
  totalDone: number;
  totalBlocked: number;
  totalOpen: number;
  totalLeaveDays: number;
  noActivity: ReportRow[];
  blockedHeavy: ReportRow[];
  topContributors: ReportRow[];
}

function computeAggregates(rows: ReportRow[]): Aggregates {
  const num = (v: number | null): number => (typeof v === "number" ? v : 0);

  const totals = rows.reduce(
    (acc, r) => {
      acc.totalCommits += num(r.codeCommits);
      acc.totalLinesAdded += num(r.linesAdded);
      acc.totalLinesDeleted += num(r.linesDeleted);
      acc.totalJiras += num(r.totalJiras);
      acc.totalDone += num(r.done);
      acc.totalBlocked += num(r.blocked);
      acc.totalOpen += num(r.open);
      acc.totalLeaveDays += r.leaveDays;
      return acc;
    },
    {
      totalCommits: 0,
      totalLinesAdded: 0,
      totalLinesDeleted: 0,
      totalJiras: 0,
      totalDone: 0,
      totalBlocked: 0,
      totalOpen: 0,
      totalLeaveDays: 0
    }
  );

  const noActivity = rows.filter(
    (r) => num(r.codeCommits) === 0 && num(r.totalJiras) === 0 && num(r.qaTestsDesigned) === 0
  );
  const blockedHeavy = rows.filter((r) => num(r.blocked) > 0);
  const topContributors = [...rows]
    .sort((a, b) => num(b.codeCommits) - num(a.codeCommits))
    .slice(0, 5);

  return { resourceCount: rows.length, ...totals, noActivity, blockedHeavy, topContributors };
}

function ruleBasedInsights(rows: ReportRow[]): InsightResult {
  const agg = computeAggregates(rows);
  const completionRate =
    agg.totalJiras > 0 ? Math.round((agg.totalDone / agg.totalJiras) * 100) : 0;

  const highlights: string[] = [];
  highlights.push(
    `${agg.resourceCount} resources: ${agg.totalJiras} JIRAs (${agg.totalDone} done, ${agg.totalOpen} open, ${agg.totalBlocked} blocked) — ${completionRate}% completion.`
  );
  highlights.push(
    `Code: ${agg.totalCommits} commits, +${agg.totalLinesAdded}/-${agg.totalLinesDeleted} lines.`
  );
  if (agg.topContributors.length > 0) {
    highlights.push(
      `Top by commits: ${agg.topContributors
        .map((r) => `${r.resourceName} (${r.codeCommits ?? 0})`)
        .join(", ")}.`
    );
  }
  if (agg.blockedHeavy.length > 0) {
    highlights.push(
      `Blocked work for: ${agg.blockedHeavy.map((r) => r.resourceName).join(", ")}.`
    );
  }
  if (agg.noActivity.length > 0) {
    highlights.push(
      `No recorded JIRA/commit/QA activity: ${agg.noActivity
        .map((r) => r.resourceName)
        .join(", ")}.`
    );
  }
  if (agg.totalLeaveDays > 0) {
    highlights.push(`Total leave in window: ${agg.totalLeaveDays} day(s).`);
  }

  return {
    source: "rule-based",
    summary: `Across ${agg.resourceCount} resources, the team completed ${completionRate}% of ${agg.totalJiras} sprint JIRAs with ${agg.totalCommits} commits. ${agg.blockedHeavy.length} resource(s) have blocked items and ${agg.noActivity.length} show no recorded activity.`,
    highlights
  };
}

export async function generateInsights(rows: ReportRow[]): Promise<InsightResult> {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) {
    return ruleBasedInsights(rows);
  }

  const baseUrl = process.env.OPENAI_BASE_URL ?? "https://api.openai.com/v1";
  const model = process.env.OPENAI_MODEL ?? "gpt-4o-mini";
  const agg = computeAggregates(rows);

  const prompt = [
    "You are an engineering delivery analyst. Summarize vendor employee status for a sprint window.",
    "Return a concise executive summary (2-3 sentences) and 4-6 bullet highlights.",
    "Focus on completion rate, blockers, top and low contributors, and leave impact.",
    "Data (aggregated):",
    JSON.stringify(
      {
        resourceCount: agg.resourceCount,
        totalJiras: agg.totalJiras,
        totalDone: agg.totalDone,
        totalOpen: agg.totalOpen,
        totalBlocked: agg.totalBlocked,
        totalCommits: agg.totalCommits,
        totalLinesAdded: agg.totalLinesAdded,
        totalLeaveDays: agg.totalLeaveDays,
        topContributors: agg.topContributors.map((r) => ({
          name: r.resourceName,
          commits: r.codeCommits
        })),
        noActivity: agg.noActivity.map((r) => r.resourceName),
        blocked: agg.blockedHeavy.map((r) => r.resourceName)
      },
      null,
      2
    )
  ].join("\n");

  try {
    const response = await fetch(`${baseUrl}/chat/completions`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`
      },
      body: JSON.stringify({
        model,
        messages: [{ role: "user", content: prompt }],
        temperature: 0.3
      })
    });

    if (!response.ok) {
      return ruleBasedInsights(rows);
    }

    const data = (await response.json()) as {
      choices?: { message?: { content?: string } }[];
    };
    const content = data.choices?.[0]?.message?.content?.trim();
    if (!content) {
      return ruleBasedInsights(rows);
    }

    return { source: "ai", summary: content, highlights: [] };
  } catch {
    return ruleBasedInsights(rows);
  }
}
