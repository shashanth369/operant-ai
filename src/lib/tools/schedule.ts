import { sql, initDb, now } from "../db";

/** Schedule a reminder/task. Stored in DB; surfaced via /api/schedule. */
export async function scheduleTask(
  agentId: string,
  taskId: string,
  when: string,
  note: string
): Promise<string> {
  await initDb();
  const id = "sch_" + Math.random().toString(36).slice(2, 10);
  await sql`INSERT INTO memory (agent_id, task_id, kind, content, created_at)
            VALUES (${agentId}, ${taskId}, 'schedule', ${JSON.stringify({ id, when, note })}, ${now()})`;
  return `Scheduled "${note}" for ${when} (id ${id})`;
}

export async function listScheduled(): Promise<{ id: string; when: string; note: string }[]> {
  await initDb();
  const r = await sql`SELECT content FROM memory WHERE kind='schedule' ORDER BY id DESC LIMIT 100`;
  return (r.rows as { content: string }[]).map((row) => JSON.parse(row.content));
}