import { NextResponse } from "next/server";
import { db } from "@/lib/db";

export async function GET() {
  const agents = db
    .prepare(
      "SELECT id,name,role,status,objective,updated_at FROM agents ORDER BY updated_at DESC"
    )
    .all();
  const counts = db
    .prepare("SELECT status, COUNT(*) c FROM tasks GROUP BY status")
    .all() as { status: string; c: number }[];
  const byStatus: Record<string, number> = {};
  counts.forEach((r) => (byStatus[r.status] = r.c));

  const totalSteps = db
    .prepare("SELECT plan FROM tasks")
    .all() as { plan: string }[];
  let stepsDone = 0,
    stepsTotal = 0;
  for (const t of totalSteps) {
    try {
      const plan = JSON.parse(t.plan);
      stepsTotal += plan.length;
      stepsDone += plan.filter((s: any) => s.status === "completed").length;
    } catch {}
  }

  const recent = db
    .prepare("SELECT * FROM logs ORDER BY id DESC LIMIT 12")
    .all() as any[];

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
    recent: recent.reverse(),
  });
}