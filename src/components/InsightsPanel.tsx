"use client";

import type { InsightResult } from "@/services/aiInsights";

interface InsightsPanelProps {
  insights: InsightResult;
}

export function InsightsPanel({ insights }: InsightsPanelProps): React.JSX.Element {
  return (
    <div className="panel insights">
      <h2>
        AI Insights <span className="badge">{insights.source}</span>
      </h2>
      <p>{insights.summary}</p>
      {insights.highlights.length > 0 && (
        <ul>
          {insights.highlights.map((h) => (
            <li key={h}>{h}</li>
          ))}
        </ul>
      )}
    </div>
  );
}
