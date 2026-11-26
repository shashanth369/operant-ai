"use client";
import React, { useEffect, useState } from "react";
import { get } from "@/lib/client";

export default function Files() {
  const [files, setFiles] = useState("");
  const [selected, setSelected] = useState<string | null>(null);
  const [content, setContent] = useState("");

  const load = () => get<{ files: string }>("/api/files").then((d) => setFiles(d.files));
  useEffect(() => {
    load();
    const i = setInterval(load, 3000);
    return () => clearInterval(i);
  }, []);

  const open = (p: string) => {
    const line = p.trim();
    if (line.startsWith("[dir]")) return;
    setSelected(line);
    get<{ content: string }>(`/api/files/read?path=${encodeURIComponent(line)}`)
      .then((d) => setContent(d.content))
      .catch((e) => setContent(e.message));
  };

  return (
    <div className="grid h-full grid-cols-1 gap-6 lg:grid-cols-2">
      <div className="card p-5">
        <h3 className="mb-3 text-sm font-medium">Project workspace</h3>
        <pre className="mono max-h-[70vh] overflow-auto whitespace-pre text-xs leading-relaxed">
          {files.split("\n").map((l, i) => {
            const p = l.trim();
            const isDir = l.startsWith("[dir]");
            return (
              <div
                key={i}
                onClick={() => open(p)}
                className={`cursor-pointer rounded px-1 hover:bg-panel2 ${isDir ? "text-accent" : "text-ink"}`}
              >
                {l}
              </div>
            );
          })}
        </pre>
      </div>
      <div className="card flex flex-col p-5">
        <h3 className="mb-3 text-sm font-medium">{selected || "Select a file"}</h3>
        <pre className="mono flex-1 overflow-auto whitespace-pre-wrap rounded-lg bg-base p-3 text-xs">
          {selected ? content : "Agent-created deliverables appear here."}
        </pre>
      </div>
    </div>
  );
}