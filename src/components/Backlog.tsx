"use client";
import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { format } from "date-fns";
import {
  ChevronDown,
  ChevronRight,
  Plus,
  Play,
  CheckCircle2,
  Inbox,
  Flag,
} from "lucide-react";
import { cn } from "@/lib/cn";

type Task = {
  id: string;
  key: string;
  title: string;
  status: string;
  priority: string;
  storyPoints: number | null;
  sprintId: string | null;
  assignee: { id: string; name: string } | null;
  rank: number;
};

type Sprint = {
  id: string;
  name: string;
  goal: string | null;
  status: string;
  startDate: string | null;
  endDate: string | null;
};

const PRIORITY: Record<string, string> = {
  urgent: "text-red-500",
  high: "text-amber-500",
  medium: "text-blue-500",
  low: "text-slate-400",
};

const STATUS_DOT: Record<string, string> = {
  todo: "bg-slate-400",
  in_progress: "bg-blue-500",
  in_review: "bg-amber-500",
  done: "bg-emerald-500",
};

export function Backlog({
  initialTasks,
  initialSprints,
  isAdmin,
  projectId,
}: {
  initialTasks: Task[];
  initialSprints: Sprint[];
  isAdmin: boolean;
  projectId: string;
}) {
  const [tasks, setTasks] = useState(initialTasks);
  const [sprints, setSprints] = useState(initialSprints);
  const [dragId, setDragId] = useState<string | null>(null);
  const [overTarget, setOverTarget] = useState<string | null>(null); // sprintId | "backlog"
  const [collapsed, setCollapsed] = useState<Record<string, boolean>>({});
  const [newSprintOpen, setNewSprintOpen] = useState(false);
  const router = useRouter();

  const backlogTasks = useMemo(
    () => tasks.filter((t) => t.sprintId === null).sort((a, b) => a.rank - b.rank),
    [tasks]
  );

  function tasksFor(sprintId: string) {
    return tasks.filter((t) => t.sprintId === sprintId).sort((a, b) => a.rank - b.rank);
  }

  function sumPoints(ts: Task[]) {
    return ts.reduce((acc, t) => acc + (t.storyPoints ?? 0), 0);
  }

  function progressFor(ts: Task[]) {
    const total = ts.length;
    if (!total) return 0;
    const done = ts.filter((t) => t.status === "done").length;
    return Math.round((done / total) * 100);
  }

  async function moveTask(taskId: string, target: string | null) {
    setTasks((prev) =>
      prev.map((t) => (t.id === taskId ? { ...t, sprintId: target } : t))
    );
    setOverTarget(null);
    setDragId(null);
    await fetch(`/api/tasks/${taskId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ sprintId: target ?? "" }),
    });
  }

  async function startSprint(sprintId: string) {
    setSprints((prev) =>
      prev.map((s) =>
        s.id === sprintId
          ? { ...s, status: "active" }
          : s.status === "active"
          ? { ...s, status: "completed" }
          : s
      )
    );
    await fetch(`/api/sprints/${sprintId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: "active" }),
    });
    router.refresh();
  }

  async function completeSprint(sprintId: string) {
    if (!confirm("Complete this sprint? Incomplete tasks will return to the backlog.")) return;
    await fetch(`/api/sprints/${sprintId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: "completed" }),
    });
    router.refresh();
  }

  return (
    <>
      <div className="grid grid-cols-[1fr_1.4fr] gap-4 px-8 py-6 min-h-[80vh]">
        {/* Backlog column */}
        <DropZone
          isOver={overTarget === "backlog"}
          onDragOver={() => setOverTarget("backlog")}
          onDrop={() => dragId && moveTask(dragId, null)}
        >
          <div className="flex items-center justify-between px-3 py-2 mb-2">
            <div className="flex items-center gap-2">
              <Inbox size={14} className="text-subtle" />
              <h2 className="text-xs font-semibold uppercase tracking-wider text-fg">
                Backlog
              </h2>
              <span className="text-[11px] text-subtle">
                {backlogTasks.length} · {sumPoints(backlogTasks)}pts
              </span>
            </div>
          </div>
          <div className="space-y-1.5">
            {backlogTasks.map((t) => (
              <TaskRow
                key={t.id}
                task={t}
                onDragStart={() => setDragId(t.id)}
                onDragEnd={() => setDragId(null)}
              />
            ))}
            {!backlogTasks.length && (
              <div className="text-center text-xs text-subtle py-8 italic">
                Backlog is empty — drag from a sprint to defer it.
              </div>
            )}
          </div>
        </DropZone>

        {/* Sprints column */}
        <div>
          <div className="flex items-center justify-between px-3 py-2 mb-2">
            <div className="flex items-center gap-2">
              <Flag size={14} className="text-subtle" />
              <h2 className="text-xs font-semibold uppercase tracking-wider text-fg">
                Sprints
              </h2>
              <span className="text-[11px] text-subtle">{sprints.length} total</span>
            </div>
            {isAdmin && (
              <button
                onClick={() => setNewSprintOpen(true)}
                className="flex items-center gap-1 text-xs font-medium bg-brand-600 hover:bg-brand-700 text-white px-2.5 py-1 rounded-md transition"
              >
                <Plus size={12} /> New sprint
              </button>
            )}
          </div>

          <div className="space-y-3">
            {sprints.map((s) => {
              const ts = tasksFor(s.id);
              const isCollapsed = collapsed[s.id] ?? false;
              return (
                <DropZone
                  key={s.id}
                  isOver={overTarget === s.id}
                  onDragOver={() => setOverTarget(s.id)}
                  onDrop={() => dragId && moveTask(dragId, s.id)}
                  variant="sprint"
                  status={s.status}
                >
                  <div className="px-3 py-2.5 flex items-center gap-2">
                    <button
                      onClick={() =>
                        setCollapsed((c) => ({ ...c, [s.id]: !isCollapsed }))
                      }
                      className="text-subtle hover:text-fg"
                    >
                      {isCollapsed ? <ChevronRight size={14} /> : <ChevronDown size={14} />}
                    </button>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <h3 className="text-sm font-semibold text-fg truncate">{s.name}</h3>
                        <SprintStatusBadge status={s.status} />
                      </div>
                      {s.goal && (
                        <div className="text-[11px] text-subtle truncate">{s.goal}</div>
                      )}
                    </div>
                    <div className="text-[11px] text-muted text-right shrink-0">
                      <div>{ts.length} tasks · {sumPoints(ts)}pts</div>
                      {s.startDate && s.endDate && (
                        <div className="text-subtle">
                          {format(new Date(s.startDate), "MMM d")} →{" "}
                          {format(new Date(s.endDate), "MMM d")}
                        </div>
                      )}
                    </div>
                    {isAdmin && (
                      <div className="flex items-center gap-1 ml-1">
                        {s.status === "planned" && (
                          <button
                            onClick={() => startSprint(s.id)}
                            className="flex items-center gap-1 text-[11px] font-medium bg-emerald-600 hover:bg-emerald-700 text-white px-2 py-1 rounded transition"
                            title="Start this sprint"
                          >
                            <Play size={11} /> Start
                          </button>
                        )}
                        {s.status === "active" && (
                          <button
                            onClick={() => completeSprint(s.id)}
                            className="flex items-center gap-1 text-[11px] font-medium bg-slate-600 hover:bg-slate-700 text-white px-2 py-1 rounded transition"
                            title="Complete sprint"
                          >
                            <CheckCircle2 size={11} /> Complete
                          </button>
                        )}
                      </div>
                    )}
                  </div>

                  {s.status === "active" && ts.length > 0 && (
                    <div className="px-3 pb-2">
                      <div className="h-1 bg-muted rounded-full overflow-hidden">
                        <div
                          className="h-full bg-emerald-500 rounded-full transition-all"
                          style={{ width: `${progressFor(ts)}%` }}
                        />
                      </div>
                    </div>
                  )}

                  {!isCollapsed && (
                    <div className="px-3 pb-3 space-y-1.5">
                      {ts.map((t) => (
                        <TaskRow
                          key={t.id}
                          task={t}
                          onDragStart={() => setDragId(t.id)}
                          onDragEnd={() => setDragId(null)}
                        />
                      ))}
                      {!ts.length && (
                        <div className="text-center text-[11px] text-subtle py-3 italic border border-dashed border-default rounded-md">
                          Drag tasks here to plan this sprint
                        </div>
                      )}
                    </div>
                  )}
                </DropZone>
              );
            })}
          </div>
        </div>
      </div>

      {newSprintOpen && (
        <NewSprintModal
          projectId={projectId}
          onClose={() => setNewSprintOpen(false)}
          onCreated={() => {
            setNewSprintOpen(false);
            router.refresh();
          }}
        />
      )}
    </>
  );
}

function TaskRow({
  task,
  onDragStart,
  onDragEnd,
}: {
  task: Task;
  onDragStart: () => void;
  onDragEnd: () => void;
}) {
  return (
    <div
      draggable
      onDragStart={onDragStart}
      onDragEnd={onDragEnd}
      className="bg-surface border border-default rounded-md px-2.5 py-2 flex items-center gap-2.5 cursor-grab active:cursor-grabbing hover:shadow-card transition group"
    >
      <span className={cn("w-1.5 h-1.5 rounded-full shrink-0", STATUS_DOT[task.status])} />
      <span className="font-mono text-[10px] text-subtle shrink-0">{task.key}</span>
      <span className="text-sm text-fg flex-1 truncate">{task.title}</span>
      <Flag size={11} className={cn("shrink-0", PRIORITY[task.priority])} />
      {task.storyPoints != null && (
        <span className="text-[10px] font-semibold bg-muted text-muted px-1.5 py-0.5 rounded shrink-0">
          {task.storyPoints}
        </span>
      )}
      {task.assignee && (
        <div
          className="w-5 h-5 rounded-full bg-gradient-to-br from-brand-400 to-brand-600 text-white text-[10px] font-semibold flex items-center justify-center ring-2 ring-surface shrink-0"
          title={task.assignee.name}
        >
          {task.assignee.name[0]}
        </div>
      )}
    </div>
  );
}

function DropZone({
  children,
  isOver,
  onDragOver,
  onDrop,
  variant = "backlog",
  status,
}: {
  children: React.ReactNode;
  isOver: boolean;
  onDragOver: () => void;
  onDrop: () => void;
  variant?: "backlog" | "sprint";
  status?: string;
}) {
  return (
    <div
      onDragOver={(e) => {
        e.preventDefault();
        onDragOver();
      }}
      onDrop={onDrop}
      className={cn(
        "rounded-xl border transition",
        variant === "backlog"
          ? "bg-muted/40 border-default p-2"
          : status === "active"
          ? "bg-emerald-500/5 border-emerald-500/30"
          : "bg-muted/30 border-default",
        isOver && "ring-2 ring-brand-500/40 bg-accent-soft"
      )}
    >
      {children}
    </div>
  );
}

function SprintStatusBadge({ status }: { status: string }) {
  const cls =
    status === "active"
      ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-400"
      : status === "completed"
      ? "bg-slate-500/15 text-slate-600 dark:text-slate-400"
      : "bg-blue-500/15 text-blue-700 dark:text-blue-400";
  return (
    <span className={cn("text-[9px] uppercase tracking-wider px-1.5 py-0.5 rounded font-semibold", cls)}>
      {status}
    </span>
  );
}

function NewSprintModal({
  projectId,
  onClose,
  onCreated,
}: {
  projectId: string;
  onClose: () => void;
  onCreated: () => void;
}) {
  const [name, setName] = useState("");
  const [goal, setGoal] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function submit() {
    if (!name.trim()) return;
    setSubmitting(true);
    await fetch("/api/sprints", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, goal, startDate, endDate, projectId }),
    });
    setSubmitting(false);
    onCreated();
  }

  return (
    <div className="fixed inset-0 bg-black/40 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="bg-surface rounded-xl shadow-pop w-full max-w-md border border-default">
        <div className="px-5 py-4 border-b border-default">
          <div className="text-sm font-semibold text-fg">New sprint</div>
          <div className="text-[11px] text-subtle">2-week iterations work best</div>
        </div>
        <div className="p-5 space-y-3">
          <div>
            <div className="text-[10px] uppercase tracking-wider font-semibold text-subtle mb-1">
              Name
            </div>
            <input
              autoFocus
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Sprint 16 — Performance"
              className="w-full bg-muted border border-default rounded-md px-3 py-1.5 text-sm"
            />
          </div>
          <div>
            <div className="text-[10px] uppercase tracking-wider font-semibold text-subtle mb-1">
              Goal (optional)
            </div>
            <input
              value={goal}
              onChange={(e) => setGoal(e.target.value)}
              placeholder="What does success look like?"
              className="w-full bg-muted border border-default rounded-md px-3 py-1.5 text-sm"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <div className="text-[10px] uppercase tracking-wider font-semibold text-subtle mb-1">
                Start
              </div>
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="w-full bg-muted border border-default rounded-md px-3 py-1.5 text-sm"
              />
            </div>
            <div>
              <div className="text-[10px] uppercase tracking-wider font-semibold text-subtle mb-1">
                End
              </div>
              <input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="w-full bg-muted border border-default rounded-md px-3 py-1.5 text-sm"
              />
            </div>
          </div>
        </div>
        <div className="px-5 py-3 border-t border-default flex items-center justify-end gap-2 bg-muted/40">
          <button
            onClick={onClose}
            className="px-3 py-1.5 text-sm text-muted hover:text-fg rounded-md hover:bg-surface-hover transition"
          >
            Cancel
          </button>
          <button
            onClick={submit}
            disabled={!name.trim() || submitting}
            className={cn(
              "px-3 py-1.5 text-sm font-medium rounded-md text-white transition",
              name.trim() ? "bg-brand-600 hover:bg-brand-700" : "bg-brand-600/40 cursor-not-allowed"
            )}
          >
            {submitting ? "Creating…" : "Create sprint"}
          </button>
        </div>
      </div>
    </div>
  );
}
