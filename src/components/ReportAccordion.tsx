"use client";

import { useCallback, useMemo, useState } from "react";

import { useLoading } from "@/components/LoadingProvider";
import { DailyActivity } from "@/components/DailyActivity";
import {
  NOT_IN_SOURCE,
  type ReportFilters,
  type ReportRow,
  type TicketDetailRow,
  type TicketDetails
} from "@/lib/types";

interface ReportAccordionProps {
  rows: ReportRow[];
  filters: ReportFilters | null;
}

interface StoriesState {
  loading: boolean;
  error: string | null;
  rows: TicketDetailRow[] | null;
}

function num(value: number | null): number {
  return typeof value === "number" ? value : 0;
}

function na(value: string): React.JSX.Element | string {
  return value === NOT_IN_SOURCE ? <span className="na">{value}</span> : value;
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

export function ReportAccordion({ rows, filters }: ReportAccordionProps): React.JSX.Element {
  const { apiFetch } = useLoading();
  const [query, setQuery] = useState("");
  const [openEmails, setOpenEmails] = useState<Set<string>>(new Set());
  const [openProjects, setOpenProjects] = useState<Set<string>>(new Set());
  const [stories, setStories] = useState<Record<string, StoriesState>>({});

  const loadStories = useCallback(
    async (email: string): Promise<void> => {
      if (!filters) {
        return;
      }
      setStories((prev) => ({
        ...prev,
        [email]: { loading: true, error: null, rows: prev[email]?.rows ?? null }
      }));
      try {
        const res = await apiFetch("/api/stories", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            start: filters.start,
            end: filters.end,
            projectKeys: filters.projectKeys,
            sprintIds: filters.sprintIds,
            email
          })
        });
        const data = (await res.json()) as TicketDetails & { error?: string };
        if (!res.ok) {
          throw new Error(data.error ?? `Request failed (${res.status})`);
        }
        setStories((prev) => ({
          ...prev,
          [email]: { loading: false, error: null, rows: data.rows ?? [] }
        }));
      } catch (err: unknown) {
        setStories((prev) => ({
          ...prev,
          [email]: {
            loading: false,
            error: err instanceof Error ? err.message : "Failed to load stories",
            rows: null
          }
        }));
      }
    },
    [apiFetch, filters]
  );

  const toggleEmail = useCallback(
    (email: string): void => {
      setOpenEmails((prev) => {
        const next = new Set(prev);
        if (next.has(email)) {
          next.delete(email);
        } else {
          next.add(email);
          if (!stories[email] || (!stories[email].rows && !stories[email].loading)) {
            void loadStories(email);
          }
        }
        return next;
      });
    },
    [stories, loadStories]
  );

  const sorted = useMemo(() => {
    const copy = [...rows];
    copy.sort((a, b) => a.resourceName.localeCompare(b.resourceName));
    return copy;
  }, [rows]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) {
      return sorted;
    }
    return sorted.filter(
      (r) =>
        r.resourceName.toLowerCase().includes(q) ||
        r.email.toLowerCase().includes(q) ||
        (r.vendor ?? "").toLowerCase().includes(q) ||
        r.project.toLowerCase().includes(q)
    );
  }, [sorted, query]);

  const toggle = (
    setter: React.Dispatch<React.SetStateAction<Set<string>>>,
    key: string
  ): void => {
    setter((prev) => {
      const next = new Set(prev);
      if (next.has(key)) {
        next.delete(key);
      } else {
        next.add(key);
      }
      return next;
    });
  };

  const expandAll = (): void => {
    setOpenEmails(new Set(filtered.map((r) => r.email)));
  };

  const collapseAll = (): void => {
    setOpenEmails(new Set());
    setOpenProjects(new Set());
  };

  return (
    <div className="acc-root">
      <div className="acc-toolbar">
        <input
          className="acc-search"
          type="search"
          placeholder="Search by resource, email, vendor, or project…"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        <span className="acc-count">
          {filtered.length} of {rows.length} resources
        </span>
        <div className="acc-toolbar-actions">
          <button type="button" className="secondary" onClick={expandAll}>
            Expand all
          </button>
          <button type="button" className="secondary" onClick={collapseAll}>
            Collapse all
          </button>
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="banner warn">No resources match “{query}”.</div>
      ) : (
        <ul className="acc-list">
          {filtered.map((row) => {
            const empOpen = openEmails.has(row.email);
            const state = stories[row.email];
            return (
              <li key={row.email} className="acc-item acc-emp">
                <button
                  type="button"
                  className="acc-header"
                  aria-expanded={empOpen}
                  onClick={() => toggleEmail(row.email)}
                >
                  <span className={`acc-caret ${empOpen ? "open" : ""}`}>▸</span>
                  <span className="acc-title">{row.resourceName}</span>
                  <span className="acc-sub">
                    {row.vendor ? <span className="badge">{row.vendor}</span> : null}
                    {row.tech ? <span className="badge">{row.tech}</span> : null}
                  </span>
                  <span className="acc-metrics">
                    <span className="acc-chip">{num(row.totalJiras)} JIRAs</span>
                    <span className="acc-chip ok">{num(row.done)} done</span>
                    <span className="acc-chip">{num(row.inProgress)} in progress</span>
                    {num(row.blocked) > 0 && (
                      <span className="acc-chip danger">{num(row.blocked)} blocked</span>
                    )}
                    {row.leaveDays > 0 && (
                      <span className="acc-chip warn">{row.leaveDays} leave</span>
                    )}
                  </span>
                </button>

                {empOpen && (
                  <div className="acc-body">
                    <h4 className="acc-stories-title">JIRA Summary (across selected sprints)</h4>
                    <div className="acc-stats">
                      <Stat label="Total JIRAs" value={num(row.totalJiras)} />
                      <Stat label="Open" value={num(row.open)} />
                      <Stat label="In Progress" value={num(row.inProgress)} />
                      <Stat label="Done" value={num(row.done)} />
                      <Stat label="Blocked" value={num(row.blocked)} />
                      <Stat label="Delayed" value={num(row.delayed)} />
                      <Stat label="Est. Effort" value={num(row.estEffort)} />
                      <Stat label="Burned Effort" value={num(row.burnedEffort)} />
                    </div>

                    <h4 className="acc-stories-title">Code Activity (GitLab)</h4>
                    <div className="acc-stats">
                      <Stat label="Code Commits" value={num(row.codeCommits)} />
                      <Stat label="Lines Added" value={num(row.linesAdded)} />
                      <Stat label="Lines Deleted" value={num(row.linesDeleted)} />
                      <Stat
                        label="Net Lines"
                        value={num(row.linesAdded) - num(row.linesDeleted)}
                      />
                      <Stat label="Merge Requests" value={num(row.mrCount)} />
                      <Stat label="Active Days" value={num(row.activeDays)} />
                    </div>

                    <h4 className="acc-stories-title">QA Activity</h4>
                    <div className="acc-stats">
                      <Stat label="Tests Designed" value={num(row.qaTestsDesigned)} />
                      <Stat label="Tests Executed" value={num(row.qaTestsExecuted)} />
                      <Stat label="Tests Automated" value={num(row.qaTestsAutomated)} />
                      <Stat label="Bugs" value={num(row.qaBugs)} />
                    </div>

                    <DailyActivity
                      email={row.email}
                      gitlabUsername={row.gitlabUsername}
                      filters={filters}
                    />

                    {state?.loading && <p className="acc-hint">Loading stories…</p>}
                    {state?.error && <div className="banner error">{state.error}</div>}

                    {state?.rows && state.rows.length === 0 && (
                      <div className="banner warn">
                        No JIRA stories returned for this resource in the selected window.
                      </div>
                    )}

                    {state?.rows && state.rows.length > 0 && (
                      <ul className="acc-list">
                        {Array.from(groupByProject(state.rows).entries()).map(
                          ([project, storyRows]) => {
                            const projKey = `${row.email}::${project}`;
                            const projOpen = openProjects.has(projKey);
                            return (
                              <li key={projKey} className="acc-item acc-proj">
                                <button
                                  type="button"
                                  className="acc-header"
                                  aria-expanded={projOpen}
                                  onClick={() => toggle(setOpenProjects, projKey)}
                                >
                                  <span className={`acc-caret ${projOpen ? "open" : ""}`}>▸</span>
                                  <span className="acc-label">Project</span>
                                  <span className="acc-title">{na(project)}</span>
                                  <span className="acc-metrics">
                                    <span className="acc-chip">{storyRows.length} stories</span>
                                  </span>
                                </button>

                                {projOpen && (
                                  <div className="acc-body">
                                    <div className="table-wrap">
                                      <table>
                                        <thead>
                                          <tr>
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
                                          {storyRows.map((s) => (
                                            <tr key={s.subtask_key || s.story_key}>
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
                                              <td>{na(NOT_IN_SOURCE)}</td>
                                              <td>{na(fmtDate(s.deadline))}</td>
                                              <td>
                                                {s.done ? (
                                                  <span className="acc-chip ok">Done</span>
                                                ) : s.delayed ? (
                                                  <span className="acc-chip danger">Delayed</span>
                                                ) : (
                                                  <span className="acc-chip">In progress</span>
                                                )}
                                              </td>
                                            </tr>
                                          ))}
                                        </tbody>
                                      </table>
                                    </div>
                                  </div>
                                )}
                              </li>
                            );
                          }
                        )}
                      </ul>
                    )}
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

function groupByProject(rows: TicketDetailRow[]): Map<string, TicketDetailRow[]> {
  const map = new Map<string, TicketDetailRow[]>();
  for (const r of rows) {
    const project = projectOf(r.story_key || r.subtask_key);
    const list = map.get(project) ?? [];
    list.push(r);
    map.set(project, list);
  }
  return new Map(Array.from(map.entries()).sort((a, b) => a[0].localeCompare(b[0])));
}

function Stat({ label, value }: { label: string; value: number }): React.JSX.Element {
  return (
    <div className="acc-stat">
      <span className="acc-stat-value">{value}</span>
      <span className="acc-stat-label">{label}</span>
    </div>
  );
}
