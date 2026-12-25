import { NextResponse } from "next/server";
import { z } from "zod";
import { getLessonById } from "@/content";
import { getNote, saveNote } from "@/lib/server/progress";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const bodySchema = z.object({
  lessonId: z.string().min(1),
  body: z.string().max(10000),
});

export async function GET(request: Request) {
  const url = new URL(request.url);
  const lessonId = url.searchParams.get("lessonId") ?? "";
  if (!getLessonById(lessonId)) {
    return NextResponse.json({ error: "Unknown lesson." }, { status: 404 });
  }
  return NextResponse.json({ note: getNote(lessonId) });
}

export async function PUT(request: Request) {
  let json: unknown;
  try {
    json = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const parsed = bodySchema.safeParse(json);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid note payload." }, { status: 400 });
  }

  const { lessonId, body } = parsed.data;
  if (!getLessonById(lessonId)) {
    return NextResponse.json({ error: "Unknown lesson." }, { status: 404 });
  }

  return NextResponse.json({ note: saveNote(lessonId, body) });
}
