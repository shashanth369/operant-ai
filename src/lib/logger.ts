import { db, now } from "./db";
import type { LogRow } from "./types";

type Level = LogRow["level"];

export function log(
  agentId: string,
  level: Level,
  message: string,
  opts: { taskId?: string | null; stepId?: string | null; data?: any } = {}
) {
  db.prepare(
    "INSERT INTO logs (agent_id, task_id, step_id, level, message, data, created_at) VALUES (?,?,?,?,?,?,?)"
  ).run(
    agentId,
    opts.taskId ?? null,
    opts.stepId ?? null,
    level,
    message.slice(0, 4000),
    opts.data ? JSON.stringify(opts.data).slice(0, 8000) : null,
    now()
  );
}