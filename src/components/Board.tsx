"use client";
import { useMemo, useState } from "react";
import { cn } from "@/lib/cn";

type Task = {
  id: string;
  key: string;
  title: string;
  status: string;
  priority: string;
  storyPoints?: number | null;
  sprintId?: string | null;
  assignee?: { name: string } | null;
};

type Sprint = { id: string; name: string; status: string };

const COLUMNS = [
  { id: "todo", label: "To do", accent: "bg-slate-400" },
  { id: "in_progress", label: "In progress", accent: "bg-blue-500" },
  { id: "in_review", label: "In review", accent: "bg-amber-500" },
  { id: "done", label: "Done", accent: "bg-emerald-500" },
];

const PRIORITY_DOT: Record<string, string> = {
  low: "bg-slate-400",
  medium: "bg-blue-500",
  high: "bg-amber-500",
  urgent: "bg-red-500",
};

export function Board({
  initialTasks,
  sprints = [],
}: {
  initialTasks: Task[];
  sprints?: Sprint[];
}) {
  const [tasks, setTasks] = useState(initialTasks);
  const [dragId, setDragId] = useState<string | null>(null);
  const [overCol, setOverCol] = useState<string | null>(null);

  // Default scope: active sprint if there is one, else "all"
  const activeSprint = sprints.find((s) => s.status === "active");
  const [scope, setScope] = useState<string>(activeSprint?.id ?? "all");

  const visibleTasks = useMemo(() => {
    if (scope === "all") return tasks;
    if (scope === "backlog") return tasks.filter((t) => !t.sprintId);
    return tasks.filter((t) => t.sprintId === scope);
  }, [tasks, scope]);

  async function moveTask(id: string, status: string) {
    setTasks((prev) => prev.map((t) => (t.id === id ? { ...t, status } : t)));
    setOverCol(null);
    await fetch(`/api/tasks/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
  }

  return (
    <>
      {sprints.length > 0 && (
        <div className="px-8 pt-2 flex items-center gap-2">
          <span className="text-[10px] uppercase tracking-wider font-semibold text-subtle">
            View
          </span>
          <select
            value={scope}
            onChange={(e) => setScope(e.target.value)}
            className="bg-muted border border-default rounded-md px-2.5 py-1 text-xs"
          >
            {activeSprint && (
              <option value={activeSprint.id}>★ {activeSprint.name} (active)</option>
            )}
            {sprints
              .filter((s) => s.id !== activeSprint?.id)
              .map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name} ({s.status})
                </option>
              ))}
            <option value="backlog">Backlog only</option>
            <option value="all">All tasks</option>
          </select>
          <span className="text-[11px] text-subtle ml-1">
            {visibleTasks.length} tasks
          </span>
        </div>
      )}

      <div className="grid grid-cols-4 gap-4 px-8 py-6">
        {COLUMNS.map((col) => {
          const colTasks = visibleTasks.filter((t) => t.status === col.id);
          return (
            <div
              key={col.id}
              className={cn(
                "bg-muted rounded-xl p-2.5 min-h-[70vh] transition",
                overCol === col.id && "ring-2 ring-brand-500/30 bg-accent-soft"
              )}
              onDragOver={(e) => {
                e.preventDefault();
                setOverCol(col.id);
              }}
              onDragLeave={() => setOverCol(null)}
              onDrop={() => dragId && moveTask(dragId, col.id)}
            >
              <div className="flex items-center justify-between px-2 py-1.5 mb-1">
                <div className="flex items-center gap-2">
                  <span className={cn("w-1.5 h-1.5 rounded-full", col.accent)} />
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-muted">
                    {col.label}
                  </h3>
                  <span className="text-xs text-subtle">{colTasks.length}</span>
                </div>
                <button className="w-5 h-5 flex items-center justify-center text-subtle hover:text-fg hover:bg-surface-hover rounded text-sm">
                  +
                </button>
              </div>
              <div className="space-y-2">
                {colTasks.map((t) => (
                  <div
                    key={t.id}
                    draggable
                    onDragStart={() => setDragId(t.id)}
                    className="group bg-surface p-3 rounded-lg border border-default shadow-card hover:shadow-pop cursor-grab active:cursor-grabbing transition"
                  >
                    <div className="flex items-start justify-between gap-2 mb-1.5">
                      <span className="font-mono text-[10px] text-subtle">{t.key}</span>
                      <div className="flex items-center gap-1.5">
                        <span
                          className={cn("w-1.5 h-1.5 rounded-full", PRIORITY_DOT[t.priority])}
                          title={t.priority}
                        />
                        <span className="text-[10px] uppercase tracking-wider text-subtle">
                          {t.priority}
                        </span>
                      </div>
                    </div>
                    <div className="text-sm font-medium text-fg leading-snug">{t.title}</div>
                    <div className="mt-3 flex items-center justify-between gap-2">
                      {t.assignee ? (
                        <div className="flex items-center gap-2">
                          <div className="w-5 h-5 rounded-full bg-gradient-to-br from-brand-400 to-brand-600 text-white text-[10px] font-semibold flex items-center justify-center ring-2 ring-surface">
                            {t.assignee.name[0]}
                          </div>
                          <span className="text-xs text-muted">{t.assignee.name}</span>
                        </div>
                      ) : <span />}
                      {t.storyPoints != null && (
                        <span className="text-[10px] font-semibold bg-muted text-muted px-1.5 py-0.5 rounded">
                          {t.storyPoints}pt
                        </span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          );
        })}
      </div>
    </>
  );
}
