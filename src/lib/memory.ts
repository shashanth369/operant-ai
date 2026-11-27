import { sql, initDb, now } from "./db";

export async function remember(
  agentId: string | null,
  taskId: string | null,
  kind: string,
  content: string
) {
  await initDb();
  await sql`INSERT INTO memory (agent_id, task_id, kind, content, created_at)
            VALUES (${agentId}, ${taskId}, ${kind}, ${content}, ${now()})`;
}

export async function recall(agentId: string | null, limit = 20): Promise<string> {
  await initDb();
  const r = agentId
    ? await sql`SELECT kind, content FROM memory
                WHERE agent_id = ${agentId} OR agent_id IS NULL
                ORDER BY id DESC LIMIT ${limit}`
    : await sql`SELECT kind, content FROM memory ORDER BY id DESC LIMIT ${limit}`;
  const rows = r.rows as { kind: string; content: string }[];
  if (!rows.length) return "(no memory yet)";
  return rows
    .reverse()
    .map((row) => `[${row.kind}] ${row.content.slice(0, 500)}`)
    .join("\n");
}

export async function clearAgentMemory(agentId: string) {
  await initDb();
  await sql`DELETE FROM memory WHERE agent_id = ${agentId}`;
}