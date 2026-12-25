import { NextResponse } from "next/server";
import { getProgressExport } from "@/lib/server/progress";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const payload = getProgressExport();
  const headers: Record<string, string> = {
    "Cache-Control": "no-store",
  };
  if (url.searchParams.get("download") === "1") {
    const date = new Date().toISOString().slice(0, 10);
    headers["Content-Disposition"] = `attachment; filename="querypath-progress-${date}.json"`;
  }
  return NextResponse.json(payload, { headers });
}
