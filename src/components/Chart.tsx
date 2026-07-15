"use client";

import dynamic from "next/dynamic";
import type { ApexOptions } from "apexcharts";

// react-apexcharts touches `window`, so it must be client-only.
const ReactApexChart = dynamic(() => import("react-apexcharts"), { ssr: false });

interface ChartProps {
  type: "bar" | "line" | "area" | "donut" | "pie" | "radialBar";
  series: ApexOptions["series"];
  options: ApexOptions;
  height?: number;
  width?: string | number;
}

// Shared dark-theme defaults so all charts match the app palette.
export const CHART_PALETTE = [
  "#37b3ab",
  "#6366f1",
  "#f59e0b",
  "#ef4444",
  "#22c55e",
  "#0ea5e9",
  "#a855f7",
  "#ec4899"
];

export function baseChartOptions(overrides: ApexOptions = {}): ApexOptions {
  return {
    chart: {
      fontFamily: "inherit",
      foreColor: "#9aa4b2",
      toolbar: { show: false },
      background: "transparent",
      ...overrides.chart
    },
    theme: { mode: "dark", ...overrides.theme },
    colors: overrides.colors ?? CHART_PALETTE,
    grid: {
      borderColor: "rgba(255,255,255,0.08)",
      strokeDashArray: 4,
      ...overrides.grid
    },
    dataLabels: { enabled: false, ...overrides.dataLabels },
    legend: { labels: { colors: "#9aa4b2" }, ...overrides.legend },
    tooltip: { theme: "dark", ...overrides.tooltip },
    ...overrides
  };
}

export function Chart({ type, series, options, height = 300, width = "100%" }: ChartProps): React.JSX.Element {
  return (
    <ReactApexChart type={type} series={series} options={options} height={height} width={width} />
  );
}
