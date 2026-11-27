import { NextResponse } from "next/server";
import { sql, initDb } from "@/lib/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(_req: Request, { params }: { params: { id: string } }) {
  await initDb();
  const r = await sql`SELECT * FROM tasks WHERE agent_id=${params.id} ORDER BY created_at DESC`;
  const tasks = (r.rows as any[]).map((t) => ({ ...t, plan: JSON.parse(t.plan) }));
  return NextResponse.json(tasks);
}