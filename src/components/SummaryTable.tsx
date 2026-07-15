"use client";

import { useMemo, useState } from "react";

import type { ReportRow } from "@/lib/types";

interface SummaryTableProps {
  rows: ReportRow[];
}

function n(value: number | null): number {
  return typeof value === "number" ? value : 0;
}

function cell(value: number | null): string {
  return typeof value === "number" ? value.toLocaleString() : "—";
}

export function SummaryTable({ rows }: SummaryTableProps): React.JSX.Element {
  const [query, setQuery] = useState("");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = q
      ? rows.filter((r) =>
          `${r.resourceName} ${r.project} ${r.vendor ?? ""} ${r.tech ?? ""}`
            .toLowerCase()
            .includes(q)
        )
      : rows;
    return [...list].sort((a, b) => a.resourceName.localeCompare(b.resourceName));
  }, [rows, query]);

  const totals = useMemo(() => {
    return filtered.reduce(
      (acc, r) => {
        acc.totalJiras += n(r.totalJiras);
        acc.open += n(r.open);
        acc.inProgress += n(r.inProgress);
        acc.done += n(r.done);
        acc.blocked += n(r.blocked);
        acc.delayed += n(r.delayed);
        acc.codeCommits += n(r.codeCommits);
        acc.linesAdded += n(r.linesAdded);
        acc.linesDeleted += n(r.linesDeleted);
        acc.mrCount += n(r.mrCount);
        acc.activeDays += n(r.activeDays);
        acc.qaTestsDesigned += n(r.qaTestsDesigned);
        acc.qaTestsExecuted += n(r.qaTestsExecuted);
        acc.qaTestsAutomated += n(r.qaTestsAutomated);
        acc.qaBugs += n(r.qaBugs);
        acc.leaveDays += n(r.leaveDays);
        return acc;
      },
      {
        totalJiras: 0,
        open: 0,
        inProgress: 0,
        done: 0,
        blocked: 0,
        delayed: 0,
        codeCommits: 0,
        linesAdded: 0,
        linesDeleted: 0,
        mrCount: 0,
        activeDays: 0,
        qaTestsDesigned: 0,
        qaTestsExecuted: 0,
        qaTestsAutomated: 0,
        qaBugs: 0,
        leaveDays: 0
      }
    );
  }, [filtered]);

  return (
    <div className="panel">
      <div className="report-toolbar">
        <input
          className="report-search"
          type="search"
          placeholder="Filter by resource, project, vendor, tech…"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        <span className="report-count">{filtered.length} resources</span>
      </div>
      <div className="table-scroll">
        <table className="report-table">
          <thead>
            <tr>
              <th className="sticky-col">Project</th>
              <th>Sprint Number</th>
              <th>Resource Name</th>
              <th>Vendor</th>
              <th>Tech</th>
              <th className="numeric">Total JIRAs</th>
              <th className="numeric">Open</th>
              <th className="numeric">In Progress</th>
              <th className="numeric">Done</th>
              <th className="numeric">Blocked</th>
              <th className="numeric">Delayed</th>
              <th className="numeric">Code Commits</th>
              <th className="numeric">Lines Added</th>
              <th className="numeric">Lines Deleted</th>
              <th className="numeric">MRs</th>
              <th className="numeric">Active Days</th>
              <th className="numeric">QA Designed</th>
              <th className="numeric">QA Executed</th>
              <th className="numeric">QA Automated</th>
              <th className="numeric">QA Bugs</th>
              <th className="numeric">Leave Days</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((r) => (
              <tr key={r.email}>
                <td className="sticky-col">{r.project}</td>
                <td>{r.sprintNumber}</td>
                <td>{r.resourceName}</td>
                <td>{r.vendor ?? "—"}</td>
                <td>{r.tech ?? "—"}</td>
                <td className="numeric">{cell(r.totalJiras)}</td>
                <td className="numeric">{cell(r.open)}</td>
                <td className="numeric">{cell(r.inProgress)}</td>
                <td className="numeric">{cell(r.done)}</td>
                <td className="numeric">{cell(r.blocked)}</td>
                <td className="numeric">{cell(r.delayed)}</td>
                <td className="numeric">{cell(r.codeCommits)}</td>
                <td className="numeric">{cell(r.linesAdded)}</td>
                <td className="numeric">{cell(r.linesDeleted)}</td>
                <td className="numeric">{cell(r.mrCount)}</td>
                <td className="numeric">{cell(r.activeDays)}</td>
                <td className="numeric">{cell(r.qaTestsDesigned)}</td>
                <td className="numeric">{cell(r.qaTestsExecuted)}</td>
                <td className="numeric">{cell(r.qaTestsAutomated)}</td>
                <td className="numeric">{cell(r.qaBugs)}</td>
                <td className="numeric">{n(r.leaveDays).toLocaleString()}</td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr>
              <td className="sticky-col">Total</td>
              <td colSpan={4} />
              <td className="numeric">{totals.totalJiras.toLocaleString()}</td>
              <td className="numeric">{totals.open.toLocaleString()}</td>
              <td className="numeric">{totals.inProgress.toLocaleString()}</td>
              <td className="numeric">{totals.done.toLocaleString()}</td>
              <td className="numeric">{totals.blocked.toLocaleString()}</td>
              <td className="numeric">{totals.delayed.toLocaleString()}</td>
              <td className="numeric">{totals.codeCommits.toLocaleString()}</td>
              <td className="numeric">{totals.linesAdded.toLocaleString()}</td>
              <td className="numeric">{totals.linesDeleted.toLocaleString()}</td>
              <td className="numeric">{totals.mrCount.toLocaleString()}</td>
              <td className="numeric">{totals.activeDays.toLocaleString()}</td>
              <td className="numeric">{totals.qaTestsDesigned.toLocaleString()}</td>
              <td className="numeric">{totals.qaTestsExecuted.toLocaleString()}</td>
              <td className="numeric">{totals.qaTestsAutomated.toLocaleString()}</td>
              <td className="numeric">{totals.qaBugs.toLocaleString()}</td>
              <td className="numeric">{totals.leaveDays.toLocaleString()}</td>
            </tr>
          </tfoot>
        </table>
      </div>
    </div>
  );
}
