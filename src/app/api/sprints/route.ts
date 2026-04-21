import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { auth } from "@/auth";

export async function POST(req: Request) {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if ((session.user as any).role !== "admin") {
    return NextResponse.json({ error: "Forbidden — admin/PM only" }, { status: 403 });
  }

  const { name, goal, startDate, endDate, projectId } = await req.json();
  if (!name || !projectId) {
    return NextResponse.json({ error: "name and projectId required" }, { status: 400 });
  }

  const sprint = await db.sprint.create({
    data: {
      name,
      goal: goal || null,
      status: "planned",
      startDate: startDate ? new Date(startDate) : null,
      endDate: endDate ? new Date(endDate) : null,
      projectId,
    },
  });

  return NextResponse.json(sprint);
}
