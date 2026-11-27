import { NextResponse } from "next/server";
import { recall } from "@/lib/memory";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const agentId = searchParams.get("agentId");
  return NextResponse.json({ memory: await recall(agentId, 50) });
}