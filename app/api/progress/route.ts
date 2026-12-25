import { NextResponse } from "next/server";
import { getProgressSnapshot } from "@/lib/server/progress";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  return NextResponse.json(getProgressSnapshot());
}
