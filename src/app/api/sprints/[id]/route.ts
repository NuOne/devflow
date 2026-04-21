import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { auth } from "@/auth";

export async function PATCH(req: Request, { params }: { params: { id: string } }) {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if ((session.user as any).role !== "admin") {
    return NextResponse.json({ error: "Forbidden — admin/PM only" }, { status: 403 });
  }

  const data = await req.json();

  // Starting a sprint? Ensure no other sprint is active in this project.
  if (data.status === "active") {
    const sprint = await db.sprint.findUnique({ where: { id: params.id } });
    if (sprint) {
      await db.sprint.updateMany({
        where: { projectId: sprint.projectId, status: "active", id: { not: params.id } },
        data: { status: "completed" },
      });
    }
  }

  // Completing a sprint? Move incomplete tasks back to backlog.
  if (data.status === "completed") {
    await db.task.updateMany({
      where: { sprintId: params.id, status: { not: "done" } },
      data: { sprintId: null },
    });
  }

  const sprint = await db.sprint.update({
    where: { id: params.id },
    data: {
      ...(data.name !== undefined && { name: data.name }),
      ...(data.goal !== undefined && { goal: data.goal }),
      ...(data.status !== undefined && { status: data.status }),
      ...(data.startDate !== undefined && { startDate: data.startDate ? new Date(data.startDate) : null }),
      ...(data.endDate !== undefined && { endDate: data.endDate ? new Date(data.endDate) : null }),
    },
  });

  return NextResponse.json(sprint);
}

export async function DELETE(_req: Request, { params }: { params: { id: string } }) {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if ((session.user as any).role !== "admin") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
  // Move tasks back to backlog before deleting
  await db.task.updateMany({ where: { sprintId: params.id }, data: { sprintId: null } });
  await db.sprint.delete({ where: { id: params.id } });
  return NextResponse.json({ ok: true });
}
