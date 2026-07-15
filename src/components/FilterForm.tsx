"use client";

import { useEffect, useState } from "react";

import type { ReportFilters } from "@/lib/types";

interface FilterOptions {
  projects: { key: string; name: string }[];
  vendors: string[];
  resources: { email: string; name: string; project: string | null; vendor: string | null }[];
}

interface FilterFormProps {
  onSubmit: (filters: ReportFilters) => void;
  loading: boolean;
}

const DEFAULT_START = "2026-06-25";
const DEFAULT_END = "2026-07-23";
const DEFAULT_SPRINTS = "236621,245072,245193,241936";

function readMultiSelect(select: HTMLSelectElement): string[] {
  return Array.from(select.selectedOptions).map((o) => o.value);
}

export function FilterForm({ onSubmit, loading }: FilterFormProps): React.JSX.Element {
  const [options, setOptions] = useState<FilterOptions | null>(null);
  const [optionsError, setOptionsError] = useState<string | null>(null);

  const [start, setStart] = useState(DEFAULT_START);
  const [end, setEnd] = useState(DEFAULT_END);
  const [sprintIds, setSprintIds] = useState(DEFAULT_SPRINTS);
  const [projectKeys, setProjectKeys] = useState<string[]>([]);
  const [vendors, setVendors] = useState<string[]>([]);
  const [emails, setEmails] = useState("");
  const [includeQmetry, setIncludeQmetry] = useState(false);

  useEffect(() => {
    let active = true;
    fetch("/api/filters")
      .then(async (res) => {
        if (!res.ok) {
          throw new Error(`Filters request failed (${res.status})`);
        }
        return (await res.json()) as FilterOptions;
      })
      .then((data) => {
        if (active) {
          setOptions(data);
        }
      })
      .catch((err: unknown) => {
        if (active) {
          setOptionsError(err instanceof Error ? err.message : "Failed to load filters");
        }
      });
    return () => {
      active = false;
    };
  }, []);

  const handleSubmit = (event: React.FormEvent): void => {
    event.preventDefault();
    onSubmit({
      start,
      end,
      sprintIds: sprintIds
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean),
      projectKeys,
      vendors,
      emails: emails
        .split(/[\s,;]+/)
        .map((e) => e.trim())
        .filter(Boolean),
      includeQmetry
    });
  };

  return (
    <form className="panel" onSubmit={handleSubmit}>
      <h2>Report Filters</h2>
      {optionsError && <div className="banner warn">Filter options: {optionsError}</div>}
      <div className="filter-grid">
        <div className="field">
          <label htmlFor="start">Start date</label>
          <input
            id="start"
            type="date"
            value={start}
            onChange={(e) => setStart(e.target.value)}
            required
          />
        </div>
        <div className="field">
          <label htmlFor="end">End date</label>
          <input
            id="end"
            type="date"
            value={end}
            onChange={(e) => setEnd(e.target.value)}
            required
          />
        </div>
        <div className="field">
          <label htmlFor="sprints">Sprint IDs (comma-separated)</label>
          <input
            id="sprints"
            type="text"
            value={sprintIds}
            onChange={(e) => setSprintIds(e.target.value)}
            placeholder="236621,245072"
          />
        </div>
        <div className="field">
          <label htmlFor="projects">Projects (multi-select)</label>
          <select
            id="projects"
            multiple
            value={projectKeys}
            onChange={(e) => setProjectKeys(readMultiSelect(e.target))}
          >
            {(options?.projects ?? []).map((p) => (
              <option key={p.key} value={p.key}>
                {p.key} — {p.name}
              </option>
            ))}
          </select>
        </div>
        <div className="field">
          <label htmlFor="vendors">Vendors (multi-select)</label>
          <select
            id="vendors"
            multiple
            value={vendors}
            onChange={(e) => setVendors(readMultiSelect(e.target))}
          >
            {(options?.vendors ?? []).map((v) => (
              <option key={v} value={v}>
                {v}
              </option>
            ))}
          </select>
        </div>
        <div className="field">
          <label htmlFor="emails">Specific resources (emails, optional)</label>
          <textarea
            id="emails"
            value={emails}
            onChange={(e) => setEmails(e.target.value)}
            placeholder="one or more emails, comma or newline separated"
          />
        </div>
      </div>
      <div className="checkbox-row" style={{ marginTop: 14 }}>
        <input
          id="qmetry"
          type="checkbox"
          checked={includeQmetry}
          onChange={(e) => setIncludeQmetry(e.target.checked)}
        />
        <label htmlFor="qmetry">Include QMetry cache lookup (QA test metrics)</label>
      </div>
      <div className="actions">
        <button type="submit" disabled={loading}>
          {loading ? "Generating…" : "Generate Report"}
        </button>
      </div>
    </form>
  );
}
