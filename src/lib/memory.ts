import { db, now } from "./db";

export function remember(
  agentId: string | null,
  taskId: string | null,
  kind: string,
  content: string
) {
  db.prepare(
    "INSERT INTO memory (agent_id, task_id, kind, content, created_at) VALUES (?,?,?,?,?)"
  ).run(agentId, taskId, kind, content, now());
}

export function recall(agentId: string | null, limit = 20): string {
  const rows = (
    agentId
      ? db
          .prepare(
            "SELECT kind, content FROM memory WHERE agent_id=? OR agent_id IS NULL ORDER BY id DESC LIMIT ?"
          )
          .all(agentId, limit)
      : db
          .prepare("SELECT kind, content FROM memory ORDER BY id DESC LIMIT ?")
          .all(limit)
  ) as { kind: string; content: string }[];
  if (!rows.length) return "(no memory yet)";
  return rows
    .reverse()
    .map((r) => `[${r.kind}] ${r.content.slice(0, 500)}`)
    .join("\n");
}

export function clearAgentMemory(agentId: string) {
  db.prepare("DELETE FROM memory WHERE agent_id=?").run(agentId);
}