import { NextResponse } from "next/server";
import { getProgressSnapshot, resetLearnerProgress } from "@/lib/server/progress";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST() {
  resetLearnerProgress();
  return NextResponse.json(getProgressSnapshot());
}
