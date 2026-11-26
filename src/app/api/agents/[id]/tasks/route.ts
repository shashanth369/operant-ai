import { NextResponse } from "next/server";
import { db } from "@/lib/db";

export async function GET(_req: Request, { params }: { params: { id: string } }) {
  const tasks = db
    .prepare("SELECT * FROM tasks WHERE agent_id=? ORDER BY created_at DESC")
    .all(params.id)
    .map((t: any) => ({ ...t, plan: JSON.parse(t.plan) }));
  return NextResponse.json(tasks);
}