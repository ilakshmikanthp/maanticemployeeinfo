"use client";

import { useState } from "react";

import { useLoading } from "@/components/LoadingProvider";
import type { ActivityByDateResponse, ReportFilters } from "@/lib/types";

interface DailyActivityProps {
  email: string;
  gitlabUsername: string | null;
  filters: ReportFilters | null;
}

function hoursFromSeconds(seconds: number): string {
  const h = seconds / 3600;
  return `${Number.isInteger(h) ? h : h.toFixed(2)}h`;
}

export function DailyActivity({ email, gitlabUsername, filters }: DailyActivityProps): React.JSX.Element {
  const { apiFetch } = useLoading();
  const [date, setDate] = useState(filters?.start ?? "");
  const [data, setData] = useState<ActivityByDateResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loaded, setLoaded] = useState(false);

  const load = async (forDate: string): Promise<void> => {
    if (!forDate) {
      return;
    }
    setError(null);
    try {
      const res = await apiFetch("/api/activity-by-date", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, gitlabUser: gitlabUsername ?? "", date: forDate })
      });
      const json = (await res.json()) as ActivityByDateResponse & { error?: string };
      if (!res.ok) {
        throw new Error(json.error ?? `Request failed (${res.status})`);
      }
      setData(json);
      setLoaded(true);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to load activity");
      setData(null);
      setLoaded(true);
    }
  };

  const commits = data?.commits?.commits ?? [];
  const mergeRequests = data?.commits?.merge_requests ?? [];
  const totalAdded = commits.reduce((s, c) => s + (c.total_lines_added ?? 0), 0);
  const totalDeleted = commits.reduce((s, c) => s + (c.total_lines_deleted ?? 0), 0);
  const totalFiles = commits.reduce((s, c) => s + (c.files_count ?? 0), 0);

  return (
    <div className="daily">
      <h4 className="acc-stories-title">Daily Activity</h4>
      <div className="daily-controls">
        <label htmlFor={`date-${email}`}>Date</label>
        <input
          id={`date-${email}`}
          type="date"
          value={date}
          min={filters?.start}
          max={filters?.end}
          onChange={(e) => setDate(e.target.value)}
        />
        <button type="button" className="secondary" onClick={() => void load(date)}>
          Load activity
        </button>
      </div>

      {error && <div className="banner error">{error}</div>}

      {data?.errors && data.errors.length > 0 && (
        <div className="banner warn">Some sources failed: {data.errors.join("; ")}</div>
      )}

      {loaded && !error && data && (
        <>
          <div className="acc-stats">
            <StatBox label="Commits" value={commits.length} />
            <StatBox label="Lines Added" value={totalAdded} />
            <StatBox label="Lines Deleted" value={totalDeleted} />
            <StatBox label="Files Touched" value={totalFiles} />
            <StatBox label="Merge Requests" value={mergeRequests.length} />
            <StatBox label="JIRA Issues" value={data.jira?.totals.issues ?? 0} />
            <StatBox label="Worklogs" value={data.jira?.totals.worklogs ?? 0} />
            <StatBox label="Status Changes" value={data.jira?.totals.status_changes ?? 0} />
            <StatBox label="QA Designed" value={data.qmetry?.totals.designed ?? 0} />
            <StatBox label="QA Executed" value={data.qmetry?.totals.executed ?? 0} />
            <StatBox label="QA Updated" value={data.qmetry?.totals.updated ?? 0} />
          </div>

          {commits.length > 0 && (
            <div className="daily-block">
              <h5 className="daily-title">Commits</h5>
              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>Story</th>
                      <th>Message</th>
                      <th className="numeric">Files</th>
                      <th className="numeric">+Added</th>
                      <th className="numeric">-Deleted</th>
                      <th>Time</th>
                    </tr>
                  </thead>
                  <tbody>
                    {commits.map((c) => (
                      <tr key={c.commit_id}>
                        <td>{c.subtask_key ?? "-"}</td>
                        <td>
                          {c.url ? (
                            <a href={c.url} target="_blank" rel="noreferrer">
                              {c.commit_message}
                            </a>
                          ) : (
                            c.commit_message
                          )}
                        </td>
                        <td className="numeric">{c.files_count}</td>
                        <td className="numeric">{c.total_lines_added}</td>
                        <td className="numeric">{c.total_lines_deleted}</td>
                        <td>{c.committed_at?.slice(11, 16) ?? "-"}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {data.jira && data.jira.issues.length > 0 && (
            <div className="daily-block">
              <h5 className="daily-title">JIRA Updates</h5>
              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>Issue</th>
                      <th>Summary</th>
                      <th>Status Changes</th>
                      <th>Worklog</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.jira.issues.map((it) => (
                      <tr key={it.issue.key}>
                        <td>
                          {it.issue.jira_url ? (
                            <a href={it.issue.jira_url} target="_blank" rel="noreferrer">
                              {it.issue.key}
                            </a>
                          ) : (
                            it.issue.key
                          )}
                        </td>
                        <td>{it.issue.summary}</td>
                        <td>
                          {it.status_changes.length > 0
                            ? it.status_changes
                                .map((sc) => `${sc.from_status} → ${sc.to_status}`)
                                .join(", ")
                            : "-"}
                        </td>
                        <td>
                          {it.worklogs.length > 0
                            ? it.worklogs
                                .map((w) => hoursFromSeconds(w.time_spent_seconds))
                                .join(", ")
                            : "-"}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {commits.length === 0 &&
            (!data.jira || data.jira.issues.length === 0) &&
            (data.qmetry?.totals.designed ?? 0) === 0 &&
            (data.qmetry?.totals.executed ?? 0) === 0 && (
              <div className="banner warn">No activity recorded on {data.date}.</div>
            )}
        </>
      )}
    </div>
  );
}

function StatBox({ label, value }: { label: string; value: number }): React.JSX.Element {
  return (
    <div className="acc-stat">
      <span className="acc-stat-value">{value}</span>
      <span className="acc-stat-label">{label}</span>
    </div>
  );
}
