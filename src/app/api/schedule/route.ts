import { NextResponse } from "next/server";
import { listScheduled } from "@/lib/tools/schedule";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  return NextResponse.json({ scheduled: await listScheduled() });
}