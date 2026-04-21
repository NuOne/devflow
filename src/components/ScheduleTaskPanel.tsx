"use client";
import { useState } from "react";
import { format } from "date-fns";
import { useRouter } from "next/navigation";
import { X, AlertTriangle, TrendingUp, Calendar as CalIcon } from "lucide-react";
import { cn } from "@/lib/cn";
import type { Cascade, Conflict, Capacity } from "@/lib/scheduling";
import type { Engineer } from "./GanttPro";

export type ProposedFormState = {
  title: string;
  assigneeId: string;
  startDate: string; // yyyy-mm-dd
  dueDate: string;
  priority: string;
  dependsOnId: string;
};

export function ScheduleTaskPanel({
  open,
  onClose,
  engineers,
  existingTasks,
  form,
  setForm,
  conflicts,
  cascades,
  capacity,
  warnings,
  projectId,
}: {
  open: boolean;
  onClose: () => void;
  engineers: Engineer[];
  existingTasks: { id: string; key?: string; title: string; assigneeId: string | null }[];
  form: ProposedFormState;
  setForm: (f: ProposedFormState) => void;
  conflicts: Conflict[];
  cascades: Cascade[];
  capacity: Capacity[];
  warnings: string[];
  projectId: string;
}) {
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const router = useRouter();

  const propConflicts = conflicts.filter((c) => c.with === "proposed");
  const assigneeCapacity = capacity.find((c) => c.assigneeId === form.assigneeId);

  function update<K extends keyof ProposedFormState>(k: K, v: ProposedFormState[K]) {
    setForm({ ...form, [k]: v });
  }

  async function submit() {
    setSubmitting(true);
    setError(null);
    try {
      const res = await fetch("/api/tasks", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: form.title,
          assigneeId: form.assigneeId || null,
          startDate: form.startDate,
          dueDate: form.dueDate,
          priority: form.priority,
          dependsOnId: form.dependsOnId || null,
          projectId,
        }),
      });
      if (!res.ok) {
        const j = await res.json().catch(() => ({}));
        throw new Error(j.error || "Failed to create task");
      }
      onClose();
      router.refresh();
    } catch (e: any) {
      setError(e.message);
    } finally {
      setSubmitting(false);
    }
  }

  const canSubmit =
    form.title.trim() &&
    form.assigneeId &&
    form.startDate &&
    form.dueDate &&
    new Date(form.dueDate) >= new Date(form.startDate);

  return (
    <>
      {/* Backdrop */}
      <div
        className={cn(
          "fixed inset-0 bg-black/30 backdrop-blur-sm z-30 transition-opacity",
          open ? "opacity-100" : "opacity-0 pointer-events-none"
        )}
        onClick={onClose}
      />
      {/* Panel */}
      <aside
        className={cn(
          "fixed top-0 right-0 h-full w-[420px] bg-surface border-l border-default shadow-pop z-40 flex flex-col transition-transform",
          open ? "translate-x-0" : "translate-x-full"
        )}
      >
        <div className="px-5 py-4 border-b border-default flex items-center justify-between">
          <div>
            <div className="text-sm font-semibold text-fg">Schedule new task</div>
            <div className="text-[11px] text-subtle">Live timeline impact preview</div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-subtle hover:text-fg hover:bg-surface-hover rounded transition"
          >
            <X size={16} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-5 py-4 space-y-4">
          <Field label="Title">
            <input
              autoFocus
              value={form.title}
              onChange={(e) => update("title", e.target.value)}
              placeholder="e.g. Refactor billing module"
              className="w-full bg-muted border border-default rounded-md px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500/40"
            />
          </Field>

          <Field label="Assignee">
            <select
              value={form.assigneeId}
              onChange={(e) => update("assigneeId", e.target.value)}
              className="w-full bg-muted border border-default rounded-md px-3 py-1.5 text-sm"
            >
              <option value="">— Select engineer —</option>
              {engineers.map((e) => (
                <option key={e.id} value={e.id}>
                  {e.name}
                </option>
              ))}
            </select>
          </Field>

          <div className="grid grid-cols-2 gap-3">
            <Field label="Start">
              <input
                type="date"
                value={form.startDate}
                onChange={(e) => update("startDate", e.target.value)}
                className="w-full bg-muted border border-default rounded-md px-3 py-1.5 text-sm"
              />
            </Field>
            <Field label="Due">
              <input
                type="date"
                value={form.dueDate}
                onChange={(e) => update("dueDate", e.target.value)}
                className="w-full bg-muted border border-default rounded-md px-3 py-1.5 text-sm"
              />
            </Field>
          </div>

          <Field label="Priority">
            <div className="grid grid-cols-4 gap-1.5">
              {(["low", "medium", "high", "urgent"] as const).map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => update("priority", p)}
                  className={cn(
                    "text-xs uppercase tracking-wider py-1.5 rounded-md border transition",
                    form.priority === p
                      ? "bg-brand-500/15 border-brand-500 text-brand-700 dark:text-brand-300 font-semibold"
                      : "bg-muted border-default text-muted hover:text-fg"
                  )}
                >
                  {p}
                </button>
              ))}
            </div>
          </Field>

          <Field label="Depends on (optional)">
            <select
              value={form.dependsOnId}
              onChange={(e) => update("dependsOnId", e.target.value)}
              className="w-full bg-muted border border-default rounded-md px-3 py-1.5 text-sm"
            >
              <option value="">— None —</option>
              {existingTasks.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.key ? `${t.key} · ` : ""}
                  {t.title}
                </option>
              ))}
            </select>
          </Field>

          {/* Live impact summary */}
          <div className="border-t border-default pt-4 space-y-3">
            <div className="text-[10px] uppercase tracking-wider font-semibold text-subtle">
              Timeline impact
            </div>

            <ImpactBlock
              icon={<CalIcon size={14} />}
              tone="neutral"
              title={
                form.startDate && form.dueDate
                  ? `${dayCount(form.startDate, form.dueDate)} day window`
                  : "Pick start & due dates"
              }
              detail={
                form.startDate && form.dueDate
                  ? `${format(new Date(form.startDate), "MMM d")} → ${format(
                      new Date(form.dueDate),
                      "MMM d"
                    )}`
                  : "—"
              }
            />

            {assigneeCapacity && (
              <ImpactBlock
                icon={<TrendingUp size={14} />}
                tone={
                  assigneeCapacity.utilizationAfter > 1
                    ? "danger"
                    : assigneeCapacity.utilizationAfter > 0.85
                    ? "warning"
                    : "ok"
                }
                title={`Assignee load: ${Math.round(
                  assigneeCapacity.utilizationBefore * 100
                )}% → ${Math.round(assigneeCapacity.utilizationAfter * 100)}%`}
                detail={
                  assigneeCapacity.utilizationAfter > 1
                    ? `Over capacity by ${Math.round(
                        (assigneeCapacity.utilizationAfter - 1) * 100
                      )}% on the visible window`
                    : `${assigneeCapacity.bookedDaysAfter} of ${assigneeCapacity.workingDays} working days booked`
                }
              />
            )}

            {propConflicts.length > 0 && (
              <ImpactBlock
                icon={<AlertTriangle size={14} />}
                tone="danger"
                title={`${propConflicts.length} conflict${propConflicts.length > 1 ? "s" : ""} with existing tasks`}
                detail="Highlighted in red on the timeline"
              />
            )}

            {cascades.length > 0 && (
              <ImpactBlock
                icon={<TrendingUp size={14} />}
                tone="warning"
                title={`${cascades.length} dependent task${cascades.length > 1 ? "s" : ""} will shift`}
                detail="Shown as ghost bars on the Gantt"
              />
            )}

            {warnings.map((w, i) => (
              <ImpactBlock key={i} icon={<AlertTriangle size={14} />} tone="warning" title={w} />
            ))}

            {!warnings.length && !propConflicts.length && form.assigneeId && form.startDate && form.dueDate && (
              <div className="text-[11px] text-emerald-600 dark:text-emerald-400 px-2.5 py-1.5">
                ✓ No conflicts. Safe to schedule.
              </div>
            )}
          </div>
        </div>

        {error && (
          <div className="px-5 py-2 text-xs text-red-600 dark:text-red-400 border-t border-default">
            {error}
          </div>
        )}

        <div className="px-5 py-3 border-t border-default flex items-center justify-end gap-2 bg-muted/40">
          <button
            onClick={onClose}
            className="px-3 py-1.5 text-sm text-muted hover:text-fg rounded-md hover:bg-surface-hover transition"
          >
            Cancel
          </button>
          <button
            onClick={submit}
            disabled={!canSubmit || submitting}
            className={cn(
              "px-3 py-1.5 text-sm font-medium rounded-md transition text-white",
              canSubmit
                ? "bg-brand-600 hover:bg-brand-700"
                : "bg-brand-600/40 cursor-not-allowed"
            )}
          >
            {submitting ? "Scheduling…" : "Schedule task"}
          </button>
        </div>
      </aside>
    </>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <div className="text-[10px] uppercase tracking-wider font-semibold text-subtle mb-1">
        {label}
      </div>
      {children}
    </label>
  );
}

function ImpactBlock({
  icon,
  tone,
  title,
  detail,
}: {
  icon: React.ReactNode;
  tone: "ok" | "warning" | "danger" | "neutral";
  title: string;
  detail?: string;
}) {
  const toneCls = {
    ok: "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-500/30",
    warning: "bg-amber-500/10 text-amber-700 dark:text-amber-400 border-amber-500/30",
    danger: "bg-red-500/10 text-red-700 dark:text-red-400 border-red-500/30",
    neutral: "bg-muted text-fg border-default",
  }[tone];
  return (
    <div className={cn("border rounded-md px-2.5 py-2 flex gap-2.5", toneCls)}>
      <div className="mt-0.5">{icon}</div>
      <div className="flex-1 min-w-0">
        <div className="text-xs font-medium">{title}</div>
        {detail && <div className="text-[11px] opacity-80 mt-0.5">{detail}</div>}
      </div>
    </div>
  );
}

function dayCount(start: string, due: string): number {
  const a = new Date(start);
  const b = new Date(due);
  return Math.max(1, Math.round((b.getTime() - a.getTime()) / 86400000) + 1);
}
