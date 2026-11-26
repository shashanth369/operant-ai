import { NextResponse } from "next/server";
import { recall } from "@/lib/memory";

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const agentId = searchParams.get("agentId");
  return NextResponse.json({ memory: recall(agentId, 50) });
}