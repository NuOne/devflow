import { db } from "@/lib/db";
import { auth } from "@/auth";
import { GanttClient } from "@/components/GanttClient";
import { PageHeader } from "@/components/PageHeader";

export const dynamic = "force-dynamic";

export default async function GanttPage() {
  const session = await auth();
  const isAdmin = (session?.user as any)?.role === "admin";
  const currentUserId = (session?.user as any)?.id ?? null;

  const [tasks, engineers, project] = await Promise.all([
    db.task.findMany({
      where: { startDate: { not: null }, dueDate: { not: null } },
      include: { assignee: true },
      orderBy: { startDate: "asc" },
    }),
    db.user.findMany({ orderBy: { name: "asc" } }),
    db.project.findFirst({ orderBy: { createdAt: "asc" } }),
  ]);

  const schedTasks = tasks.map((t) => ({
    id: t.id,
    key: t.key,
    title: t.title,
    status: t.status,
    priority: t.priority,
    startDate: t.startDate!.toISOString(),
    dueDate: t.dueDate!.toISOString(),
    assigneeId: t.assigneeId,
    dependsOnId: t.dependsOnId,
  }));

  const engineerList = engineers.map((u) => ({
    id: u.id,
    name: u.name,
    email: u.email,
    role: u.role,
  }));

  return (
    <>
      <PageHeader
        title="Timeline"
        description={
          isAdmin
            ? "Per-engineer schedule with capacity, conflicts and live impact preview"
            : "Your scheduled tasks and team timeline"
        }
      />
      <GanttClient
        engineers={engineerList}
        tasks={schedTasks}
        isAdmin={isAdmin}
        currentUserId={currentUserId}
        projectId={project?.id ?? ""}
      />
    </>
  );
}
