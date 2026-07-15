import { NextResponse } from "next/server";

import { fetchUsers } from "@/lib/dataSources";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

// Supplies dropdown options for the filter form (projects, vendors, resources).
export async function GET(): Promise<NextResponse> {
  try {
    const users = await fetchUsers();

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

    return NextResponse.json({ projects, vendors, resources });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown error";
    return NextResponse.json({ error: `Failed to load filters: ${message}` }, { status: 502 });
  }
}
