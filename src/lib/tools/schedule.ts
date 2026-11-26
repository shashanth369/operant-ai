import { db, now } from "../db";

/** Schedule a reminder/task. Stored in DB; surfaced via /api/schedule. */
export function scheduleTask(agentId: string, taskId: string, when: string, note: string): string {
  const id = "sch_" + Math.random().toString(36).slice(2, 10);
  db.prepare(
    "INSERT INTO memory (agent_id, task_id, kind, content, created_at) VALUES (?,?,?,?,?)"
  ).run(agentId, taskId, "schedule", JSON.stringify({ id, when, note }), now());
  return `Scheduled "${note}" for ${when} (id ${id})`;
}

export function listScheduled(): { id: string; when: string; note: string }[] {
  const rows = db
    .prepare("SELECT content FROM memory WHERE kind='schedule' ORDER BY id DESC LIMIT 100")
    .all() as { content: string }[];
  return rows.map((r) => JSON.parse(r.content));
}