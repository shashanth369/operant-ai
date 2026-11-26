"use client";
import React from "react";

export function StatusDot({ status }: { status: string }) {
  const map: Record<string, string> = {
    idle: "bg-muted",
    running: "bg-accent animate-pulse2",
    paused: "bg-warn",
    error: "bg-bad",
    pending: "bg-muted",
    completed: "bg-good",
    failed: "bg-bad",
    cancelled: "bg-muted",
    blocked: "bg-warn",
  };
  return <span className={`inline-block h-2 w-2 rounded-full ${map[status] || "bg-muted"}`} />;
}

export function StatusChip({ status }: { status: string }) {
  const color: Record<string, string> = {
    running: "text-accent",
    completed: "text-good",
    failed: "text-bad",
    error: "text-bad",
    paused: "text-warn",
    blocked: "text-warn",
    idle: "text-muted",
    pending: "text-muted",
    cancelled: "text-muted",
  };
  return (
    <span className={`chip ${color[status] || "text-muted"}`}>
      <StatusDot status={status} /> {status}
    </span>
  );
}

export function Spinner({ label }: { label?: string }) {
  return (
    <span className="inline-flex items-center gap-2 text-muted text-sm">
      <span className="h-3 w-3 rounded-full border-2 border-line border-t-accent animate-spin" />
      {label}
    </span>
  );
}