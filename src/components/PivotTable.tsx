"use client";

import { useMemo, useState } from "react";

import { MultiChipSelect, type ChipOption } from "@/components/MultiChipSelect";
import type { ReportRow } from "@/lib/types";

interface PivotTableProps {
  rows: ReportRow[];
}

type AggFn = "sum" | "avg" | "min" | "max" | "count";

interface DimensionDef {
  key: string;
  label: string;
  get: (r: ReportRow) => string;
}

interface MeasureDef {
  key: string;
  label: string;
  get: (r: ReportRow) => number | null;
}

const DIMENSIONS: DimensionDef[] = [
  { key: "project", label: "Project", get: (r) => r.project || "—" },
  { key: "sprintNumber", label: "Sprint Number", get: (r) => r.sprintNumber || "—" },
  { key: "resourceName", label: "Resource Name", get: (r) => r.resourceName || "—" },
  { key: "vendor", label: "Vendor", get: (r) => r.vendor ?? "—" },
  { key: "tech", label: "Tech", get: (r) => r.tech ?? "—" }
];

const MEASURES: MeasureDef[] = [
  { key: "totalJiras", label: "Total JIRAs", get: (r) => r.totalJiras },
  { key: "open", label: "Open", get: (r) => r.open },
  { key: "inProgress", label: "In Progress", get: (r) => r.inProgress },
  { key: "done", label: "Done", get: (r) => r.done },
  { key: "blocked", label: "Blocked", get: (r) => r.blocked },
  { key: "delayed", label: "Delayed", get: (r) => r.delayed },
  { key: "codeCommits", label: "Code Commits", get: (r) => r.codeCommits },
  { key: "linesAdded", label: "Lines Added", get: (r) => r.linesAdded },
  { key: "linesDeleted", label: "Lines Deleted", get: (r) => r.linesDeleted },
  { key: "mrCount", label: "MRs", get: (r) => r.mrCount },
  { key: "activeDays", label: "Active Days", get: (r) => r.activeDays },
  { key: "qaTestsExecuted", label: "QA Executed", get: (r) => r.qaTestsExecuted },
  { key: "qaBugs", label: "QA Bugs", get: (r) => r.qaBugs },
  { key: "leaveDays", label: "Leave Days", get: (r) => r.leaveDays }
];

const DIM_BY_KEY = new Map(DIMENSIONS.map((d) => [d.key, d]));
const MEASURE_BY_KEY = new Map(MEASURES.map((m) => [m.key, m]));

const AGG_OPTIONS: { value: AggFn; label: string }[] = [
  { value: "sum", label: "Sum" },
  { value: "avg", label: "Average" },
  { value: "min", label: "Min" },
  { value: "max", label: "Max" },
  { value: "count", label: "Count (rows)" }
];

interface CellAcc {
  sum: number;
  count: number; // non-null measure values
  rows: number; // underlying rows
  min: number;
  max: number;
}

function newAcc(): CellAcc {
  return { sum: 0, count: 0, rows: 0, min: Number.POSITIVE_INFINITY, max: Number.NEGATIVE_INFINITY };
}

function addToAcc(acc: CellAcc, value: number | null): void {
  acc.rows += 1;
  if (typeof value === "number") {
    acc.sum += value;
    acc.count += 1;
    acc.min = Math.min(acc.min, value);
    acc.max = Math.max(acc.max, value);
  }
}

function aggValue(acc: CellAcc | undefined, agg: AggFn): number | null {
  if (!acc) {
    return null;
  }
  if (agg === "count") {
    return acc.rows;
  }
  if (acc.count === 0) {
    return null;
  }
  switch (agg) {
    case "sum":
      return acc.sum;
    case "avg":
      return acc.sum / acc.count;
    case "min":
      return acc.min;
    case "max":
      return acc.max;
    default:
      return acc.sum;
  }
}

function fmt(value: number | null, agg: AggFn): string {
  if (value === null) {
    return "—";
  }
  if (agg === "avg") {
    return value.toLocaleString(undefined, { maximumFractionDigits: 1 });
  }
  return value.toLocaleString();
}

interface PivotRow {
  keys: string[];
  cells: Map<string, Map<string, CellAcc>>; // colValue -> measureKey -> acc
  totals: Map<string, CellAcc>; // measureKey -> acc across all columns
}

export function PivotTable({ rows }: PivotTableProps): React.JSX.Element {
  const [rowDimKeys, setRowDimKeys] = useState<string[]>(["project", "resourceName"]);
  const [colDimKey, setColDimKey] = useState<string>("");
  const [measureKeys, setMeasureKeys] = useState<string[]>(["totalJiras", "done", "codeCommits"]);
  const [agg, setAgg] = useState<AggFn>("sum");

  const rowDims = useMemo(
    () => rowDimKeys.map((k) => DIM_BY_KEY.get(k)).filter((d): d is DimensionDef => Boolean(d)),
    [rowDimKeys]
  );
  const colDim = colDimKey ? DIM_BY_KEY.get(colDimKey) ?? null : null;
  const measures = useMemo(
    () =>
      (agg === "count" ? [] : measureKeys)
        .map((k) => MEASURE_BY_KEY.get(k))
        .filter((m): m is MeasureDef => Boolean(m)),
    [measureKeys, agg]
  );

  // In count mode we show a single synthetic "Count" measure.
  const shownMeasures: MeasureDef[] =
    agg === "count"
      ? [{ key: "__count", label: "Count", get: () => 1 }]
      : measures.length > 0
        ? measures
        : [];

  const dimOptions: ChipOption[] = DIMENSIONS.map((d) => ({ value: d.key, label: d.label }));
  const measureOptions: ChipOption[] = MEASURES.map((m) => ({ value: m.key, label: m.label }));

  const { pivotRows, colValues, grandTotals, grandTotalAll } = useMemo(() => {
    const map = new Map<string, PivotRow>();
    const colSet = new Set<string>();
    const gTotals = new Map<string, CellAcc>(); // colValue::measure -> acc
    const gAll = new Map<string, CellAcc>(); // measure -> acc

    for (const r of rows) {
      const keys = rowDims.map((d) => d.get(r));
      const rowKey = keys.join("\u0001");
      let pr = map.get(rowKey);
      if (!pr) {
        pr = { keys, cells: new Map(), totals: new Map() };
        map.set(rowKey, pr);
      }
      const colVal = colDim ? colDim.get(r) : "Total";
      colSet.add(colVal);

      let colMap = pr.cells.get(colVal);
      if (!colMap) {
        colMap = new Map();
        pr.cells.set(colVal, colMap);
      }

      const measureList = agg === "count" ? [{ key: "__count", get: () => 1 as number | null }] : measures;
      for (const m of measureList) {
        const value = m.get(r);
        // per-cell
        let acc = colMap.get(m.key);
        if (!acc) {
          acc = newAcc();
          colMap.set(m.key, acc);
        }
        addToAcc(acc, value);
        // per-row total across columns
        let tot = pr.totals.get(m.key);
        if (!tot) {
          tot = newAcc();
          pr.totals.set(m.key, tot);
        }
        addToAcc(tot, value);
        // grand totals
        const gKey = `${colVal}\u0001${m.key}`;
        let g = gTotals.get(gKey);
        if (!g) {
          g = newAcc();
          gTotals.set(gKey, g);
        }
        addToAcc(g, value);
        let ga = gAll.get(m.key);
        if (!ga) {
          ga = newAcc();
          gAll.set(m.key, ga);
        }
        addToAcc(ga, value);
      }
    }

    const sortedRows = Array.from(map.values()).sort((a, b) => {
      for (let i = 0; i < a.keys.length; i += 1) {
        const cmp = (a.keys[i] ?? "").localeCompare(b.keys[i] ?? "");
        if (cmp !== 0) {
          return cmp;
        }
      }
      return 0;
    });

    const sortedCols = colDim ? Array.from(colSet).sort((a, b) => a.localeCompare(b)) : ["Total"];

    return {
      pivotRows: sortedRows,
      colValues: sortedCols,
      grandTotals: gTotals,
      grandTotalAll: gAll
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rows, rowDimKeys, colDimKey, measureKeys, agg]);

  // Row-span merging for leading dimension columns.
  const spanInfo = useMemo(() => {
    const show: boolean[][] = pivotRows.map(() => rowDims.map(() => true));
    const span: number[][] = pivotRows.map(() => rowDims.map(() => 1));
    for (let dim = 0; dim < rowDims.length; dim += 1) {
      let r = 0;
      while (r < pivotRows.length) {
        let j = r + 1;
        const prefixEqual = (a: string[], b: string[]): boolean => {
          for (let k = 0; k <= dim; k += 1) {
            if ((a[k] ?? "") !== (b[k] ?? "")) {
              return false;
            }
          }
          return true;
        };
        while (j < pivotRows.length && prefixEqual(pivotRows[j].keys, pivotRows[r].keys)) {
          j += 1;
        }
        span[r][dim] = j - r;
        for (let k = r + 1; k < j; k += 1) {
          show[k][dim] = false;
        }
        r = j;
      }
    }
    return { show, span };
  }, [pivotRows, rowDims]);

  const hasCols = Boolean(colDim);
  const invalid = rowDims.length === 0 || shownMeasures.length === 0;

  return (
    <div className="dashboard">
      <div className="panel pivot-controls">
        <div className="pivot-field pivot-field-wide">
          <label>Rows (drag order = pick order)</label>
          <MultiChipSelect
            options={dimOptions}
            selected={rowDimKeys}
            onChange={setRowDimKeys}
            placeholder="Add row fields…"
            emptyText="No more fields"
          />
        </div>
        <div className="pivot-field">
          <label htmlFor="pivot-col">Columns</label>
          <select id="pivot-col" value={colDimKey} onChange={(e) => setColDimKey(e.target.value)}>
            <option value="">(none)</option>
            {DIMENSIONS.map((d) => (
              <option key={d.key} value={d.key} disabled={rowDimKeys.includes(d.key)}>
                {d.label}
              </option>
            ))}
          </select>
        </div>
        <div className="pivot-field">
          <label htmlFor="pivot-agg">Aggregation</label>
          <select id="pivot-agg" value={agg} onChange={(e) => setAgg(e.target.value as AggFn)}>
            {AGG_OPTIONS.map((a) => (
              <option key={a.value} value={a.value}>
                {a.label}
              </option>
            ))}
          </select>
        </div>
        <div className="pivot-field pivot-field-wide">
          <label>Values (measures)</label>
          <MultiChipSelect
            options={measureOptions}
            selected={measureKeys}
            onChange={setMeasureKeys}
            placeholder="Add measures…"
            emptyText="No more measures"
          />
          {agg === "count" && (
            <span className="field-hint">Count mode ignores measures — it counts underlying rows.</span>
          )}
        </div>
      </div>

      {invalid ? (
        <div className="banner warn">
          Select at least one <strong>Row</strong> field and one <strong>Value</strong> (or use
          Count aggregation).
        </div>
      ) : (
        <div className="panel">
          <div className="report-toolbar">
            <span className="report-count">
              {pivotRows.length} groups · {rows.length} resources
            </span>
          </div>
          <div className="table-scroll">
            <table className="report-table pivot-table">
              <thead>
                <tr>
                  {rowDims.map((d) => (
                    <th key={d.key} className="sticky-col" rowSpan={hasCols ? 2 : 1}>
                      {d.label}
                    </th>
                  ))}
                  {hasCols
                    ? colValues.map((cv) => (
                        <th key={cv} className="pivot-group" colSpan={shownMeasures.length}>
                          {cv}
                        </th>
                      ))
                    : shownMeasures.map((m) => (
                        <th key={m.key} className="numeric">
                          {m.label}
                        </th>
                      ))}
                  {hasCols && (
                    <th className="pivot-group pivot-total-group" colSpan={shownMeasures.length}>
                      Total
                    </th>
                  )}
                </tr>
                {hasCols && (
                  <tr>
                    {colValues.map((cv) =>
                      shownMeasures.map((m) => (
                        <th key={`${cv}-${m.key}`} className="numeric">
                          {m.label}
                        </th>
                      ))
                    )}
                    {shownMeasures.map((m) => (
                      <th key={`total-${m.key}`} className="numeric pivot-total-col">
                        {m.label}
                      </th>
                    ))}
                  </tr>
                )}
              </thead>
              <tbody>
                {pivotRows.map((pr, ri) => (
                  <tr key={pr.keys.join("|") || ri}>
                    {rowDims.map((d, di) =>
                      spanInfo.show[ri][di] ? (
                        <td
                          key={d.key}
                          className="sticky-col pivot-dim"
                          rowSpan={spanInfo.span[ri][di]}
                        >
                          {pr.keys[di]}
                        </td>
                      ) : null
                    )}
                    {colValues.map((cv) =>
                      shownMeasures.map((m) => (
                        <td key={`${cv}-${m.key}`} className="numeric">
                          {fmt(aggValue(pr.cells.get(cv)?.get(m.key), agg), agg)}
                        </td>
                      ))
                    )}
                    {hasCols &&
                      shownMeasures.map((m) => (
                        <td key={`rowtotal-${m.key}`} className="numeric pivot-total-col">
                          {fmt(aggValue(pr.totals.get(m.key), agg), agg)}
                        </td>
                      ))}
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr>
                  <td className="sticky-col" colSpan={rowDims.length}>
                    Grand Total
                  </td>
                  {colValues.map((cv) =>
                    shownMeasures.map((m) => (
                      <td key={`gt-${cv}-${m.key}`} className="numeric">
                        {fmt(aggValue(grandTotals.get(`${cv}\u0001${m.key}`), agg), agg)}
                      </td>
                    ))
                  )}
                  {hasCols &&
                    shownMeasures.map((m) => (
                      <td key={`gtall-${m.key}`} className="numeric pivot-total-col">
                        {fmt(aggValue(grandTotalAll.get(m.key), agg), agg)}
                      </td>
                    ))}
                </tr>
              </tfoot>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
