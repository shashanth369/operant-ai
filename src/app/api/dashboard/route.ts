import { NextResponse } from "next/server";
import { sql, initDb } from "@/lib/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  await initDb();
  const agents = (await sql`SELECT id,name,role,status,objective,updated_at FROM agents ORDER BY updated_at DESC`).rows;
  const counts = (await sql`SELECT status, COUNT(*)::int AS c FROM tasks GROUP BY status`).rows as {
    status: string;
    c: number;
  }[];
  const byStatus: Record<string, number> = {};
  counts.forEach((r) => (byStatus[r.status] = r.c));

  const plans = (await sql`SELECT plan FROM tasks`).rows as { plan: string }[];
  let stepsDone = 0,
    stepsTotal = 0;
  for (const t of plans) {
    try {
      const plan = JSON.parse(t.plan);
      stepsTotal += plan.length;
      stepsDone += plan.filter((s: any) => s.status === "completed").length;
    } catch {}
  }

  const recent = (await sql`SELECT * FROM logs ORDER BY id DESC LIMIT 12`).rows;

  const completedTasks = byStatus["completed"] || 0;
  const finishedTasks =
    completedTasks + (byStatus["failed"] || 0) + (byStatus["cancelled"] || 0);
  const successRate = finishedTasks
    ? Math.round((completedTasks / finishedTasks) * 100)
    : 0;

  return NextResponse.json({
    agents,
    running: byStatus["running"] || 0,
    completed: completedTasks,
    failed: byStatus["failed"] || 0,
    successRate,
    stepsDone,
    stepsTotal,
    recent: (recent as any[]).reverse(),
  });
}