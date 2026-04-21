/**
 * Pure scheduling utilities for the Gantt impact preview.
 * No DB access — runs identically on server and client.
 */
import { addDays, differenceInCalendarDays, max as dateMax, startOfDay } from "date-fns";

export type SchedTask = {
  id: string;
  key?: string;
  title: string;
  status: string;
  priority?: string;
  startDate: string | Date;
  dueDate: string | Date;
  assigneeId: string | null;
  dependsOnId?: string | null;
};

export type ProposedTask = {
  title: string;
  assigneeId: string | null;
  startDate: Date;
  dueDate: Date;
  dependsOnId?: string | null;
  priority?: string;
};

export type Cascade = {
  taskId: string;
  originalStart: Date;
  originalDue: Date;
  newStart: Date;
  newDue: Date;
  reason: "dependency-shift" | "predecessor-extends";
};

export type Conflict = {
  taskId: string;
  with: "proposed" | string; // "proposed" or another taskId
  overlapDays: number;
};

export type Capacity = {
  assigneeId: string | null;
  workingDays: number;
  bookedDaysBefore: number;
  bookedDaysAfter: number;
  utilizationBefore: number; // 0..1+
  utilizationAfter: number;  // 0..1+
};

export type Impact = {
  conflicts: Conflict[];
  cascades: Cascade[];
  capacity: Capacity[];
  warnings: string[];
};

const DAY_MS = 86_400_000;

export function asDate(v: string | Date): Date {
  return v instanceof Date ? v : new Date(v);
}

export function spanDays(start: string | Date, due: string | Date): number {
  return differenceInCalendarDays(asDate(due), asDate(start)) + 1;
}

export function rangesOverlap(
  aStart: Date, aEnd: Date, bStart: Date, bEnd: Date
): number {
  const start = Math.max(aStart.getTime(), bStart.getTime());
  const end = Math.min(aEnd.getTime(), bEnd.getTime());
  if (end < start) return 0;
  return Math.floor((end - start) / DAY_MS) + 1;
}

/**
 * Build cascade list: any task whose dependsOnId chain leads back to a task
 * that's been pushed forward must shift by the same delta.
 */
export function computeCascades(
  allTasks: SchedTask[],
  changedTaskId: string,
  newDue: Date,
  originalDue: Date
): Cascade[] {
  const deltaDays = differenceInCalendarDays(newDue, originalDue);
  if (deltaDays <= 0) return [];

  const cascades: Cascade[] = [];
  const visited = new Set<string>();
  const queue: string[] = [changedTaskId];

  while (queue.length) {
    const currentId = queue.shift()!;
    const dependents = allTasks.filter((t) => t.dependsOnId === currentId);
    for (const d of dependents) {
      if (visited.has(d.id)) continue;
      visited.add(d.id);
      const origStart = asDate(d.startDate);
      const origDue = asDate(d.dueDate);
      cascades.push({
        taskId: d.id,
        originalStart: origStart,
        originalDue: origDue,
        newStart: addDays(origStart, deltaDays),
        newDue: addDays(origDue, deltaDays),
        reason: "dependency-shift",
      });
      queue.push(d.id);
    }
  }

  return cascades;
}

/**
 * Find existing tasks for the same assignee whose date range overlaps the proposed window.
 */
export function detectConflicts(
  existing: SchedTask[],
  proposed: ProposedTask
): Conflict[] {
  if (!proposed.assigneeId) return [];
  const conflicts: Conflict[] = [];
  for (const t of existing) {
    if (t.assigneeId !== proposed.assigneeId) continue;
    if (t.status === "done") continue;
    const ov = rangesOverlap(
      asDate(t.startDate),
      asDate(t.dueDate),
      proposed.startDate,
      proposed.dueDate
    );
    if (ov > 0) {
      conflicts.push({ taskId: t.id, with: "proposed", overlapDays: ov });
    }
  }
  return conflicts;
}

/**
 * Per-engineer capacity over the visible window.
 * Working days = mon–fri count between minDate and maxDate.
 * Booked days = sum of task spans (clamped to window) for that engineer.
 */
export function computeCapacity(
  engineers: { id: string }[],
  existing: SchedTask[],
  proposed: ProposedTask | null,
  minDate: Date,
  maxDate: Date
): Capacity[] {
  const workingDays = countWorkingDays(minDate, maxDate);
  return engineers.map((e) => {
    const theirTasks = existing.filter((t) => t.assigneeId === e.id && t.status !== "done");
    const bookedBefore = theirTasks.reduce(
      (acc, t) => acc + clampedSpan(asDate(t.startDate), asDate(t.dueDate), minDate, maxDate),
      0
    );
    const propAdd =
      proposed && proposed.assigneeId === e.id
        ? clampedSpan(proposed.startDate, proposed.dueDate, minDate, maxDate)
        : 0;
    return {
      assigneeId: e.id,
      workingDays,
      bookedDaysBefore: bookedBefore,
      bookedDaysAfter: bookedBefore + propAdd,
      utilizationBefore: workingDays ? bookedBefore / workingDays : 0,
      utilizationAfter: workingDays ? (bookedBefore + propAdd) / workingDays : 0,
    };
  });
}

function clampedSpan(s: Date, e: Date, min: Date, max: Date): number {
  const start = dateMax([startOfDay(s), startOfDay(min)]);
  const end = new Date(Math.min(startOfDay(e).getTime(), startOfDay(max).getTime()));
  if (end < start) return 0;
  return differenceInCalendarDays(end, start) + 1;
}

export function countWorkingDays(start: Date, end: Date): number {
  let days = 0;
  let cur = startOfDay(start);
  const endDay = startOfDay(end);
  while (cur <= endDay) {
    const d = cur.getDay();
    if (d !== 0 && d !== 6) days++;
    cur = addDays(cur, 1);
  }
  return days;
}

/**
 * Top-level impact analysis for a proposed new task.
 * Cascades fire only if proposed has a dependsOn AND the proposed end pushes
 * the predecessor's end (rare for new tasks, but supported for "extends" case).
 * For brand-new tasks the typical cascade source is the task itself becoming
 * a predecessor of others — but new tasks have no dependents yet, so cascades
 * here represent the case where editing an existing task's dates.
 */
export function analyzeImpact(
  existing: SchedTask[],
  engineers: { id: string }[],
  proposed: ProposedTask | null,
  window: { min: Date; max: Date }
): Impact {
  const warnings: string[] = [];
  if (!proposed) {
    return { conflicts: [], cascades: [], capacity: computeCapacity(engineers, existing, null, window.min, window.max), warnings };
  }
  if (proposed.dueDate < proposed.startDate) {
    warnings.push("Due date is before start date.");
  }
  const conflicts = detectConflicts(existing, proposed);
  const capacity = computeCapacity(engineers, existing, proposed, window.min, window.max);

  // If proposed depends on an existing task and proposed.startDate < predecessor.dueDate,
  // the predecessor would need to shift (or proposed should start later).
  let cascades: Cascade[] = [];
  if (proposed.dependsOnId) {
    const pred = existing.find((t) => t.id === proposed.dependsOnId);
    if (pred && proposed.startDate <= asDate(pred.dueDate)) {
      warnings.push(
        `Starts before predecessor "${pred.title}" finishes (${asDate(pred.dueDate).toLocaleDateString()}).`
      );
    }
  }

  // Check capacity overflow
  for (const c of capacity) {
    if (c.utilizationAfter > 1 && c.utilizationBefore <= 1) {
      warnings.push("This task pushes the assignee over capacity for the visible window.");
    }
  }

  return { conflicts, cascades, capacity, warnings };
}
