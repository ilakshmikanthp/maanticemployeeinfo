"use client";

import { useEffect, useMemo, useState } from "react";

import { useLoading } from "@/components/LoadingProvider";
import { NOT_IN_SOURCE, type ReportFilters, type ReportRow, type TicketDetailRow } from "@/lib/types";

interface StoriesTableProps {
  rows: ReportRow[];
  filters: ReportFilters | null;
}

interface ResourceMeta {
  name: string;
  vendor: string | null;
  tech: string | null;
  project: string;
  sprintNumber: string;
}

interface BulkStoriesResponse {
  rows: TicketDetailRow[];
  errors: string[];
}

function projectOf(storyKey: string): string {
  const dash = storyKey.indexOf("-");
  return dash > 0 ? storyKey.slice(0, dash) : storyKey || NOT_IN_SOURCE;
}

function fmtDate(value: string | null): string {
  if (!value) {
    return NOT_IN_SOURCE;
  }
  return value.length > 10 ? value.slice(0, 10) : value;
}

function stateChip(row: TicketDetailRow): React.JSX.Element {
  if (row.done) {
    return <span className="acc-chip ok">Done</span>;
  }
  if (row.delayed) {
    return <span className="acc-chip danger">Delayed</span>;
  }
  return <span className="acc-chip">In progress</span>;
}

export function StoriesTable({ rows, filters }: StoriesTableProps): React.JSX.Element {
  const { apiFetch } = useLoading();
  const [stories, setStories] = useState<TicketDetailRow[] | null>(null);
  const [errors, setErrors] = useState<string[]>([]);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [query, setQuery] = useState("");

  const metaByEmail = useMemo(() => {
    const map = new Map<string, ResourceMeta>();
    for (const r of rows) {
      map.set(r.email.toLowerCase(), {
        name: r.resourceName,
        vendor: r.vendor,
        tech: r.tech,
        project: r.project,
        sprintNumber: r.sprintNumber
      });
    }
    return map;
  }, [rows]);

  useEffect(() => {
    if (!filters || rows.length === 0) {
      return;
    }
    let active = true;
    setLoading(true);
    setLoadError(null);
    apiFetch("/api/stories-all", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        start: filters.start,
        end: filters.end,
        projectKeys: filters.projectKeys,
        sprintIds: filters.sprintIds,
        emails: rows.map((r) => r.email)
      })
    })
      .then(async (res) => {
        const data = (await res.json()) as BulkStoriesResponse & { error?: string };
        if (!res.ok) {
          throw new Error(data.error ?? `Request failed (${res.status})`);
        }
        if (active) {
          setStories(data.rows ?? []);
          setErrors(data.errors ?? []);
        }
      })
      .catch((err: unknown) => {
        if (active) {
          setLoadError(err instanceof Error ? err.message : "Failed to load stories");
          setStories([]);
        }
      })
      .finally(() => {
        if (active) {
          setLoading(false);
        }
      });
    return () => {
      active = false;
    };
  }, [apiFetch, filters, rows]);

  const filtered = useMemo(() => {
    const list = stories ?? [];
    const q = query.trim().toLowerCase();
    const matched = q
      ? list.filter((s) =>
          `${s.subtask_key} ${s.story_key} ${s.summary} ${s.owner_name} ${s.status} ${s.issue_type}`
            .toLowerCase()
            .includes(q)
        )
      : list;
    return [...matched].sort((a, b) => {
      const an = a.owner_name || a.owner_email;
      const bn = b.owner_name || b.owner_email;
      if (an !== bn) {
        return an.localeCompare(bn);
      }
      return (a.subtask_key || a.story_key).localeCompare(b.subtask_key || b.story_key);
    });
  }, [stories, query]);

  return (
    <div className="panel">
      {loadError && <div className="banner error">{loadError}</div>}
      {errors.length > 0 && (
        <div className="banner warn">
          {errors.length} resource(s) failed to load stories.
        </div>
      )}
      <div className="report-toolbar">
        <input
          className="report-search"
          type="search"
          placeholder="Filter by story, summary, resource, status…"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        <span className="report-count">
          {loading ? "Loading stories…" : `${filtered.length} stories`}
        </span>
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
              <th>Story / Subtask</th>
              <th>Summary</th>
              <th>Status</th>
              <th>Type</th>
              <th className="numeric">Planned</th>
              <th className="numeric">Burned</th>
              <th>Baseline Start</th>
              <th>Baseline End (Deadline)</th>
              <th>State</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((s, i) => {
              const meta = metaByEmail.get(s.owner_email.toLowerCase());
              const project = meta?.project ?? projectOf(s.story_key || s.subtask_key);
              return (
                <tr key={`${s.owner_email}-${s.subtask_key || s.story_key}-${i}`}>
                  <td className="sticky-col">{project}</td>
                  <td>{meta?.sprintNumber ?? NOT_IN_SOURCE}</td>
                  <td>{meta?.name ?? s.owner_name}</td>
                  <td>{meta?.vendor ?? "—"}</td>
                  <td>{meta?.tech ?? s.owner_tech ?? "—"}</td>
                  <td>
                    <strong>{s.subtask_key}</strong>
                    {s.story_key && s.story_key !== s.subtask_key ? (
                      <>
                        {" "}
                        <span className="na">({s.story_key})</span>
                      </>
                    ) : null}
                  </td>
                  <td>{s.summary}</td>
                  <td>{s.status}</td>
                  <td>{s.issue_type}</td>
                  <td className="numeric">{s.planned_effort}</td>
                  <td className="numeric">{s.burned_effort}</td>
                  <td>
                    <span className="na">{NOT_IN_SOURCE}</span>
                  </td>
                  <td>{fmtDate(s.deadline)}</td>
                  <td>{stateChip(s)}</td>
                </tr>
              );
            })}
            {!loading && filtered.length === 0 && (
              <tr>
                <td colSpan={14} className="empty-cell">
                  No stories found for the selected resources and window.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
