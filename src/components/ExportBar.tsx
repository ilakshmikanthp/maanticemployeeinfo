"use client";

import { exportCsv, exportPdf, exportXlsx } from "@/lib/exporters";
import type { ReportRow } from "@/lib/types";

interface ExportBarProps {
  rows: ReportRow[];
  title: string;
  fileBase: string;
  onGenerateInsights: () => void;
  insightsLoading: boolean;
}

export function ExportBar({
  rows,
  title,
  fileBase,
  onGenerateInsights,
  insightsLoading
}: ExportBarProps): React.JSX.Element {
  const disabled = rows.length === 0;
  return (
    <div className="actions">
      <button className="secondary" disabled={disabled} onClick={() => exportCsv(rows, fileBase)}>
        Export CSV
      </button>
      <button
        className="secondary"
        disabled={disabled}
        onClick={() => {
          void exportXlsx(rows, fileBase);
        }}
      >
        Export Excel
      </button>
      <button
        className="secondary"
        disabled={disabled}
        onClick={() => exportPdf(rows, fileBase, title)}
      >
        Export PDF
      </button>
      <button disabled={disabled || insightsLoading} onClick={onGenerateInsights}>
        {insightsLoading ? "Analyzing…" : "AI Insights"}
      </button>
    </div>
  );
}
