"use client";

import { useEffect, useMemo, useState } from "react";

import { useLoading } from "@/components/LoadingProvider";
import { MultiChipSelect, type ChipOption } from "@/components/MultiChipSelect";
import type { ReportFilters } from "@/lib/types";

interface SprintOption {
  id: number;
  name: string;
  start: string;
  end: string;
  state: string;
  projectKeys: string[];
}

interface FilterOptions {
  projects: { key: string; name: string }[];
  vendors: string[];
  resources: { email: string; name: string; project: string | null; vendor: string | null }[];
  sprints: SprintOption[];
}

interface FilterFormProps {
  onSubmit: (filters: ReportFilters) => void;
  loading: boolean;
}

const DEFAULT_START = "2026-06-25";
const DEFAULT_END = "2026-07-23";
const DEFAULT_VENDOR = process.env.NEXT_PUBLIC_DEFAULT_VENDOR ?? "";

// A sprint is "active" for the window when its date range overlaps [start, end].
function overlaps(sprint: SprintOption, start: string, end: string): boolean {
  if (!sprint.start || !sprint.end) {
    return true;
  }
  if (start && sprint.end < start) {
    return false;
  }
  if (end && sprint.start > end) {
    return false;
  }
  return true;
}

export function FilterForm({ onSubmit, loading }: FilterFormProps): React.JSX.Element {
  const { apiFetch } = useLoading();
  const [options, setOptions] = useState<FilterOptions | null>(null);
  const [optionsError, setOptionsError] = useState<string | null>(null);

  const [start, setStart] = useState(DEFAULT_START);
  const [end, setEnd] = useState(DEFAULT_END);
  const [sprintIds, setSprintIds] = useState<string[]>([]);
  const [projectKeys, setProjectKeys] = useState<string[]>([]);
  const [vendor, setVendor] = useState<string>("");
  const [emails, setEmails] = useState("");

  useEffect(() => {
    let active = true;
    apiFetch("/api/filters")
      .then(async (res) => {
        if (!res.ok) {
          throw new Error(`Filters request failed (${res.status})`);
        }
        return (await res.json()) as FilterOptions;
      })
      .then((data) => {
        if (active) {
          setOptions(data);
          if (DEFAULT_VENDOR) {
            const match = data.vendors.find(
              (v) => v.toLowerCase() === DEFAULT_VENDOR.toLowerCase()
            );
            if (match) {
              setVendor(match);
            }
          }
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
  }, [apiFetch]);

  const handleSubmit = (event: React.FormEvent): void => {
    event.preventDefault();
    onSubmit({
      start,
      end,
      sprintIds,
      projectKeys,
      vendors: vendor ? [vendor] : [],
      emails: emails
        .split(/[\s,;]+/)
        .map((e) => e.trim())
        .filter(Boolean)
    });
  };

  const activeSprints = useMemo(() => {
    const list = (options?.sprints ?? []).filter((s) => overlaps(s, start, end));
    return list.sort((a, b) => {
      if (a.start !== b.start) {
        return a.start < b.start ? 1 : -1;
      }
      return a.name.localeCompare(b.name);
    });
  }, [options, start, end]);

  const projectOptions: ChipOption[] = useMemo(
    () =>
      (options?.projects ?? []).map((p) => ({
        value: p.key,
        label: p.key,
        hint: p.name
      })),
    [options]
  );

  const sprintOptions: ChipOption[] = useMemo(
    () =>
      activeSprints.map((s) => ({
        value: String(s.id),
        label: s.name,
        hint: `${s.projectKeys.join(", ")}${
          s.projectKeys.length > 0 ? " · " : ""
        }${s.start} → ${s.end}`
      })),
    [activeSprints]
  );

  return (
    <form className="panel" onSubmit={handleSubmit}>
      <h2>Report Filters</h2>
      {optionsError && <div className="banner warn">Filter options: {optionsError}</div>}

      <div className="filter-row">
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
          <label htmlFor="vendor">Vendor</label>
          <select id="vendor" value={vendor} onChange={(e) => setVendor(e.target.value)}>
            <option value="">All vendors</option>
            {(options?.vendors ?? []).map((v) => (
              <option key={v} value={v}>
                {v}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="field" style={{ marginTop: 14 }}>
        <label>Projects (multi-select)</label>
        <MultiChipSelect
          options={projectOptions}
          selected={projectKeys}
          onChange={setProjectKeys}
          placeholder="Search and select projects…"
          emptyText="No matching projects"
        />
      </div>

      <div className="field" style={{ marginTop: 14 }}>
        <label>Sprints (active in date range)</label>
        <MultiChipSelect
          options={sprintOptions}
          selected={sprintIds}
          onChange={setSprintIds}
          placeholder="Search and select sprints…"
          emptyText="No sprints active in the selected date range"
        />
      </div>

      <div className="field" style={{ marginTop: 14 }}>
        <label htmlFor="emails">Specific resources (emails, optional)</label>
        <textarea
          id="emails"
          value={emails}
          onChange={(e) => setEmails(e.target.value)}
          placeholder="one or more emails, comma or newline separated"
        />
      </div>

      <div className="actions">
        <button type="submit" disabled={loading}>
          {loading ? "Generating…" : "Generate Report"}
        </button>
      </div>
    </form>
  );
}
