"use client";
import React, { useEffect, useState } from "react";
import { get } from "@/lib/client";

interface Dash {
  agents: any[];
  running: number;
  completed: number;
  failed: number;
  successRate: number;
  stepsDone: number;
  stepsTotal: number;
  recent: any[];
}

function Stat({ label, value, accent }: { label: string; value: React.ReactNode; accent?: string }) {
  return (
    <div className="card p-5">
      <div className="text-xs uppercase tracking-wider text-muted">{label}</div>
      <div className={`mt-2 text-3xl font-semibold ${accent || "text-ink"}`}>{value}</div>
    </div>
  );
}

export default function Dashboard({ onOpenAgent }: { onOpenAgent: (id: string) => void }) {
  const [d, setD] = useState<Dash | null>(null);
  useEffect(() => {
    const load = () => get<Dash>("/api/dashboard").then(setD).catch(() => {});
    load();
    const t = setInterval(load, 2500);
    return () => clearInterval(t);
  }, []);

  if (!d) return <div className="p-6 text-muted">Loading…</div>;

  const levelColor: Record<string, string> = {
    success: "text-good",
    error: "text-bad",
    warn: "text-warn",
    tool: "text-accent",
    llm: "text-accent2",
    info: "text-muted",
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Stat label="Active agents" value={d.agents.filter((a) => a.status === "running").length} accent="text-accent" />
        <Stat label="Running tasks" value={d.running} accent="text-accent" />
        <Stat label="Completed" value={d.completed} accent="text-good" />
        <Stat label="Success rate" value={`${d.successRate}%`} accent="text-good" />
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="card p-5 lg:col-span-2">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="text-sm font-medium">Recent activity</h3>
            <span className="chip">{d.stepsDone}/{d.stepsTotal} steps</span>
          </div>
          <div className="space-y-1.5">
            {d.recent.length === 0 && <div className="text-sm text-muted">No activity yet. Create an agent and give it an objective.</div>}
            {d.recent.map((l) => (
              <div key={l.id} className="flex items-start gap-2 text-sm animate-slidein">
                <span className="mono text-[11px] text-muted">
                  {new Date(l.created_at).toLocaleTimeString()}
                </span>
                <span className={`${levelColor[l.level] || "text-muted"} mono`}>{l.message}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="card p-5">
          <h3 className="mb-3 text-sm font-medium">Agents</h3>
          <div className="space-y-2">
            {d.agents.length === 0 && <div className="text-sm text-muted">No agents yet.</div>}
            {d.agents.map((a) => (
              <button
                key={a.id}
                onClick={() => onOpenAgent(a.id)}
                className="flex w-full items-center justify-between rounded-lg border border-line bg-panel2/50 px-3 py-2 text-left text-sm hover:border-accent/50"
              >
                <div>
                  <div className="font-medium">{a.name}</div>
                  <div className="text-xs text-muted">{a.role}</div>
                </div>
                <span className="chip">{a.status}</span>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}