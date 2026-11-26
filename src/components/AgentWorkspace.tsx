"use client";
import React, { useEffect, useState, useCallback } from "react";
import { get, post, patch, del } from "@/lib/client";
import { StatusChip } from "./ui";
import Console from "./Console";
import Workflow from "./Workflow";
import type { Agent, TaskRow } from "@/lib/types";

const EXAMPLE =
  "Research the top 10 AI coding tools, compare their pricing and capabilities, create a spreadsheet, generate a detailed report and save everything in a project folder.";

export default function AgentWorkspace({
  agentId,
  onBack,
}: {
  agentId: string | null;
  onBack: () => void;
}) {
  const [agents, setAgents] = useState<Agent[]>([]);
  const [selected, setSelected] = useState<string | null>(agentId);
  const [tasks, setTasks] = useState<TaskRow[]>([]);
  const [activeTask, setActiveTask] = useState<string | null>(null);
  const [objective, setObjective] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  const loadAgents = useCallback(() => {
    get<Agent[]>("/api/agents").then(setAgents).catch(() => {});
  }, []);

  useEffect(() => {
    loadAgents();
    if (agentId) setSelected(agentId);
  }, [agentId, loadAgents]);

  useEffect(() => {
    if (!selected) return;
    const load = () =>
      get<TaskRow[]>(`/api/agents/${selected}/tasks`).then((t) => {
        setTasks(t);
        setActiveTask((cur) => cur || t[0]?.id || null);
      });
    load();
    const i = setInterval(load, 1500);
    return () => clearInterval(i);
  }, [selected]);

  const createAgent = async () => {
    setBusy(true);
    setErr("");
    try {
      const a = await post<Agent>("/api/agents", {
        name: `Agent ${agents.length + 1}`,
        role: "Generalist",
        maxParallel: 3,
      });
      loadAgents();
      setSelected(a.id);
    } catch (e: any) {
      setErr(e.message);
    } finally {
      setBusy(false);
    }
  };

  const run = async () => {
    if (!selected || objective.trim().length < 3) return;
    setBusy(true);
    setErr("");
    try {
      const r = await post<{ taskId: string }>(`/api/agents/${selected}/run`, { objective });
      setActiveTask(r.taskId);
      setObjective("");
    } catch (e: any) {
      setErr(e.message);
    } finally {
      setBusy(false);
    }
  };

  const control = (action: string) => {
    if (!activeTask) return;
    post("/api/tasks/control", { taskId: activeTask, action }).catch((e) => setErr(e.message));
  };

  const agent = agents.find((a) => a.id === selected) || null;
  const task = tasks.find((t) => t.id === activeTask) || null;

  return (
    <div className="flex h-full gap-6">
      {/* Agent list */}
      <div className="flex w-64 shrink-0 flex-col gap-2">
        <button className="btn-primary justify-center" onClick={createAgent} disabled={busy}>
          + New agent
        </button>
        <div className="mt-2 space-y-2 overflow-y-auto">
          {agents.map((a) => (
            <button
              key={a.id}
              onClick={() => {
                setSelected(a.id);
                setActiveTask(null);
              }}
              className={`w-full rounded-xl border p-3 text-left transition ${
                selected === a.id
                  ? "border-accent/60 bg-panel2"
                  : "border-line bg-panel2/40 hover:border-accent/40"
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium">{a.name}</span>
                <StatusChip status={a.status} />
              </div>
              <div className="text-xs text-muted">{a.role}</div>
            </button>
          ))}
        </div>
      </div>

      {/* Main */}
      <div className="flex min-w-0 flex-1 flex-col gap-4">
        {!agent ? (
          <div className="card grid flex-1 place-items-center text-muted">
            Select or create an agent to begin.
          </div>
        ) : (
          <>
            <div className="card p-4">
              <div className="mb-3 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <input
                    className="input w-48"
                    value={agent.name}
                    onChange={(e) =>
                      setAgents((p) =>
                        p.map((x) => (x.id === agent.id ? { ...x, name: e.target.value } : x))
                      )
                    }
                    onBlur={() => patch(`/api/agents/${agent.id}`, { name: agent.name })}
                  />
                  <StatusChip status={agent.status} />
                </div>
                <button
                  className="btn text-bad"
                  onClick={() => {
                    del(`/api/agents/${agent.id}`).then(() => {
                      setSelected(null);
                      loadAgents();
                    });
                  }}
                >
                  Delete
                </button>
              </div>
              <div className="flex gap-2">
                <input
                  className="input flex-1"
                  placeholder="Give the agent a complex objective…"
                  value={objective}
                  onChange={(e) => setObjective(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && run()}
                />
                <button className="btn-primary" onClick={run} disabled={busy || objective.trim().length < 3}>
                  ▶ Run
                </button>
              </div>
              <button
                className="mt-2 text-xs text-muted underline decoration-dotted"
                onClick={() => setObjective(EXAMPLE)}
              >
                Use example objective
              </button>
              {err && <div className="mt-2 text-sm text-bad">{err}</div>}
            </div>

            <div className="grid flex-1 grid-cols-1 gap-4 overflow-hidden lg:grid-cols-2">
              <div className="flex min-h-0 flex-col gap-4">
                <Workflow plan={task?.plan || []} />
                {task?.summary && (
                  <div className="card p-5">
                    <h3 className="mb-2 text-sm font-medium">Final summary</h3>
                    <p className="text-sm text-ink/90">{task.summary}</p>
                  </div>
                )}
              </div>
              <div className="flex min-h-0 flex-col gap-3">
                {task && (
                  <div className="card flex items-center justify-between p-3">
                    <div className="flex items-center gap-2">
                      <StatusChip status={task.status} />
                      <span className="text-xs text-muted">
                        {task.plan.filter((s) => s.status === "completed").length}/{task.plan.length} steps
                      </span>
                    </div>
                    <div className="flex gap-2">
                      <button className="btn" onClick={() => control("pause")}>Pause</button>
                      <button className="btn" onClick={() => control("resume")}>Resume</button>
                      <button className="btn text-bad" onClick={() => control("cancel")}>Cancel</button>
                    </div>
                  </div>
                )}
                <div className="min-h-0 flex-1">
                  <Console agentId={agent.id} />
                </div>
              </div>
            </div>

            {tasks.length > 1 && (
              <div className="card p-3">
                <div className="mb-2 text-xs uppercase tracking-wider text-muted">History</div>
                <div className="flex gap-2 overflow-x-auto">
                  {tasks.map((t) => (
                    <button
                      key={t.id}
                      onClick={() => setActiveTask(t.id)}
                      className={`shrink-0 rounded-lg border px-3 py-1.5 text-xs ${
                        activeTask === t.id ? "border-accent/60 bg-panel2" : "border-line"
                      }`}
                    >
                      <StatusChip status={t.status} />
                      <span className="ml-2 text-muted">
                        {new Date(t.created_at).toLocaleTimeString()}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}