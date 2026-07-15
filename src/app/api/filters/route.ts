import { NextResponse } from "next/server";

import { fetchSprints, fetchUsers } from "@/lib/dataSources";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

// Supplies dropdown options for the filter form (projects, vendors, resources, sprints).
export async function GET(): Promise<NextResponse> {
  try {
    const [users, sprintsRes] = await Promise.all([fetchUsers(), fetchSprints()]);

    const projects = Array.isArray(users.projects)
      ? users.projects
          .filter((p) => Boolean(p?.project_key))
          .map((p) => ({ key: p.project_key, name: p.project_name ?? p.project_key }))
          .sort((a, b) => a.key.localeCompare(b.key))
      : [];

    const vendors = Array.from(
      new Set(
        users.members
          .map((m) => m.company_name)
          .filter((c): c is string => Boolean(c))
      )
    ).sort((a, b) => a.localeCompare(b));

    const resources = users.members
      .filter((m) => !m.deactivated)
      .map((m) => ({
        email: m.email,
        name: m.display_name,
        project: m.project_key,
        vendor: m.company_name,
        roleType: m.role_type
      }))
      .sort((a, b) => a.name.localeCompare(b.name));

    const sprints = Array.isArray(sprintsRes.sprints)
      ? Array.from(
          sprintsRes.sprints
            .filter((s) => Boolean(s?.jira_sprint_id))
            .reduce((map, s) => {
              const existing = map.get(s.jira_sprint_id);
              if (existing) {
                if (s.project_key && !existing.projectKeys.includes(s.project_key)) {
                  existing.projectKeys.push(s.project_key);
                }
              } else {
                map.set(s.jira_sprint_id, {
                  id: s.jira_sprint_id,
                  name: s.sprint_name,
                  start: (s.start_date ?? "").slice(0, 10),
                  end: (s.end_date ?? "").slice(0, 10),
                  state: s.state,
                  projectKeys: s.project_key ? [s.project_key] : []
                });
              }
              return map;
            }, new Map<number, {
              id: number;
              name: string;
              start: string;
              end: string;
              state: string;
              projectKeys: string[];
            }>())
            .values()
        )
      : [];

    return NextResponse.json({ projects, vendors, resources, sprints });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown error";
    return NextResponse.json({ error: `Failed to load filters: ${message}` }, { status: 502 });
  }
}
