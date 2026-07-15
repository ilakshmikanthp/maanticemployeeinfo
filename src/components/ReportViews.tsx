"use client";

import { useState } from "react";

import { ReportAccordion } from "@/components/ReportAccordion";
import { PivotTable } from "@/components/PivotTable";
import { StoriesTable } from "@/components/StoriesTable";
import { SummaryTable } from "@/components/SummaryTable";
import { VendorDashboard } from "@/components/VendorDashboard";
import type { ReportFilters, ReportRow } from "@/lib/types";

type ReportView = "dashboard" | "pivot" | "summary" | "stories" | "detailed";

interface ReportViewsProps {
  rows: ReportRow[];
  filters: ReportFilters | null;
}

const VIEW_OPTIONS: { value: ReportView; label: string; hint: string }[] = [
  { value: "dashboard", label: "Vendor Dashboard", hint: "KPIs & charts across vendors, tech, projects" },
  { value: "pivot", label: "Pivot Explorer", hint: "Drag fields into rows/columns and aggregate freely" },
  { value: "summary", label: "Summary Metrics", hint: "One row per resource — JIRA, code, QA, leave" },
  { value: "stories", label: "Story-wise", hint: "Every story/subtask with baseline & state" },
  { value: "detailed", label: "Detailed (per resource)", hint: "Drill-down accordion with daily activity" }
];

export function ReportViews({ rows, filters }: ReportViewsProps): React.JSX.Element {
  const [view, setView] = useState<ReportView>("dashboard");
  const active = VIEW_OPTIONS.find((o) => o.value === view);

  return (
    <>
      <div className="panel view-selector">
        <div className="field view-field">
          <label htmlFor="report-view">Report</label>
          <select
            id="report-view"
            value={view}
            onChange={(e) => setView(e.target.value as ReportView)}
          >
            {VIEW_OPTIONS.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
        </div>
        {active && <span className="view-hint">{active.hint}</span>}
      </div>

      {view === "dashboard" && <VendorDashboard rows={rows} />}
      {view === "pivot" && <PivotTable rows={rows} />}
      {view === "summary" && <SummaryTable rows={rows} />}
      {view === "stories" && <StoriesTable rows={rows} filters={filters} />}
      {view === "detailed" && <ReportAccordion rows={rows} filters={filters} />}
    </>
  );
}
