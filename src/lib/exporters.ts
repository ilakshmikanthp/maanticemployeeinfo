"use client";

import ExcelJS from "exceljs";
import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";

import { REPORT_COLUMNS, formatCell } from "@/lib/reportFields";
import type { ReportRow } from "@/lib/types";

function buildMatrix(rows: ReportRow[]): { headers: string[]; body: string[][] } {
  const headers = REPORT_COLUMNS.map((c) => c.label);
  const body = rows.map((row) => REPORT_COLUMNS.map((c) => formatCell(row[c.key])));
  return { headers, body };
}

function triggerDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  URL.revokeObjectURL(url);
}

export function exportCsv(rows: ReportRow[], filename: string): void {
  const { headers, body } = buildMatrix(rows);
  const escapeCell = (cell: string): string => `"${cell.replace(/"/g, '""')}"`;
  const lines = [headers.map(escapeCell).join(","), ...body.map((r) => r.map(escapeCell).join(","))];
  const blob = new Blob([lines.join("\r\n")], { type: "text/csv;charset=utf-8;" });
  triggerDownload(blob, `${filename}.csv`);
}

export async function exportXlsx(rows: ReportRow[], filename: string): Promise<void> {
  const { headers, body } = buildMatrix(rows);
  const workbook = new ExcelJS.Workbook();
  const worksheet = workbook.addWorksheet("Employee Report");

  const headerRow = worksheet.addRow(headers);
  headerRow.font = { bold: true, color: { argb: "FFFFFFFF" } };
  headerRow.eachCell((cell) => {
    cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF2563EB" } };
  });

  for (const line of body) {
    worksheet.addRow(line);
  }

  worksheet.columns.forEach((column, index) => {
    const maxLength = Math.max(
      headers[index]?.length ?? 10,
      ...body.map((line) => line[index]?.length ?? 0)
    );
    column.width = Math.min(Math.max(maxLength + 2, 10), 40);
  });
  worksheet.views = [{ state: "frozen", ySplit: 1 }];

  const buffer = await workbook.xlsx.writeBuffer();
  const blob = new Blob([buffer], {
    type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
  });
  triggerDownload(blob, `${filename}.xlsx`);
}

export function exportPdf(rows: ReportRow[], filename: string, title: string): void {
  const { headers, body } = buildMatrix(rows);
  const doc = new jsPDF({ orientation: "landscape", unit: "pt", format: "a3" });
  doc.setFontSize(14);
  doc.text(title, 40, 40);
  autoTable(doc, {
    head: [headers],
    body,
    startY: 56,
    styles: { fontSize: 6, cellPadding: 2 },
    headStyles: { fillColor: [37, 99, 235] }
  });
  doc.save(`${filename}.pdf`);
}
