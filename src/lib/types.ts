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

export interface SprintListItem {
  jira_sprint_id: number;
  sprint_name: string;
  start_date: string;
  end_date: string;
  complete_date: string | null;
  state: string;
  project_key: string | null;
}

export interface SprintsListResponse {
  sprints: SprintListItem[];
  total: number;
  limit: number;
  offset: number;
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

export interface TicketDetailRow {
  subtask_key: string;
  story_key: string;
  summary: string;
  status: string;
  issue_type: string;
  owner_email: string;
  owner_name: string;
  owner_tech: string | null;
  planned_effort: number;
  burned_effort: number;
  workflow_bucket: string;
  done: boolean;
  delayed: boolean;
  deadline: string | null;
}

export interface TicketDetails {
  metric: string;
  email: string;
  rows: TicketDetailRow[];
  totals: { tickets: number; effort: number; burned: number; done: number };
}

export interface VendorDevelopersResponse {
  window: { start: string; end: string };
  vendor: string | null;
  sprints: Sprint[];
  developers: VendorDeveloper[];
  ticket_details?: TicketDetails;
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

// ---- Per-date activity (drilldown) ----

export interface CommitFile {
  filename: string;
  file_type: string | null;
  change_type: string | null;
  lines_added: number;
  lines_changed: number;
  lines_deleted: number;
}

export interface CommitDetail {
  commit_id: string;
  subtask_key: string | null;
  commit_message: string;
  committed_at: string;
  url: string | null;
  branch: string | null;
  project_name: string | null;
  files_count: number;
  total_lines_added: number;
  total_lines_deleted: number;
  lines_changed: number;
  files?: CommitFile[];
}

export interface UserCommitsByDateResponse {
  scope: Record<string, unknown>;
  commits: CommitDetail[];
  merge_requests: unknown[];
}

export interface JiraWorklog {
  worklog_id: string;
  issue_key: string;
  started_at: string;
  time_spent_seconds: number;
  comment: string | null;
  author_email: string;
}

export interface JiraStatusChange {
  id: number;
  issue_key: string;
  from_status: string;
  to_status: string;
  changed_at: string;
  author_email: string;
}

export interface JiraIssueUpdate {
  issue: {
    key: string;
    summary: string;
    status: string;
    issue_type: string;
    jira_url: string | null;
    assignee_email: string | null;
    parent_story_key?: string;
  };
  comments: unknown[];
  worklogs: JiraWorklog[];
  status_changes: JiraStatusChange[];
}

export interface UserJiraUpdatesByDateResponse {
  scope: Record<string, unknown>;
  totals: { comments: number; worklogs: number; status_changes: number; issues: number };
  issues: JiraIssueUpdate[];
}

export interface QmetryActivityByDateResponse {
  email: string;
  date: string;
  designed: unknown[];
  updated: unknown[];
  executions: unknown[];
  comments: unknown[];
  totals: { designed: number; updated: number; executed: number; commented: number };
}

export interface ActivityByDateResponse {
  date: string;
  commits: UserCommitsByDateResponse | null;
  jira: UserJiraUpdatesByDateResponse | null;
  qmetry: QmetryActivityByDateResponse | null;
  errors: string[];
}

// ---- Report shaping ----

export const NOT_IN_SOURCE = "N/A (not in source)";

export interface ReportRow {
  email: string;
  resourceName: string;
  gitlabUsername: string | null;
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
}

export interface ReportResponse {
  window: { start: string; end: string };
  sprints: Sprint[];
  rows: ReportRow[];
  generatedAt: string;
  warnings: string[];
}
