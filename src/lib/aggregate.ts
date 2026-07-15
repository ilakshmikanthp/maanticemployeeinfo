import {
  fetchLeaveCalendar,
  fetchQmetryByUsers,
  fetchTeamActivity,
  fetchUsers,
  fetchVendorDevelopers,
  fetchVendorQa
} from "./dataSources";
import {
  NOT_IN_SOURCE,
  type ReportFilters,
  type ReportResponse,
  type ReportRow,
  type Sprint,
  type UserMember
} from "./types";

function uniqueSprintNames(sprints: Sprint[]): string {
  const names = Array.from(new Set(sprints.map((s) => s.name)));
  return names.length > 0 ? names.join(", ") : NOT_IN_SOURCE;
}

function memberProject(member: UserMember | undefined): string {
  if (!member) {
    return NOT_IN_SOURCE;
  }
  if (member.project_key) {
    return member.project_key;
  }
  if (member.project_keys.length > 0) {
    return member.project_keys.join(", ");
  }
  return NOT_IN_SOURCE;
}

function matchesProject(member: UserMember | undefined, projectKeys: string[]): boolean {
  if (projectKeys.length === 0) {
    return true;
  }
  if (!member) {
    return false;
  }
  const keys = new Set<string>([
    ...(member.project_key ? [member.project_key] : []),
    ...member.project_keys
  ]);
  return projectKeys.some((k) => keys.has(k));
}

export async function buildReport(filters: ReportFilters): Promise<ReportResponse> {
  const { start, end, projectKeys, sprintIds, emails, vendors, includeQmetry } = filters;
  const warnings: string[] = [];

  const vendorParams = {
    start,
    end,
    projectKey: projectKeys.join(","),
    sprintId: sprintIds.join(",")
  };

  const [usersRes, activityRes, devRes, qaRes, leaveRes] = await Promise.all([
    fetchUsers(),
    fetchTeamActivity({ start, end }),
    fetchVendorDevelopers(vendorParams),
    fetchVendorQa(vendorParams),
    fetchLeaveCalendar({ start, end })
  ]);

  const memberByEmail = new Map<string, UserMember>();
  for (const m of usersRes.members) {
    memberByEmail.set(m.email.toLowerCase(), m);
  }

  const activityByEmail = new Map(
    activityRes.users.map((u) => [u.email.toLowerCase(), u])
  );
  const devByEmail = new Map(devRes.developers.map((d) => [d.email.toLowerCase(), d]));
  const qaRows = qaRes.current?.rows ?? [];
  const qaByEmail = new Map(qaRows.map((r) => [r.email.toLowerCase(), r]));

  const leaveCountByEmail = new Map<string, number>();
  for (const l of leaveRes.leaves) {
    const key = l.email.toLowerCase();
    const increment = l.leave_type === "half-day" ? 0.5 : 1;
    leaveCountByEmail.set(key, (leaveCountByEmail.get(key) ?? 0) + increment);
  }

  // Base resource set: anyone with JIRA (developer) or activity data in scope.
  const baseEmails = new Set<string>([...devByEmail.keys(), ...activityByEmail.keys()]);

  const emailFilter = emails && emails.length > 0
    ? new Set(emails.map((e) => e.toLowerCase()))
    : null;
  const vendorFilter = vendors && vendors.length > 0
    ? new Set(vendors.map((v) => v.toLowerCase()))
    : null;

  const sprintNumber = uniqueSprintNames(devRes.sprints);

  const rows: ReportRow[] = [];
  for (const email of baseEmails) {
    const member = memberByEmail.get(email);

    if (emailFilter && !emailFilter.has(email)) {
      continue;
    }
    if (!matchesProject(member, projectKeys)) {
      continue;
    }
    if (vendorFilter) {
      const company = member?.company_name?.toLowerCase() ?? "";
      if (!vendorFilter.has(company)) {
        continue;
      }
    }

    const dev = devByEmail.get(email);
    const activity = activityByEmail.get(email);
    const qa = qaByEmail.get(email);

    const resourceName =
      member?.display_name ?? dev?.name ?? activity?.display_name ?? email;

    rows.push({
      email,
      resourceName,
      project: memberProject(member),
      sprintNumber,
      vendor: member?.company_name ?? null,
      tech: member?.tech ?? dev?.tech ?? activity?.tech ?? null,
      employeeType: member?.employee_type ?? null,
      totalJiras: dev?.total ?? null,
      open: dev?.open ?? null,
      inProgress: dev?.in_progress ?? null,
      done: dev?.done ?? null,
      blocked: dev?.blocked ?? null,
      delayed: dev?.delayed ?? null,
      estEffort: dev?.est_effort ?? null,
      burnedEffort: dev?.burned_effort ?? null,
      baselineStartDate: NOT_IN_SOURCE,
      baselineEndDate: NOT_IN_SOURCE,
      releaseToUat: NOT_IN_SOURCE,
      codeCommits: activity?.totals.commits ?? null,
      linesAdded: activity?.totals.lines_added ?? null,
      linesDeleted: activity?.totals.lines_deleted ?? null,
      mrCount: activity?.totals.mr_count ?? null,
      activeDays: activity?.totals.active_days ?? null,
      qaTestsDesigned: qa?.tcd ?? null,
      qaTestsExecuted: qa?.tce ?? null,
      qaTestsAutomated: qa?.tca ?? null,
      qaBugs: qa?.bugs ?? null,
      leaveDays: leaveCountByEmail.get(email) ?? 0
    });
  }

  rows.sort((a, b) => a.resourceName.localeCompare(b.resourceName));

  if (includeQmetry) {
    try {
      const qmetry = await fetchQmetryByUsers(
        rows.map((r) => r.email),
        { start, end }
      );
      if (Object.keys(qmetry.data).length === 0) {
        warnings.push("QMetry cache returned no data for the selected resources/window.");
      }
    } catch {
      warnings.push("QMetry cache request failed; QA columns fall back to vendor-qa only.");
    }
  }

  if (rows.length === 0) {
    warnings.push("No resources matched the selected filters.");
  }
  warnings.push(
    "Baseline Start/End Date and Release to UAT are not exposed by any API and show as \"" +
      NOT_IN_SOURCE +
      "\"."
  );

  return {
    window: { start, end },
    sprints: devRes.sprints,
    rows,
    generatedAt: new Date().toISOString(),
    warnings
  };
}
