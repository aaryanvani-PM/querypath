import { NextResponse } from "next/server";
import { ZodError } from "zod";
import { importProgress } from "@/lib/server/progress";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const origin = request.headers.get("origin");
  if (origin) {
    try {
      const originHost = new URL(origin).host;
      const requestHost = request.headers.get("host") ?? new URL(request.url).host;
      if (originHost !== requestHost) {
        return NextResponse.json({ error: "Cross-origin import is not allowed." }, { status: 403 });
      }
    } catch {
      return NextResponse.json({ error: "Invalid request origin." }, { status: 403 });
    }
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON file." }, { status: 400 });
  }

  try {
    const result = importProgress(body);
    return NextResponse.json(result);
  } catch (error) {
    if (error instanceof ZodError) {
      return NextResponse.json(
        { error: "That JSON file does not match the QueryPath v1 backup format." },
        { status: 400 },
      );
    }
    return NextResponse.json({ error: "Progress could not be imported." }, { status: 500 });
  }
}
