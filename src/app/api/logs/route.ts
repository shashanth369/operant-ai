import { NextResponse } from "next/server";
import { db } from "@/lib/db";

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const agentId = searchParams.get("agentId");
  const limit = Math.min(500, Number(searchParams.get("limit") || 200));
  const rows = (
    agentId
      ? db.prepare("SELECT * FROM logs WHERE agent_id=? ORDER BY id DESC LIMIT ?").all(agentId, limit)
      : db.prepare("SELECT * FROM logs ORDER BY id DESC LIMIT ?").all(limit)
  ) as any[];
  return NextResponse.json(rows.reverse());
}