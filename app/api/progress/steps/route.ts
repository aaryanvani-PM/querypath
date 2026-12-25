import { NextResponse } from "next/server";
import { z } from "zod";
import { getLessonById, getProjectById } from "@/content";
import { getProgressSnapshot, markStepComplete } from "@/lib/server/progress";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const bodySchema = z.object({
  itemType: z.enum(["lesson", "project"]),
  itemId: z.string().min(1),
  stepId: z.string().min(1),
});

export async function POST(request: Request) {
  let json: unknown;
  try {
    json = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const parsed = bodySchema.safeParse(json);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid progress payload." }, { status: 400 });
  }

  const { itemType, itemId, stepId } = parsed.data;
  let validStep = false;

  if (itemType === "lesson") {
    const lesson = getLessonById(itemId);
    validStep = Boolean(lesson?.steps.some((step) => step.id === stepId));
  } else {
    const project = getProjectById(itemId);
    validStep = Boolean(project?.tasks.some((task) => task.id === stepId));
  }

  if (!validStep) {
    return NextResponse.json({ error: "Unknown lesson, project, or step." }, { status: 404 });
  }

  markStepComplete(itemType, itemId, stepId);
  return NextResponse.json(getProgressSnapshot());
}
