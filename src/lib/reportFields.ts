import type { ReportRow } from "./types";

export interface ColumnDef {
  key: keyof ReportRow;
  label: string;
  group: "Identity" | "JIRA" | "Baseline/Release" | "Activity" | "QA" | "Leave";
  numeric: boolean;
}

// Column order and grouping for the report table and exports.
export const REPORT_COLUMNS: ColumnDef[] = [
  { key: "project", label: "Project", group: "Identity", numeric: false },
  { key: "sprintNumber", label: "Sprint Number", group: "Identity", numeric: false },
  { key: "resourceName", label: "Resource Name", group: "Identity", numeric: false },
  { key: "vendor", label: "Vendor", group: "Identity", numeric: false },
  { key: "tech", label: "Tech", group: "Identity", numeric: false },
  { key: "totalJiras", label: "Total JIRAs", group: "JIRA", numeric: true },
  { key: "open", label: "Open", group: "JIRA", numeric: true },
  { key: "inProgress", label: "In Progress", group: "JIRA", numeric: true },
  { key: "done", label: "Done", group: "JIRA", numeric: true },
  { key: "blocked", label: "Blocked", group: "JIRA", numeric: true },
  { key: "delayed", label: "Delayed", group: "JIRA", numeric: true },
  { key: "baselineStartDate", label: "Baseline Start Date", group: "Baseline/Release", numeric: false },
  { key: "baselineEndDate", label: "Baseline End Date", group: "Baseline/Release", numeric: false },
  { key: "releaseToUat", label: "Release to UAT", group: "Baseline/Release", numeric: false },
  { key: "codeCommits", label: "Code Commits", group: "Activity", numeric: true },
  { key: "linesAdded", label: "Lines Added", group: "Activity", numeric: true },
  { key: "linesDeleted", label: "Lines Deleted", group: "Activity", numeric: true },
  { key: "mrCount", label: "MRs", group: "Activity", numeric: true },
  { key: "activeDays", label: "Active Days", group: "Activity", numeric: true },
  { key: "qaTestsDesigned", label: "QA Designed", group: "QA", numeric: true },
  { key: "qaTestsExecuted", label: "QA Executed", group: "QA", numeric: true },
  { key: "qaTestsAutomated", label: "QA Automated", group: "QA", numeric: true },
  { key: "qaBugs", label: "QA Bugs", group: "QA", numeric: true },
  { key: "leaveDays", label: "Leave Days", group: "Leave", numeric: true }
];

export function formatCell(value: ReportRow[keyof ReportRow]): string {
  if (value === null || value === undefined) {
    return "-";
  }
  return String(value);
}
