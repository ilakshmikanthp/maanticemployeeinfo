"use client";

import { useState } from "react";

import { ExportBar } from "@/components/ExportBar";
import { FilterForm } from "@/components/FilterForm";
import { InsightsPanel } from "@/components/InsightsPanel";
import { useLoading } from "@/components/LoadingProvider";
import { ReportViews } from "@/components/ReportViews";
import type { ReportFilters, ReportResponse } from "@/lib/types";
import type { InsightResult } from "@/services/aiInsights";

export default function HomePage(): React.JSX.Element {
  const { apiFetch } = useLoading();
  const [report, setReport] = useState<ReportResponse | null>(null);
  const [appliedFilters, setAppliedFilters] = useState<ReportFilters | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [insights, setInsights] = useState<InsightResult | null>(null);
  const [insightsLoading, setInsightsLoading] = useState(false);

  const generateReport = async (filters: ReportFilters): Promise<void> => {
    setLoading(true);
    setError(null);
    setInsights(null);
    setAppliedFilters(filters);
    try {
      const res = await apiFetch("/api/report", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(filters)
      });
      const data = (await res.json()) as ReportResponse & { error?: string };
      if (!res.ok) {
        throw new Error(data.error ?? `Request failed (${res.status})`);
      }
      setReport(data);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to generate report");
      setReport(null);
    } finally {
      setLoading(false);
    }
  };

  const generateInsights = async (): Promise<void> => {
    if (!report) {
      return;
    }
    setInsightsLoading(true);
    try {
      const res = await apiFetch("/api/insights", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ rows: report.rows })
      });
      const data = (await res.json()) as InsightResult & { error?: string };
      if (!res.ok) {
        throw new Error(data.error ?? `Request failed (${res.status})`);
      }
      setInsights(data);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to generate insights");
    } finally {
      setInsightsLoading(false);
    }
  };

  const fileBase = report ? `employee-report_${report.window.start}_${report.window.end}` : "report";
  const title = report
    ? `Employee Status Report (${report.window.start} → ${report.window.end})`
    : "Employee Status Report";

  return (
    <main className="app-shell">
      <header className="app-header">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img className="app-logo" src="/maantic-logo.svg" alt="Maantic" />
        <div>
          <h1>Maantic Employee Status Report</h1>
          <p>Vendor sprint status across JIRA, GitLab activity, QA, and leave.</p>
        </div>
      </header>

      <FilterForm onSubmit={generateReport} loading={loading} />

      {error && <div className="banner error">{error}</div>}

      {report && (
        <>
          {report.warnings.map((w) => (
            <div className="banner warn" key={w}>
              {w}
            </div>
          ))}

          <div className="panel">
            <h2>
              Report — {report.rows.length} resources{" "}
              <span className="badge">generated {new Date(report.generatedAt).toLocaleString()}</span>
            </h2>
            <ExportBar
              rows={report.rows}
              title={title}
              fileBase={fileBase}
              onGenerateInsights={generateInsights}
              insightsLoading={insightsLoading}
            />
          </div>

          {insights && <InsightsPanel insights={insights} />}

          {report.rows.length > 0 ? (
            <ReportViews rows={report.rows} filters={appliedFilters} />
          ) : (
            <div className="banner warn">No resources matched the selected filters.</div>
          )}
        </>
      )}

      <footer className="app-footer">
        © {new Date().getFullYear()} lpithani. Designed &amp; developed by Lakshmikanth
        Pithani. All rights reserved.
      </footer>
    </main>
  );
}
