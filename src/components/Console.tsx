"use client";
import React, { useEffect, useRef, useState } from "react";

interface Log {
  id: number;
  level: string;
  message: string;
  task_id: string | null;
  created_at: number;
}

const levelColor: Record<string, string> = {
  success: "text-good",
  error: "text-bad",
  warn: "text-warn",
  tool: "text-accent",
  llm: "text-accent2",
  info: "text-muted",
};

export default function Console({ agentId }: { agentId: string }) {
  const [logs, setLogs] = useState<Log[]>([]);
  const boxRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setLogs([]);
    let lastId = 0;
    const es = new EventSource(`/api/logs/stream?agentId=${agentId}`);
    es.addEventListener("log", (e: MessageEvent) => {
      const l: Log = JSON.parse(e.data);
      lastId = l.id;
      setLogs((prev) => (prev.some((x) => x.id === l.id) ? prev : [...prev, l].slice(-400)));
    });
    es.onerror = () => {};
    return () => es.close();
  }, [agentId]);

  useEffect(() => {
    if (boxRef.current) boxRef.current.scrollTop = boxRef.current.scrollHeight;
  }, [logs]);

  return (
    <div className="card flex h-full flex-col">
      <div className="flex items-center justify-between border-b border-line px-4 py-2">
        <h3 className="text-sm font-medium">Live execution console</h3>
        <span className="chip">
          <span className="inline-block h-2 w-2 rounded-full bg-good animate-pulse2" /> live
        </span>
      </div>
      <div ref={boxRef} className="mono flex-1 space-y-1 overflow-y-auto p-3 text-xs leading-relaxed">
        {logs.length === 0 && <div className="text-muted">Waiting for events…</div>}
        {logs.map((l) => (
          <div key={l.id} className="flex gap-2 animate-slidein">
            <span className="shrink-0 text-muted/70">
              {new Date(l.created_at).toLocaleTimeString()}
            </span>
            <span className={`${levelColor[l.level] || "text-muted"} break-all`}>{l.message}</span>
          </div>
        ))}
      </div>
    </div>
  );
}