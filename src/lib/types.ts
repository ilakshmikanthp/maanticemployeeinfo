// Domain types mirroring the analytics API responses (join key across all: `email`).

export interface UserMember {
  id: number;
  email: string;
  display_name: string;
  gitlab_username: string | null;
  project_key: string | null;
  project_keys: string[];
  role: string | null;
  role_type: string | null;
  tech: string | null;
  company_name: string | null;
  employee_type: string | null;
  on_gitlab: boolean;
  deactivated: boolean;
  role_id: number | null;
  role_scope: string | null;
}

export interface ProjectInfo {
  project_key: string;
  project_name: string;
  board_id: number | null;
  open_issues_jql: string | null;
}

export interface UsersResponse {
  members: UserMember[];
  projects: ProjectInfo[];
  project_groups: unknown[];
}

export interface ActivityTotals {
  commits: number;
  lines_added: number;
  lines_deleted: number;
  jira_updates: number;
  active_days: number;
  mr_count: number;
  mr_comments: number;
  commits_with_duplicates: number;
  worklog_seconds: number;
}

export interface TeamActivityUser {
  email: string;
  display_name: string;
  gitlab_username: string | null;
  project_key: string | null;
  project_keys: string[];
  tech: string | null;
  company_name: string | null;
  employee_type: string | null;
  role_type: string | null;
  is_rft: boolean;
  daily: Record<string, unknown>;
  totals: ActivityTotals;
}

export interface TeamActivityResponse {
  window: { start: string; end: string };
  users: TeamActivityUser[];
  total: number;
  limit: number;
  offset: number;
  team_totals: ActivityTotals;
}

export interface Sprint {
  id: number;
  name: string;
  start: string;
  end: string;
}

export interface VendorDeveloper {
  email: string;
  name: string;
  tech: string | null;
  total: number;
  open: number;
  in_progress: number;
  blocked: number;
  delayed: number;
  done: number;
  est_effort: number;
  burned_effort: number;
}

export interface VendorDevelopersResponse {
  window: { start: string; end: string };
  vendor: string | null;
  sprints: Sprint[];
  developers: VendorDeveloper[];
}

export interface VendorQaRow {
  email: string;
  name: string;
  tcd: number;
  tcd_updated: number;
  tce: number;
  tca: number;
  bugs: number;
}

export interface VendorQaResponse {
  window: { start: string; end: string };
  vendor: string | null;
  current: { sprint: Sprint; rows: VendorQaRow[] } | null;
  previous: { sprint: Sprint; rows: VendorQaRow[] } | null;
}

export interface LeaveEntry {
  email: string;
  leave_date: string;
  leave_type: string;
}

export interface LeaveCalendarResponse {
  leaves: LeaveEntry[];
}

export interface QmetryByUsersResponse {
  data: Record<string, unknown>;
  team_totals: Record<string, unknown>;
}

// ---- Report shaping ----

export const NOT_IN_SOURCE = "N/A (not in source)";

export interface ReportRow {
  email: string;
  resourceName: string;
  project: string;
  sprintNumber: string;
  vendor: string | null;
  tech: string | null;
  employeeType: string | null;
  // JIRA (vendor-developers)
  totalJiras: number | null;
  open: number | null;
  inProgress: number | null;
  done: number | null;
  blocked: number | null;
  delayed: number | null;
  estEffort: number | null;
  burnedEffort: number | null;
  // Not available from any endpoint
  baselineStartDate: string;
  baselineEndDate: string;
  releaseToUat: string;
  // Activity (team-activity)
  codeCommits: number | null;
  linesAdded: number | null;
  linesDeleted: number | null;
  mrCount: number | null;
  activeDays: number | null;
  // QA (vendor-qa)
  qaTestsDesigned: number | null;
  qaTestsExecuted: number | null;
  qaTestsAutomated: number | null;
  qaBugs: number | null;
  // Leave
  leaveDays: number;
}

export interface ReportFilters {
  start: string;
  end: string;
  projectKeys: string[];
  sprintIds: string[];
  emails?: string[];
  vendors?: string[];
  includeQmetry?: boolean;
}

export interface ReportResponse {
  window: { start: string; end: string };
  sprints: Sprint[];
  rows: ReportRow[];
  generatedAt: string;
  warnings: string[];
}
