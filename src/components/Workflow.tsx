"use client";
import React from "react";
import type { PlanStep } from "@/lib/types";
import { StatusDot } from "./ui";

const toolIcon: Record<string, string> = {
  web_search: "🔎",
  browse: "🌐",
  write_file: "📝",
  read_file: "📄",
  edit_file: "✏️",
  list_files: "📁",
  run_code: "⌨️",
  create_spreadsheet: "📊",
  analyze_data: "📈",
  http_request: "↔️",
  schedule: "◷",
};

export default function Workflow({ plan }: { plan: PlanStep[] }) {
  const [selected, setSelected] = React.useState<string | null>(null);
  if (!plan.length)
    return <div className="card p-5 text-sm text-muted">Plan will appear once the agent starts.</div>;

  const active = plan.find((s) => s.id === selected);

  return (
    <div className="card p-5">
      <h3 className="mb-4 text-sm font-medium">Execution plan</h3>
      <div className="grid grid-cols-1 gap-2 md:grid-cols-2">
        {plan.map((s) => (
          <button
            key={s.id}
            onClick={() => setSelected(s.id)}
            className={`rounded-xl border p-3 text-left transition ${
              selected === s.id ? "border-accent/60 bg-panel2" : "border-line bg-panel2/40 hover:border-accent/40"
            }`}
          >
            <div className="flex items-center gap-2">
              <StatusDot status={s.status} />
              <span className="text-base">{toolIcon[s.tool] || "•"}</span>
              <span className="flex-1 truncate text-sm font-medium">{s.title}</span>
              {s.attempts > 1 && <span className="chip">↻ {s.attempts}</span>}
            </div>
            <div className="mt-1 flex items-center gap-2 text-xs text-muted">
              <span className="mono">{s.tool}</span>
              {s.dependsOn.length > 0 && (
                <span title="depends on">· deps: {s.dependsOn.join(", ")}</span>
              )}
            </div>
          </button>
        ))}
      </div>

      {active && (
        <div className="mt-4 rounded-xl border border-line bg-base p-4 text-sm animate-slidein">
          <div className="mb-1 font-medium">{active.title}</div>
          <p className="mb-2 text-muted">{active.detail}</p>
          {active.error && <p className="mb-2 text-bad">Error: {active.error}</p>}
          {active.result ? (
            <pre className="mono max-h-60 overflow-auto whitespace-pre-wrap rounded-lg bg-panel p-3 text-xs text-ink">
              {active.result}
            </pre>
          ) : (
            <p className="text-muted">No output yet.</p>
          )}
        </div>
      )}
    </div>
  );
}