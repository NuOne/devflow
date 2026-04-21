"use client";
import { useMemo, useState } from "react";
import { Plus, Users, User as UserIcon } from "lucide-react";
import { addDays, startOfDay } from "date-fns";
import { cn } from "@/lib/cn";
import { GanttPro, type Engineer } from "./GanttPro";
import { ScheduleTaskPanel, type ProposedFormState } from "./ScheduleTaskPanel";
import {
  analyzeImpact,
  asDate,
  type ProposedTask,
  type SchedTask,
} from "@/lib/scheduling";

export function GanttClient({
  engineers,
  tasks,
  isAdmin,
  currentUserId,
  projectId,
}: {
  engineers: Engineer[];
  tasks: SchedTask[];
  isAdmin: boolean;
  currentUserId: string | null;
  projectId: string;
}) {
  const [panelOpen, setPanelOpen] = useState(false);
  const [scope, setScope] = useState<"team" | "mine">(isAdmin ? "team" : "mine");
  const [form, setForm] = useState<ProposedFormState>(() => {
    const today = startOfDay(new Date());
    return {
      title: "",
      assigneeId: "",
      startDate: toDateInput(today),
      dueDate: toDateInput(addDays(today, 3)),
      priority: "medium",
      dependsOnId: "",
    };
  });

  // Derive the proposed task object for the impact engine
  const proposed: ProposedTask | null = useMemo(() => {
    if (!panelOpen) return null;
    if (!form.title.trim() || !form.assigneeId) return null;
    if (!form.startDate || !form.dueDate) return null;
    return {
      title: form.title,
      assigneeId: form.assigneeId,
      startDate: new Date(form.startDate),
      dueDate: new Date(form.dueDate),
      dependsOnId: form.dependsOnId || null,
      priority: form.priority,
    };
  }, [form, panelOpen]);

  // Filter visible engineers based on scope
  const visibleEngineers = useMemo(() => {
    if (scope === "mine" && currentUserId) {
      return engineers.filter((e) => e.id === currentUserId);
    }
    return engineers;
  }, [engineers, scope, currentUserId]);

  const visibleTasks = useMemo(() => {
    if (scope === "mine" && currentUserId) {
      return tasks.filter((t) => t.assigneeId === currentUserId);
    }
    return tasks;
  }, [tasks, scope, currentUserId]);

  // Compute window for impact analysis
  const window = useMemo(() => {
    const today = startOfDay(new Date());
    const allDates = visibleTasks.flatMap((t) => [asDate(t.startDate), asDate(t.dueDate)]);
    if (proposed) allDates.push(proposed.startDate, proposed.dueDate);
    const earliest = allDates.length
      ? new Date(Math.min(...allDates.map((d) => d.getTime()), today.getTime() - 7 * 86400000))
      : addDays(today, -7);
    const latest = allDates.length
      ? new Date(Math.max(...allDates.map((d) => d.getTime()), today.getTime() + 30 * 86400000))
      : addDays(today, 30);
    return { min: startOfDay(earliest), max: startOfDay(latest) };
  }, [visibleTasks, proposed]);

  // Run impact analysis
  const impact = useMemo(
    () => analyzeImpact(visibleTasks, visibleEngineers, proposed, window),
    [visibleTasks, visibleEngineers, proposed, window]
  );

  // If proposed depends on a task, also surface dependent cascades from that pred
  const allCascades = useMemo(() => {
    if (!proposed?.dependsOnId) return impact.cascades;
    const pred = visibleTasks.find((t) => t.id === proposed.dependsOnId);
    if (!pred) return impact.cascades;
    // If the proposed start is later than predecessor's due, no shift needed
    // If proposed's start is BEFORE predecessor due date, predecessor must shift earlier (we don't auto-shift earlier)
    // The interesting case: proposed extends predecessor into a new "needs to finish later" — not modeled here.
    return impact.cascades;
  }, [impact.cascades, proposed, visibleTasks]);

  return (
    <>
      <div className="px-8 pt-2 flex items-center justify-between gap-3">
        <div className="flex items-center gap-1 bg-muted rounded-md p-0.5 border border-default">
          {isAdmin && (
            <button
              onClick={() => setScope("team")}
              className={cn(
                "flex items-center gap-1.5 px-3 py-1 text-xs rounded transition",
                scope === "team"
                  ? "bg-surface text-fg shadow-sm font-medium"
                  : "text-muted hover:text-fg"
              )}
            >
              <Users size={12} /> Team timeline
            </button>
          )}
          <button
            onClick={() => setScope("mine")}
            className={cn(
              "flex items-center gap-1.5 px-3 py-1 text-xs rounded transition",
              scope === "mine"
                ? "bg-surface text-fg shadow-sm font-medium"
                : "text-muted hover:text-fg"
            )}
          >
            <UserIcon size={12} /> My timeline
          </button>
        </div>

        {isAdmin && (
          <button
            onClick={() => setPanelOpen(true)}
            className="flex items-center gap-1.5 text-sm font-medium bg-brand-600 hover:bg-brand-700 text-white px-3 py-1.5 rounded-md transition"
          >
            <Plus size={14} /> Schedule task
          </button>
        )}
      </div>

      <GanttPro
        engineers={visibleEngineers}
        tasks={visibleTasks}
        proposed={proposed}
        cascades={allCascades}
        conflicts={impact.conflicts}
        capacity={impact.capacity}
      />

      {isAdmin && (
        <ScheduleTaskPanel
          open={panelOpen}
          onClose={() => setPanelOpen(false)}
          engineers={engineers}
          existingTasks={tasks}
          form={form}
          setForm={setForm}
          conflicts={impact.conflicts}
          cascades={allCascades}
          capacity={impact.capacity}
          warnings={impact.warnings}
          projectId={projectId}
        />
      )}
    </>
  );
}

function toDateInput(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}
