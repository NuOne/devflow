"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  CalendarDays,
  Hash,
  Flag,
  ListChecks,
  Folder,
  Sparkles,
  UserCircle2,
  Check,
  ChevronDown,
} from "lucide-react";
import { cn } from "@/lib/cn";

type Option<T extends string> = { id: T; label: string; tone?: string };

const PRIORITY: Option<string>[] = [
  { id: "low",    label: "Low",    tone: "bg-slate-500/10 text-slate-700 dark:text-slate-300" },
  { id: "medium", label: "Medium", tone: "bg-blue-500/10 text-blue-700 dark:text-blue-300" },
  { id: "high",   label: "High",   tone: "bg-amber-500/10 text-amber-700 dark:text-amber-400" },
  { id: "urgent", label: "Urgent", tone: "bg-red-500/10 text-red-700 dark:text-red-400" },
];

const STATUS: Option<string>[] = [
  { id: "todo",        label: "To do" },
  { id: "in_progress", label: "In progress" },
  { id: "in_review",   label: "In review" },
  { id: "done",        label: "Done" },
];

type Props = {
  projects: { id: string; key: string; name: string }[];
  users: { id: string; name: string; email: string }[];
  sprints: { id: string; name: string; status: string }[];
};

export function CreateTaskForm({ projects, users, sprints }: Props) {
  const router = useRouter();

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [projectId, setProjectId] = useState(projects[0]?.id ?? "");
  const [assigneeId, setAssigneeId] = useState<string | null>(null);
  const [priority, setPriority] = useState("medium");
  const [status, setStatus] = useState("todo");
  const [sprintId, setSprintId] = useState<string | null>(null);
  const [storyPoints, setStoryPoints] = useState<string>("");
  const [startDate, setStartDate] = useState<string>("");
  const [dueDate, setDueDate] = useState<string>("");

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const selectedProject = useMemo(
    () => projects.find((p) => p.id === projectId),
    [projects, projectId]
  );
  const selectedAssignee = useMemo(
    () => users.find((u) => u.id === assigneeId) ?? null,
    [users, assigneeId]
  );

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (!title.trim()) {
      setError("Give the task a title");
      return;
    }
    if (!projectId) {
      setError("Pick a project");
      return;
    }

    setBusy(true);
    try {
      const res = await fetch("/api/tasks", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: title.trim(),
          description: description.trim() || null,
          projectId,
          assigneeId,
          priority,
          status,
          sprintId,
          storyPoints: storyPoints ? Number(storyPoints) : null,
          startDate: startDate || null,
          dueDate: dueDate || null,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error ?? "Failed to create task");
        setBusy(false);
        return;
      }
      // Land on the board so the new task is visible in its column
      router.push("/board");
      router.refresh();
    } catch (err: any) {
      setError(err?.message ?? "Network error");
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="grid grid-cols-3 gap-6 max-w-5xl">
      {/* === Left: title, description === */}
      <div className="col-span-2 bg-muted rounded-2xl p-6 space-y-5">
        <div>
          <label className="text-xs font-medium text-muted">Task title</label>
          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g. Fix CSV export header row"
            autoFocus
            required
            className="w-full mt-1.5 px-4 py-3 bg-surface border border-default rounded-xl text-base text-fg focus:outline-none focus:ring-2 focus:ring-brand-500/30 focus:border-brand-500 transition"
          />
        </div>

        <div>
          <label className="text-xs font-medium text-muted">Description</label>
          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Add detail, context, links, acceptance criteria…"
            rows={9}
            className="w-full mt-1.5 px-4 py-3 bg-surface border border-default rounded-xl text-sm text-fg leading-relaxed focus:outline-none focus:ring-2 focus:ring-brand-500/30 focus:border-brand-500 transition resize-none"
          />
        </div>

        {/* Priority — segmented pills */}
        <div>
          <label className="text-xs font-medium text-muted flex items-center gap-1">
            <Flag size={12} /> Priority
          </label>
          <div className="mt-1.5 flex flex-wrap gap-1.5">
            {PRIORITY.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => setPriority(p.id)}
                className={cn(
                  "px-3.5 py-1.5 rounded-full text-xs font-medium transition",
                  priority === p.id
                    ? "bg-brand-600 text-white shadow-card"
                    : `${p.tone} hover:opacity-80`
                )}
              >
                {p.label}
              </button>
            ))}
          </div>
        </div>

        {/* Status */}
        <div>
          <label className="text-xs font-medium text-muted flex items-center gap-1">
            <ListChecks size={12} /> Initial status
          </label>
          <div className="mt-1.5 flex flex-wrap gap-1.5">
            {STATUS.map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => setStatus(s.id)}
                className={cn(
                  "px-3.5 py-1.5 rounded-full text-xs font-medium transition border",
                  status === s.id
                    ? "border-brand-600 bg-brand-50 text-brand-800"
                    : "border-default bg-surface text-muted hover:text-fg"
                )}
              >
                {s.label}
              </button>
            ))}
          </div>
        </div>

        {error && (
          <div className="text-sm text-red-600 bg-red-50 dark:bg-red-500/10 border border-red-200 dark:border-red-500/30 rounded-lg px-3 py-2">
            {error}
          </div>
        )}

        <div className="flex items-center justify-end gap-3 pt-1">
          <Link href="/board" className="text-sm text-muted hover:text-fg">
            Cancel
          </Link>
          <button
            type="submit"
            disabled={busy}
            className="inline-flex items-center gap-1.5 bg-brand-600 hover:bg-brand-700 text-white text-sm font-medium px-5 py-2.5 rounded-full shadow-card disabled:opacity-50 transition"
          >
            <Sparkles size={14} />
            {busy ? "Creating…" : "Create task"}
          </button>
        </div>
      </div>

      {/* === Right: meta sidebar === */}
      <div className="space-y-4">
        {/* Project */}
        <div className="bg-muted rounded-2xl p-5">
          <SidebarLabel icon={Folder}>Project</SidebarLabel>
          <Select value={projectId} onChange={setProjectId}>
            {projects.map((p) => (
              <option key={p.id} value={p.id}>
                {p.key} · {p.name}
              </option>
            ))}
          </Select>
          {selectedProject && (
            <div className="mt-2 text-[11px] text-subtle">
              New task key: <span className="font-mono text-fg">{selectedProject.key}-N</span>
            </div>
          )}
        </div>

        {/* Assignee — avatar grid + "unassigned" */}
        <div className="bg-muted rounded-2xl p-5">
          <SidebarLabel icon={UserCircle2}>Assignee</SidebarLabel>
          <button
            type="button"
            onClick={() => setAssigneeId(null)}
            className={cn(
              "mt-1 w-full flex items-center justify-between px-3 py-2 rounded-lg text-sm transition",
              assigneeId === null
                ? "bg-brand-50 text-brand-800 ring-1 ring-brand-600/40"
                : "bg-surface text-muted hover:text-fg"
            )}
          >
            <span>Unassigned</span>
            {assigneeId === null && <Check size={14} />}
          </button>
          <div className="mt-2 max-h-56 overflow-auto space-y-1">
            {users.map((u) => {
              const active = assigneeId === u.id;
              return (
                <button
                  key={u.id}
                  type="button"
                  onClick={() => setAssigneeId(u.id)}
                  className={cn(
                    "w-full flex items-center gap-2.5 px-2 py-1.5 rounded-lg text-left transition",
                    active ? "bg-brand-50 ring-1 ring-brand-600/40" : "hover:bg-surface"
                  )}
                >
                  <div className="w-7 h-7 rounded-full bg-gradient-to-br from-brand-300 to-brand-700 text-white text-[10px] font-semibold flex items-center justify-center shrink-0">
                    {u.name[0]?.toUpperCase()}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="text-sm text-fg truncate">{u.name}</div>
                    <div className="text-[10.5px] text-subtle truncate">{u.email}</div>
                  </div>
                  {active && <Check size={14} className="text-brand-700" />}
                </button>
              );
            })}
          </div>
          {selectedAssignee && (
            <div className="mt-2 text-[11px] text-subtle">
              Will be assigned to <span className="text-fg font-medium">{selectedAssignee.name}</span>.
            </div>
          )}
        </div>

        {/* Sprint */}
        {sprints.length > 0 && (
          <div className="bg-muted rounded-2xl p-5">
            <SidebarLabel icon={ListChecks}>Sprint (optional)</SidebarLabel>
            <Select
              value={sprintId ?? ""}
              onChange={(v) => setSprintId(v || null)}
            >
              <option value="">— Backlog —</option>
              {sprints.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name} {s.status === "active" ? "· active" : ""}
                </option>
              ))}
            </Select>
          </div>
        )}

        {/* Dates + story points */}
        <div className="bg-muted rounded-2xl p-5 space-y-3">
          <SidebarLabel icon={CalendarDays}>Schedule</SidebarLabel>
          <DateField label="Start date" value={startDate} onChange={setStartDate} />
          <DateField label="Due date" value={dueDate} onChange={setDueDate} />
          <div>
            <label className="text-[11px] text-subtle flex items-center gap-1">
              <Hash size={11} /> Story points
            </label>
            <input
              type="number"
              min={0}
              max={100}
              value={storyPoints}
              onChange={(e) => setStoryPoints(e.target.value)}
              placeholder="—"
              className="mt-1 w-full px-3 py-2 bg-surface border border-default rounded-lg text-sm text-fg focus:outline-none focus:ring-2 focus:ring-brand-500/30 focus:border-brand-500 transition"
            />
          </div>
        </div>
      </div>
    </form>
  );
}

function SidebarLabel({
  icon: Icon,
  children,
}: {
  icon: any;
  children: React.ReactNode;
}) {
  return (
    <div className="text-[10px] uppercase font-semibold tracking-wider text-subtle flex items-center gap-1 mb-2">
      <Icon size={11} />
      {children}
    </div>
  );
}

function Select({
  value,
  onChange,
  children,
}: {
  value: string;
  onChange: (v: string) => void;
  children: React.ReactNode;
}) {
  return (
    <div className="relative">
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full appearance-none px-3 py-2 pr-8 bg-surface border border-default rounded-lg text-sm text-fg focus:outline-none focus:ring-2 focus:ring-brand-500/30 focus:border-brand-500 transition"
      >
        {children}
      </select>
      <ChevronDown size={14} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-subtle pointer-events-none" />
    </div>
  );
}

function DateField({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
}) {
  return (
    <div>
      <label className="text-[11px] text-subtle">{label}</label>
      <input
        type="date"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="mt-1 w-full px-3 py-2 bg-surface border border-default rounded-lg text-sm text-fg focus:outline-none focus:ring-2 focus:ring-brand-500/30 focus:border-brand-500 transition"
      />
    </div>
  );
}
