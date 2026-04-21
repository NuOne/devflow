"use client";
import { useMemo } from "react";
import {
  addDays,
  differenceInCalendarDays,
  format,
  isSameDay,
  startOfDay,
} from "date-fns";
import { cn } from "@/lib/cn";
import {
  asDate,
  type Cascade,
  type Capacity,
  type Conflict,
  type ProposedTask,
  type SchedTask,
} from "@/lib/scheduling";

export type Engineer = {
  id: string;
  name: string;
  email: string;
  role?: string;
};

const STATUS: Record<string, string> = {
  todo: "bg-slate-400/90",
  in_progress: "bg-gradient-to-r from-brand-500 to-brand-400",
  in_review: "bg-gradient-to-r from-amber-500 to-amber-400",
  done: "bg-gradient-to-r from-emerald-500 to-emerald-400",
};

const PRIORITY_BORDER: Record<string, string> = {
  urgent: "ring-2 ring-red-500/60",
  high: "ring-2 ring-amber-400/50",
  medium: "",
  low: "",
};

const DAY_WIDTH = 34;
const ROW_H = 44; // h-11
const HEADER_H = 44;

export function GanttPro({
  engineers,
  tasks,
  proposed,
  cascades,
  conflicts,
  capacity,
  windowDays = 30,
}: {
  engineers: Engineer[];
  tasks: SchedTask[];
  proposed: ProposedTask | null;
  cascades: Cascade[];
  conflicts: Conflict[];
  capacity: Capacity[];
  windowDays?: number;
}) {
  const { minDate, maxDate, totalDays } = useMemo(() => {
    const today = startOfDay(new Date());
    const allDates = tasks.flatMap((t) => [asDate(t.startDate), asDate(t.dueDate)]);
    if (proposed) allDates.push(proposed.startDate, proposed.dueDate);
    const earliest = allDates.length
      ? new Date(Math.min(...allDates.map((d) => d.getTime()), today.getTime() - 7 * 86400000))
      : addDays(today, -7);
    const latest = allDates.length
      ? new Date(Math.max(...allDates.map((d) => d.getTime()), today.getTime() + windowDays * 86400000))
      : addDays(today, windowDays);
    const min = startOfDay(earliest);
    const max = startOfDay(latest);
    return {
      minDate: min,
      maxDate: max,
      totalDays: differenceInCalendarDays(max, min) + 1,
    };
  }, [tasks, proposed, windowDays]);

  const today = startOfDay(new Date());
  const todayOffset = differenceInCalendarDays(today, minDate);

  // Group tasks by assignee, plus an unassigned bucket
  const groups = useMemo(() => {
    const map = new Map<string | null, SchedTask[]>();
    for (const e of engineers) map.set(e.id, []);
    map.set(null, []);
    for (const t of tasks) {
      const k = t.assigneeId ?? null;
      if (!map.has(k)) map.set(k, []);
      map.get(k)!.push(t);
    }
    return map;
  }, [engineers, tasks]);

  const conflictIds = new Set(conflicts.map((c) => c.taskId));
  const cascadeMap = new Map(cascades.map((c) => [c.taskId, c]));
  const capByEngineer = new Map(capacity.map((c) => [c.assigneeId, c]));

  // Render order: engineers first, then unassigned if it has anything
  const orderedGroups: { engineer: Engineer | null; tasks: SchedTask[] }[] = [
    ...engineers.map((e) => ({ engineer: e, tasks: groups.get(e.id) || [] })),
  ];
  const unassigned = groups.get(null) || [];
  if (unassigned.length) orderedGroups.push({ engineer: null, tasks: unassigned });

  return (
    <div className="px-8 py-6">
      <div className="bg-surface border border-default rounded-xl overflow-auto shadow-card">
        <div className="flex min-w-fit">
          {/* Left column: engineers + tasks */}
          <div className="w-80 shrink-0 border-r border-default">
            <div className="h-11 border-b border-default px-4 flex items-center text-[10px] font-semibold uppercase tracking-wider text-subtle bg-muted">
              Engineer / Task
            </div>
            {orderedGroups.map(({ engineer, tasks: ts }) => (
              <div key={engineer?.id ?? "unassigned"}>
                {/* Engineer header row */}
                <EngineerRow engineer={engineer} capacity={capByEngineer.get(engineer?.id ?? null)} />
                {/* Task rows */}
                {ts.map((t) => (
                  <div
                    key={t.id}
                    className="h-11 border-b border-default pl-10 pr-4 flex items-center text-sm hover:bg-surface-hover"
                  >
                    {t.key && (
                      <span className="font-mono text-[10px] text-subtle mr-2.5 w-10 shrink-0">
                        {t.key}
                      </span>
                    )}
                    <span className="truncate text-fg">{t.title}</span>
                    {conflictIds.has(t.id) && (
                      <span className="ml-2 text-[9px] uppercase tracking-wide bg-red-500/15 text-red-600 dark:text-red-400 px-1.5 py-0.5 rounded">
                        conflict
                      </span>
                    )}
                    {cascadeMap.has(t.id) && (
                      <span className="ml-2 text-[9px] uppercase tracking-wide bg-amber-500/15 text-amber-600 dark:text-amber-400 px-1.5 py-0.5 rounded">
                        shifts
                      </span>
                    )}
                  </div>
                ))}
              </div>
            ))}
          </div>

          {/* Timeline */}
          <div className="relative" style={{ width: totalDays * DAY_WIDTH }}>
            {/* Date header */}
            <div className="h-11 border-b border-default flex bg-muted">
              {Array.from({ length: totalDays }).map((_, i) => {
                const date = addDays(minDate, i);
                const isWeekend = date.getDay() === 0 || date.getDay() === 6;
                const isToday = isSameDay(date, today);
                return (
                  <div
                    key={i}
                    className={cn(
                      "shrink-0 border-r border-default text-[10px] flex flex-col items-center justify-center",
                      isWeekend && "bg-[hsl(var(--bg-muted))]",
                      isToday && "bg-accent-soft"
                    )}
                    style={{ width: DAY_WIDTH }}
                  >
                    <div className={cn("uppercase", isToday ? "text-accent font-semibold" : "text-subtle")}>
                      {format(date, "EEE")}
                    </div>
                    <div className={cn("font-semibold", isToday ? "text-accent" : "text-fg")}>
                      {format(date, "d")}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Today line */}
            {todayOffset >= 0 && todayOffset < totalDays && (
              <div
                className="absolute top-11 bottom-0 w-px bg-accent/50 pointer-events-none z-20"
                style={{ left: todayOffset * DAY_WIDTH + DAY_WIDTH / 2 }}
              />
            )}

            {/* Group rows + task bars */}
            {orderedGroups.map(({ engineer, tasks: ts }) => (
              <div key={engineer?.id ?? "unassigned"}>
                {/* Engineer summary row (matches left column EngineerRow height) */}
                <div className="h-11 border-b border-default bg-muted/40" />
                {ts.map((t) => {
                  const isCascade = cascadeMap.get(t.id);
                  const baseStart = asDate(t.startDate);
                  const baseDue = asDate(t.dueDate);
                  const offset = differenceInCalendarDays(baseStart, minDate);
                  const length = differenceInCalendarDays(baseDue, baseStart) + 1;
                  const conflict = conflictIds.has(t.id);

                  return (
                    <div key={t.id} className="h-11 border-b border-default relative hover:bg-surface-hover">
                      {/* Original (faded) bar if shifting */}
                      {isCascade && (
                        <div
                          className="absolute top-2.5 h-6 rounded-md border border-dashed border-amber-400/60 bg-amber-400/10"
                          style={{ left: offset * DAY_WIDTH + 2, width: length * DAY_WIDTH - 4 }}
                          title="Original schedule"
                        />
                      )}
                      {/* Actual bar (or shifted ghost) */}
                      <TaskBar
                        task={t}
                        startOffset={
                          isCascade
                            ? differenceInCalendarDays(isCascade.newStart, minDate)
                            : offset
                        }
                        length={
                          isCascade
                            ? differenceInCalendarDays(isCascade.newDue, isCascade.newStart) + 1
                            : length
                        }
                        conflict={conflict}
                        shifted={!!isCascade}
                      />
                    </div>
                  );
                })}
              </div>
            ))}

            {/* Proposed (ghost) bar */}
            {proposed && proposed.assigneeId && (
              <ProposedGhost
                proposed={proposed}
                minDate={minDate}
                orderedGroups={orderedGroups}
                hasConflict={conflicts.some((c) => c.with === "proposed")}
              />
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function EngineerRow({
  engineer,
  capacity,
}: {
  engineer: Engineer | null;
  capacity?: Capacity;
}) {
  const name = engineer?.name ?? "Unassigned";
  const initial = (name[0] || "?").toUpperCase();
  const before = capacity?.utilizationBefore ?? 0;
  const after = capacity?.utilizationAfter ?? before;
  const grew = after > before + 0.001;
  const over = after > 1;
  const pct = Math.min(after, 1.5);

  return (
    <div className="h-11 border-b border-default px-4 flex items-center bg-muted/40">
      <div className="w-7 h-7 rounded-full bg-gradient-to-br from-brand-400 to-brand-600 text-white text-xs font-semibold flex items-center justify-center mr-2.5 ring-2 ring-surface">
        {initial}
      </div>
      <div className="flex-1 min-w-0">
        <div className="text-sm font-semibold truncate text-fg">{name}</div>
        {capacity && (
          <div className="flex items-center gap-1.5">
            <div className="h-1 w-24 bg-muted rounded-full overflow-hidden">
              <div
                className={cn(
                  "h-full rounded-full transition-all",
                  over ? "bg-red-500" : after > 0.85 ? "bg-amber-500" : "bg-emerald-500"
                )}
                style={{ width: `${(pct / 1.5) * 100}%` }}
              />
            </div>
            <span
              className={cn(
                "text-[10px] tabular-nums",
                over ? "text-red-600 dark:text-red-400 font-semibold" : "text-subtle"
              )}
            >
              {Math.round(after * 100)}%
              {grew && (
                <span className="ml-1 text-amber-600 dark:text-amber-400">
                  (+{Math.round((after - before) * 100)})
                </span>
              )}
            </span>
          </div>
        )}
      </div>
    </div>
  );
}

function TaskBar({
  task,
  startOffset,
  length,
  conflict,
  shifted,
}: {
  task: SchedTask;
  startOffset: number;
  length: number;
  conflict: boolean;
  shifted: boolean;
}) {
  const cls = STATUS[task.status] || STATUS.todo;
  return (
    <div
      className={cn(
        "absolute top-2.5 h-6 rounded-md text-xs px-2.5 flex items-center shadow-sm text-white",
        cls,
        conflict && "ring-2 ring-red-500 ring-offset-1 ring-offset-surface",
        shifted && "opacity-95",
        task.priority && PRIORITY_BORDER[task.priority]
      )}
      style={{ left: startOffset * DAY_WIDTH + 2, width: length * DAY_WIDTH - 4 }}
      title={`${task.title} (${length}d)`}
    >
      <span className="truncate font-medium">{task.title}</span>
    </div>
  );
}

function ProposedGhost({
  proposed,
  minDate,
  orderedGroups,
  hasConflict,
}: {
  proposed: ProposedTask;
  minDate: Date;
  orderedGroups: { engineer: Engineer | null; tasks: SchedTask[] }[];
  hasConflict: boolean;
}) {
  // Compute Y position of the proposed assignee's group header row
  let y = HEADER_H; // skip date header
  for (const g of orderedGroups) {
    if (g.engineer?.id === proposed.assigneeId) {
      // Place ghost in the engineer's summary row (so it's visible above task rows)
      break;
    }
    y += ROW_H; // engineer header
    y += g.tasks.length * ROW_H;
  }

  const offset = differenceInCalendarDays(proposed.startDate, minDate);
  const length = differenceInCalendarDays(proposed.dueDate, proposed.startDate) + 1;
  if (length <= 0) return null;

  return (
    <div
      className={cn(
        "absolute h-6 rounded-md border-2 border-dashed flex items-center px-2.5 text-xs font-semibold pointer-events-none z-10",
        hasConflict
          ? "border-red-500 bg-red-500/15 text-red-700 dark:text-red-300"
          : "border-brand-500 bg-brand-500/15 text-brand-700 dark:text-brand-300"
      )}
      style={{
        top: y + 9,
        left: offset * DAY_WIDTH + 2,
        width: length * DAY_WIDTH - 4,
      }}
    >
      <span className="truncate">
        {hasConflict ? "⚠ " : "+ "}
        {proposed.title || "New task"}
      </span>
    </div>
  );
}
