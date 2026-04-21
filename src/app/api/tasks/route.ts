import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { auth } from "@/auth";

/**
 * POST /api/tasks — create a task.
 * Admin/PM only. Generates a `<PROJECT_KEY>-N` key automatically.
 */
export async function POST(req: Request) {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if ((session.user as any).role !== "admin") {
    return NextResponse.json({ error: "Forbidden — admin/PM only" }, { status: 403 });
  }

  const body = await req.json().catch(() => ({}));
  const {
    title,
    description,
    assigneeId,
    startDate,
    dueDate,
    priority,
    status,
    storyPoints,
    sprintId,
    dependsOnId,
    projectId,
  } = body;

  if (!title || !projectId) {
    return NextResponse.json({ error: "title and projectId are required" }, { status: 400 });
  }

  // Auto-generate task key: <PROJECT_KEY>-N
  const project = await db.project.findUnique({ where: { id: projectId } });
  if (!project) return NextResponse.json({ error: "Project not found" }, { status: 404 });
  const count = await db.task.count({ where: { projectId } });
  const key = `${project.key}-${count + 1}`;

  const task = await db.task.create({
    data: {
      key,
      title,
      description: description || null,
      status: status || "todo",
      priority: priority || "medium",
      storyPoints: typeof storyPoints === "number" ? storyPoints : null,
      startDate: startDate ? new Date(startDate) : null,
      dueDate: dueDate ? new Date(dueDate) : null,
      projectId,
      assigneeId: assigneeId || null,
      sprintId: sprintId || null,
      dependsOnId: dependsOnId || null,
    },
  });

  return NextResponse.json(task, { status: 201 });
}
