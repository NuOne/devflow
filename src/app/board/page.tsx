import { db } from "@/lib/db";
import { Board } from "@/components/Board";
import { PageHeader } from "@/components/PageHeader";

export const dynamic = "force-dynamic";

export default async function BoardPage() {
  const [tasks, sprints] = await Promise.all([
    db.task.findMany({
      include: { assignee: true },
      orderBy: { createdAt: "asc" },
    }),
    db.sprint.findMany({
      where: { status: { not: "completed" } },
      orderBy: [{ status: "desc" }, { startDate: "asc" }],
      select: { id: true, name: true, status: true },
    }),
  ]);
  return (
    <>
      <PageHeader
        title="Board"
        description="Drag tasks between columns to update status"
      />
      <Board initialTasks={tasks as any} sprints={sprints} />
    </>
  );
}
