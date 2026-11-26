"use client";
import React from "react";

const NAV = [
  { id: "dashboard", label: "Dashboard", icon: "▦" },
  { id: "agents", label: "Agents", icon: "◈" },
  { id: "files", label: "Files", icon: "▤" },
  { id: "schedule", label: "Schedule", icon: "◷" },
  { id: "settings", label: "Settings", icon: "⚙" },
] as const;

export type View = (typeof NAV)[number]["id"];

export default function Sidebar({
  view,
  setView,
  configured,
}: {
  view: View;
  setView: (v: View) => void;
  configured: boolean;
}) {
  return (
    <aside className="flex h-full w-60 shrink-0 flex-col border-r border-line bg-panel/40">
      <div className="flex items-center gap-2 px-5 py-5">
        <div className="grid h-8 w-8 place-items-center rounded-lg bg-gradient-to-br from-accent to-accent2 text-white shadow-glow">
          ◉
        </div>
        <div>
          <div className="text-sm font-semibold tracking-tight">OPERANT</div>
          <div className="text-[10px] uppercase tracking-widest text-muted">AI Command</div>
        </div>
      </div>
      <nav className="flex flex-col gap-1 px-3">
        {NAV.map((n) => (
          <button
            key={n.id}
            onClick={() => setView(n.id)}
            className={`flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition ${
              view === n.id
                ? "bg-panel2 text-ink shadow-glow"
                : "text-muted hover:bg-panel2/60 hover:text-ink"
            }`}
          >
            <span className="w-4 text-center opacity-80">{n.icon}</span>
            {n.label}
          </button>
        ))}
      </nav>
      <div className="mt-auto p-4">
        <div
          className={`rounded-xl border p-3 text-xs ${
            configured ? "border-good/30 text-good" : "border-warn/30 text-warn"
          }`}
        >
          <div className="mb-1 flex items-center gap-2 font-medium">
            <span
              className={`inline-block h-2 w-2 rounded-full ${
                configured ? "bg-good" : "bg-warn animate-pulse2"
              }`}
            />
            {configured ? "LLM connected" : "LLM not configured"}
          </div>
          {!configured && (
            <button
              onClick={() => setView("settings")}
              className="mt-1 text-ink underline decoration-dotted"
            >
              Configure in Settings →
            </button>
          )}
        </div>
      </div>
    </aside>
  );
}