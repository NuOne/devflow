import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { auth } from "@/auth";
import { db } from "@/lib/db";
import { ThemeToggle } from "@/components/ThemeToggle";
import { CreateTaskForm } from "@/components/CreateTaskForm";

export const dynamic = "force-dynamic";

/**
 * /tasks/new — admin form to create a new task.
 * Server component fetches the projects/users/sprints once so the form
 * client component just renders selectors over a static list.
 */
export default async function NewTaskPage() {
  const session = await auth();
  if (!session?.user) redirect("/login");

  // Even for non-admins we render the page — the API will refuse and the
  // form surfaces the 403 inline. That's friendlier than a hard redirect.

  const [projects, users, sprints] = await Promise.all([
    db.project.findMany({ orderBy: { name: "asc" }, select: { id: true, key: true, name: true } }),
    db.user.findMany({ orderBy: { name: "asc" }, select: { id: true, name: true, email: true } }),
    db.sprint.findMany({
      where: { status: { not: "completed" } },
      orderBy: [{ status: "desc" }, { startDate: "asc" }],
      select: { id: true, name: true, status: true },
    }),
  ]);

  return (
    <div className="px-2 pt-2">
      <div className="bg-surface rounded-3xl shadow-card overflow-hidden h-[calc(100vh-1.25rem)] flex flex-col">
        <div className="px-8 pt-6 pb-4 flex items-center justify-between border-b border-default">
          <div className="flex items-center gap-3">
            <Link
              href="/board"
              className="w-9 h-9 rounded-full bg-muted flex items-center justify-center text-subtle hover:text-fg transition"
            >
              <ArrowLeft size={16} />
            </Link>
            <div>
              <h1 className="text-2xl font-semibold tracking-tight text-fg">Create New Task</h1>
              <div className="text-sm text-subtle">
                Add a task, assign it to a teammate, and slot it into a sprint.
              </div>
            </div>
          </div>
          <ThemeToggle />
        </div>

        <div className="flex-1 overflow-auto px-8 py-6">
          <CreateTaskForm projects={projects} users={users} sprints={sprints} />
        </div>
      </div>
    </div>
  );
}
