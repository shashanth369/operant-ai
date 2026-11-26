"use client";
import React, { useEffect, useState } from "react";
import Sidebar, { View } from "./Sidebar";
import Dashboard from "./Dashboard";
import AgentWorkspace from "./AgentWorkspace";
import Settings from "./Settings";
import Files from "./Files";
import Schedule from "./Schedule";
import { get } from "@/lib/client";

export default function App() {
  const [view, setView] = useState<View>("dashboard");
  const [agentId, setAgentId] = useState<string | null>(null);
  const [configured, setConfigured] = useState(false);

  useEffect(() => {
    get("/api/settings").then((s) => setConfigured(s.configured)).catch(() => {});
  }, [view]);

  const openAgent = (id: string) => {
    setAgentId(id);
    setView("agents");
  };

  const title: Record<View, string> = {
    dashboard: "Dashboard",
    agents: "Agent workspace",
    files: "Files",
    schedule: "Schedule",
    settings: "Settings",
  };

  return (
    <div className="flex h-screen">
      <Sidebar view={view} setView={setView} configured={configured} />
      <main className="flex min-w-0 flex-1 flex-col">
        <header className="flex items-center justify-between border-b border-line px-6 py-4">
          <h1 className="text-base font-semibold tracking-tight">{title[view]}</h1>
          <span className="chip">OPERANT AI · v1.0</span>
        </header>
        <div className="min-h-0 flex-1 overflow-auto p-6">
          {view === "dashboard" && <Dashboard onOpenAgent={openAgent} />}
          {view === "agents" && (
            <AgentWorkspace agentId={agentId} onBack={() => setAgentId(null)} />
          )}
          {view === "settings" && <Settings />}
          {view === "files" && <Files />}
          {view === "schedule" && <Schedule />}
        </div>
      </main>
    </div>
  );
}