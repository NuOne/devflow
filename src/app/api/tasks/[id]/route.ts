import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { auth } from "@/auth";
import { taskStatusToTicketStatus } from "@/lib/ticket-status";

export async function PATCH(req: Request, { params }: { params: { id: string } }) {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const body = await req.json();

  // Whitelist updatable fields
  const data: Record<string, any> = {};
  for (const k of [
    "title", "description", "status", "priority", "storyPoints",
    "startDate", "dueDate", "assigneeId", "releaseId", "sprintId",
    "dependsOnId", "rank",
  ]) {
    if (k in body) {
      // sprintId === "" coerces to null (move to backlog)
      if ((k === "sprintId" || k === "assigneeId" || k === "releaseId" || k === "dependsOnId") && body[k] === "") {
        data[k] = null;
      } else if ((k === "startDate" || k === "dueDate") && typeof body[k] === "string") {
        data[k] = new Date(body[k]);
      } else {
        data[k] = body[k];
      }
    }
  }

  const task = await db.task.update({ where: { id: params.id }, data });

  // Cascade: if task status changed, update any linked tickets' status
  if (data.status) {
    const mapped = taskStatusToTicketStatus(data.status);
    await db.ticket.updateMany({
      where: { taskId: task.id },
      data: { status: mapped, updatedAt: new Date() },
    });
  }

  return NextResponse.json(task);
}

export async function DELETE(_req: Request, { params }: { params: { id: string } }) {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  await db.task.delete({ where: { id: params.id } });
  return NextResponse.json({ ok: true });
}
