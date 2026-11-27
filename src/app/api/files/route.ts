import { NextResponse } from "next/server";
import { listFiles } from "@/lib/tools/file";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const dir = searchParams.get("dir") || ".";
  try {
    return NextResponse.json({ files: await listFiles(dir) });
  } catch (e: any) {
    return NextResponse.json({ files: e.message }, { status: 400 });
  }
}