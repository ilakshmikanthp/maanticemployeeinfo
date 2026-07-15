"use client";

import { useMemo, useState } from "react";

import { NOT_IN_SOURCE, type ReportRow } from "@/lib/types";
import { REPORT_COLUMNS, formatCell } from "@/lib/reportFields";

interface ReportTableProps {
  rows: ReportRow[];
}

type SortDir = "asc" | "desc";

export function ReportTable({ rows }: ReportTableProps): React.JSX.Element {
  const [sortKey, setSortKey] = useState<keyof ReportRow>("resourceName");
  const [sortDir, setSortDir] = useState<SortDir>("asc");

  const sorted = useMemo(() => {
    const copy = [...rows];
    copy.sort((a, b) => {
      const av = a[sortKey];
      const bv = b[sortKey];
      if (typeof av === "number" && typeof bv === "number") {
        return sortDir === "asc" ? av - bv : bv - av;
      }
      const as = String(av ?? "");
      const bs = String(bv ?? "");
      return sortDir === "asc" ? as.localeCompare(bs) : bs.localeCompare(as);
    });
    return copy;
  }, [rows, sortKey, sortDir]);

  const toggleSort = (key: keyof ReportRow): void => {
    if (key === sortKey) {
      setSortDir((d) => (d === "asc" ? "desc" : "asc"));
    } else {
      setSortKey(key);
      setSortDir("asc");
    }
  };

  return (
    <div className="table-wrap">
      <table>
        <thead>
          <tr>
            {REPORT_COLUMNS.map((col) => (
              <th
                key={String(col.key)}
                className={col.numeric ? "numeric" : ""}
                onClick={() => toggleSort(col.key)}
                title={`Sort by ${col.label}`}
              >
                {col.label}
                {sortKey === col.key ? (sortDir === "asc" ? " ▲" : " ▼") : ""}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {sorted.map((row) => (
            <tr key={row.email}>
              {REPORT_COLUMNS.map((col) => {
                const value = formatCell(row[col.key]);
                const isNa = value === NOT_IN_SOURCE;
                return (
                  <td key={String(col.key)} className={col.numeric ? "numeric" : ""}>
                    {isNa ? <span className="na">{value}</span> : value}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
