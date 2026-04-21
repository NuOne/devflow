import { db } from "@/lib/db";
import { auth } from "@/auth";
import { Backlog } from "@/components/Backlog";
import { PageHeader } from "@/components/PageHeader";

export const dynamic = "force-dynamic";

export default async function BacklogPage() {
  const session = await auth();
  const isAdmin = (session?.user as any)?.role === "admin";

  const project = await db.project.findFirst({ orderBy: { createdAt: "asc" } });
  if (!project) {
    return (
      <>
        <PageHeader title="Backlog" description="No project yet" />
        <div className="px-8 py-10 text-muted text-sm">Create a project first.</div>
      </>
    );
  }

  const [tasks, sprints] = await Promise.all([
    db.task.findMany({
      where: { projectId: project.id },
      include: { assignee: { select: { id: true, name: true } } },
      orderBy: { rank: "asc" },
    }),
    db.sprint.findMany({
      where: { projectId: project.id, status: { not: "completed" } },
      orderBy: [{ status: "desc" }, { startDate: "asc" }],
    }),
  ]);

  const taskList = tasks.map((t) => ({
    id: t.id,
    key: t.key,
    title: t.title,
    status: t.status,
    priority: t.priority,
    storyPoints: t.storyPoints,
    sprintId: t.sprintId,
    assignee: t.assignee,
    rank: t.rank,
  }));

  const sprintList = sprints.map((s) => ({
    id: s.id,
    name: s.name,
    goal: s.goal,
    status: s.status,
    startDate: s.startDate?.toISOString() ?? null,
    endDate: s.endDate?.toISOString() ?? null,
  }));

  return (
    <>
      <PageHeader
        title="Backlog & Sprints"
        description="Drag tasks between the backlog and sprints to plan iterations"
      />
      <Backlog
        initialTasks={taskList}
        initialSprints={sprintList}
        isAdmin={isAdmin}
        projectId={project.id}
      />
    </>
  );
}
