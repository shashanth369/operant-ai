"use client";
import React, { useEffect, useState } from "react";
import { get } from "@/lib/client";

export default function Schedule() {
  const [items, setItems] = useState<{ id: string; when: string; note: string }[]>([]);
  useEffect(() => {
    const load = () =>
      get<{ scheduled: any[] }>("/api/schedule").then((d) => setItems(d.scheduled));
    load();
    const i = setInterval(load, 3000);
    return () => clearInterval(i);
  }, []);

  return (
    <div className="card max-w-2xl p-6">
      <h2 className="mb-1 text-lg font-semibold">Scheduled tasks</h2>
      <p className="mb-4 text-sm text-muted">
        Follow-ups created by agents via the scheduling tool.
      </p>
      {items.length === 0 ? (
        <div className="text-sm text-muted">Nothing scheduled yet.</div>
      ) : (
        <div className="space-y-2">
          {items.map((s) => (
            <div key={s.id} className="rounded-lg border border-line bg-panel2/50 p-3 text-sm">
              <div className="font-medium">{s.note}</div>
              <div className="text-xs text-muted mono">{s.when} · {s.id}</div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}