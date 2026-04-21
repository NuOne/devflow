import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { auth } from "@/auth";

export async function POST(req: Request) {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  // Only admins/PMs can schedule tasks for the team
  if ((session.user as any).role !== "admin") {
    return NextResponse.json({ error: "Forbidden — admin/PM only" }, { status: 403 });
  }

  const body = await req.json();
  const { title, assigneeId, startDate, dueDate, priority, dependsOnId, projectId } = body;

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
      status: "todo",
      priority: priority || "medium",
      startDate: startDate ? new Date(startDate) : null,
      dueDate: dueDate ? new Date(dueDate) : null,
      projectId,
      assigneeId: assigneeId || null,
      dependsOnId: dependsOnId || null,
    },
  });

  return NextResponse.json(task);
}
