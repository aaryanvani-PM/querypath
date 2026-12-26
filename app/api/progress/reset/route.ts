import { NextResponse } from "next/server";
import { getProgressSnapshot, resetLearnerProgress } from "@/lib/server/progress";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const origin = request.headers.get("origin");
  if (origin) {
    try {
      const originHost = new URL(origin).host;
      const requestHost = request.headers.get("host") ?? new URL(request.url).host;
      if (originHost !== requestHost) {
        return NextResponse.json({ error: "Cross-origin reset is not allowed." }, { status: 403 });
      }
    } catch {
      return NextResponse.json({ error: "Invalid request origin." }, { status: 403 });
    }
  }
  resetLearnerProgress();
  return NextResponse.json(getProgressSnapshot());
}
