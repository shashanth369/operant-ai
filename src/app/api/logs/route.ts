import { NextResponse } from "next/server";
import { sql, initDb } from "@/lib/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  await initDb();
  const { searchParams } = new URL(req.url);
  const agentId = searchParams.get("agentId");
  const limit = Math.min(500, Number(searchParams.get("limit") || 200));
  const r = agentId
    ? await sql`SELECT * FROM logs WHERE agent_id=${agentId} ORDER BY id DESC LIMIT ${limit}`
    : await sql`SELECT * FROM logs ORDER BY id DESC LIMIT ${limit}`;
  return NextResponse.json(r.rows.reverse());
}