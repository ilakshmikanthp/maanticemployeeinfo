"use client";

import { useMemo } from "react";
import type { ApexOptions } from "apexcharts";

import { Chart, baseChartOptions, CHART_PALETTE } from "@/components/Chart";
import type { ReportRow } from "@/lib/types";

interface VendorDashboardProps {
  rows: ReportRow[];
}

function n(value: number | null): number {
  return typeof value === "number" ? value : 0;
}

interface GroupAgg {
  key: string;
  resources: number;
  totalJiras: number;
  done: number;
  open: number;
  inProgress: number;
  blocked: number;
  delayed: number;
  commits: number;
  linesAdded: number;
  linesDeleted: number;
  mrs: number;
  qaDesigned: number;
  qaExecuted: number;
  qaAutomated: number;
  qaBugs: number;
  leaveDays: number;
}

function emptyAgg(key: string): GroupAgg {
  return {
    key,
    resources: 0,
    totalJiras: 0,
    done: 0,
    open: 0,
    inProgress: 0,
    blocked: 0,
    delayed: 0,
    commits: 0,
    linesAdded: 0,
    linesDeleted: 0,
    mrs: 0,
    qaDesigned: 0,
    qaExecuted: 0,
    qaAutomated: 0,
    qaBugs: 0,
    leaveDays: 0
  };
}

function accumulate(agg: GroupAgg, r: ReportRow): void {
  agg.resources += 1;
  agg.totalJiras += n(r.totalJiras);
  agg.done += n(r.done);
  agg.open += n(r.open);
  agg.inProgress += n(r.inProgress);
  agg.blocked += n(r.blocked);
  agg.delayed += n(r.delayed);
  agg.commits += n(r.codeCommits);
  agg.linesAdded += n(r.linesAdded);
  agg.linesDeleted += n(r.linesDeleted);
  agg.mrs += n(r.mrCount);
  agg.qaDesigned += n(r.qaTestsDesigned);
  agg.qaExecuted += n(r.qaTestsExecuted);
  agg.qaAutomated += n(r.qaTestsAutomated);
  agg.qaBugs += n(r.qaBugs);
  agg.leaveDays += n(r.leaveDays);
}

function groupBy(rows: ReportRow[], pick: (r: ReportRow) => string): GroupAgg[] {
  const map = new Map<string, GroupAgg>();
  for (const r of rows) {
    const key = pick(r) || "—";
    const agg = map.get(key) ?? emptyAgg(key);
    accumulate(agg, r);
    map.set(key, agg);
  }
  return Array.from(map.values()).sort((a, b) => b.totalJiras - a.totalJiras);
}

function Kpi({
  label,
  value,
  sub,
  tone
}: {
  label: string;
  value: string;
  sub?: string;
  tone?: "ok" | "warn" | "danger" | "info";
}): React.JSX.Element {
  return (
    <div className={`kpi-card${tone ? ` kpi-${tone}` : ""}`}>
      <span className="kpi-label">{label}</span>
      <span className="kpi-value">{value}</span>
      {sub && <span className="kpi-sub">{sub}</span>}
    </div>
  );
}

export function VendorDashboard({ rows }: VendorDashboardProps): React.JSX.Element {
  const totals = useMemo(() => {
    const agg = emptyAgg("all");
    for (const r of rows) {
      accumulate(agg, r);
    }
    return agg;
  }, [rows]);

  const byVendor = useMemo(() => groupBy(rows, (r) => r.vendor ?? "Unknown"), [rows]);
  const byTech = useMemo(() => groupBy(rows, (r) => r.tech ?? "Unknown"), [rows]);
  const byProject = useMemo(() => groupBy(rows, (r) => r.project), [rows]);

  const donePct = totals.totalJiras > 0 ? Math.round((totals.done / totals.totalJiras) * 100) : 0;

  // Chart: JIRA status distribution (donut)
  const statusDonut: ApexOptions = baseChartOptions({
    labels: ["Open", "In Progress", "Done", "Blocked", "Delayed"],
    colors: ["#0ea5e9", "#f59e0b", "#22c55e", "#ef4444", "#a855f7"],
    legend: { position: "bottom", labels: { colors: "#9aa4b2" } },
    plotOptions: {
      pie: {
        donut: {
          size: "68%",
          labels: {
            show: true,
            total: { show: true, label: "Total JIRAs", color: "#9aa4b2" }
          }
        }
      }
    }
  });
  const statusSeries = [
    totals.open,
    totals.inProgress,
    totals.done,
    totals.blocked,
    totals.delayed
  ];

  // Chart: JIRAs by vendor (stacked bar done vs remaining)
  const vendorBar: ApexOptions = baseChartOptions({
    chart: { stacked: true, toolbar: { show: false } },
    colors: ["#22c55e", "#37b3ab"],
    plotOptions: { bar: { horizontal: true, borderRadius: 4, barHeight: "60%" } },
    xaxis: { categories: byVendor.map((v) => v.key) },
    legend: { position: "top", labels: { colors: "#9aa4b2" } }
  });
  const vendorSeries = [
    { name: "Done", data: byVendor.map((v) => v.done) },
    { name: "Remaining", data: byVendor.map((v) => Math.max(v.totalJiras - v.done, 0)) }
  ];

  // Chart: commits by tech (bar)
  const techBar: ApexOptions = baseChartOptions({
    colors: [CHART_PALETTE[0]],
    plotOptions: { bar: { borderRadius: 4, columnWidth: "50%" } },
    xaxis: { categories: byTech.map((t) => t.key) }
  });
  const techSeries = [{ name: "Commits", data: byTech.map((t) => t.commits) }];

  // Chart: QA activity by project (grouped bar)
  const qaBar: ApexOptions = baseChartOptions({
    colors: ["#6366f1", "#22c55e", "#0ea5e9", "#ef4444"],
    plotOptions: { bar: { borderRadius: 3, columnWidth: "70%" } },
    xaxis: { categories: byProject.map((p) => p.key) },
    legend: { position: "top", labels: { colors: "#9aa4b2" } }
  });
  const qaSeries = [
    { name: "Designed", data: byProject.map((p) => p.qaDesigned) },
    { name: "Executed", data: byProject.map((p) => p.qaExecuted) },
    { name: "Automated", data: byProject.map((p) => p.qaAutomated) },
    { name: "Bugs", data: byProject.map((p) => p.qaBugs) }
  ];

  return (
    <div className="dashboard">
      <div className="kpi-grid">
        <Kpi label="Resources" value={totals.resources.toLocaleString()} tone="info" />
        <Kpi
          label="Total JIRAs"
          value={totals.totalJiras.toLocaleString()}
          sub={`${totals.done.toLocaleString()} done`}
        />
        <Kpi label="Completion" value={`${donePct}%`} sub="done / total" tone="ok" />
        <Kpi
          label="Blocked / Delayed"
          value={(totals.blocked + totals.delayed).toLocaleString()}
          sub={`${totals.blocked} blocked · ${totals.delayed} delayed`}
          tone="danger"
        />
        <Kpi label="Code Commits" value={totals.commits.toLocaleString()} sub={`${totals.mrs} MRs`} />
        <Kpi
          label="Lines Changed"
          value={`+${totals.linesAdded.toLocaleString()}`}
          sub={`-${totals.linesDeleted.toLocaleString()} deleted`}
        />
        <Kpi
          label="QA Executed"
          value={totals.qaExecuted.toLocaleString()}
          sub={`${totals.qaDesigned} designed · ${totals.qaAutomated} auto`}
        />
        <Kpi label="QA Bugs" value={totals.qaBugs.toLocaleString()} tone="warn" />
        <Kpi label="Leave Days" value={totals.leaveDays.toLocaleString()} />
      </div>

      <div className="chart-grid">
        <div className="chart-card">
          <h3>JIRA Status Distribution</h3>
          <Chart type="donut" series={statusSeries} options={statusDonut} height={320} />
        </div>
        <div className="chart-card">
          <h3>JIRAs by Vendor (Done vs Remaining)</h3>
          <Chart
            type="bar"
            series={vendorSeries}
            options={vendorBar}
            height={Math.max(260, byVendor.length * 42)}
          />
        </div>
        <div className="chart-card">
          <h3>Code Commits by Tech</h3>
          <Chart type="bar" series={techSeries} options={techBar} height={300} />
        </div>
        <div className="chart-card">
          <h3>QA Activity by Project</h3>
          <Chart type="bar" series={qaSeries} options={qaBar} height={300} />
        </div>
      </div>

      <div className="panel">
        <h3>Vendor Breakdown</h3>
        <div className="table-scroll">
          <table className="report-table">
            <thead>
              <tr>
                <th className="sticky-col">Vendor</th>
                <th className="numeric">Resources</th>
                <th className="numeric">Total JIRAs</th>
                <th className="numeric">Done</th>
                <th className="numeric">Done %</th>
                <th className="numeric">Blocked</th>
                <th className="numeric">Delayed</th>
                <th className="numeric">Commits</th>
                <th className="numeric">MRs</th>
                <th className="numeric">QA Executed</th>
                <th className="numeric">QA Bugs</th>
                <th className="numeric">Leave Days</th>
              </tr>
            </thead>
            <tbody>
              {byVendor.map((v) => (
                <tr key={v.key}>
                  <td className="sticky-col">{v.key}</td>
                  <td className="numeric">{v.resources}</td>
                  <td className="numeric">{v.totalJiras.toLocaleString()}</td>
                  <td className="numeric">{v.done.toLocaleString()}</td>
                  <td className="numeric">
                    {v.totalJiras > 0 ? Math.round((v.done / v.totalJiras) * 100) : 0}%
                  </td>
                  <td className="numeric">{v.blocked.toLocaleString()}</td>
                  <td className="numeric">{v.delayed.toLocaleString()}</td>
                  <td className="numeric">{v.commits.toLocaleString()}</td>
                  <td className="numeric">{v.mrs.toLocaleString()}</td>
                  <td className="numeric">{v.qaExecuted.toLocaleString()}</td>
                  <td className="numeric">{v.qaBugs.toLocaleString()}</td>
                  <td className="numeric">{v.leaveDays.toLocaleString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
