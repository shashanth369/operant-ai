import { NextResponse } from "next/server";
import { listScheduled } from "@/lib/tools/schedule";

export async function GET() {
  return NextResponse.json({ scheduled: listScheduled() });
}