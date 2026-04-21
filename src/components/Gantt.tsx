"use client";
import { differenceInDays, format, addDays, startOfDay, isSameDay } from "date-fns";
import { cn } from "@/lib/cn";

type Task = {
  id: string;
  key: string;
  title: string;
  status: string;
  startDate: string;
  dueDate: string;
};

const STATUS: Record<string, { bar: string; text: string }> = {
  todo: { bar: "bg-slate-400/90", text: "text-white" },
  in_progress: { bar: "bg-gradient-to-r from-brand-500 to-brand-400", text: "text-white" },
  in_review: { bar: "bg-gradient-to-r from-amber-500 to-amber-400", text: "text-white" },
  done: { bar: "bg-gradient-to-r from-emerald-500 to-emerald-400", text: "text-white" },
};

export function Gantt({ tasks }: { tasks: Task[] }) {
  if (!tasks.length)
    return <div className="px-8 py-10 text-muted text-sm">No scheduled tasks yet.</div>;

  const starts = tasks.map((t) => new Date(t.startDate));
  const ends = tasks.map((t) => new Date(t.dueDate));
  const minDate = startOfDay(new Date(Math.min(...starts.map((d) => d.getTime()))));
  const maxDate = startOfDay(new Date(Math.max(...ends.map((d) => d.getTime()))));
  const totalDays = differenceInDays(maxDate, minDate) + 1;
  const dayWidth = 34;
  const today = startOfDay(new Date());
  const todayOffset = differenceInDays(today, minDate);

  return (
    <div className="px-8 py-6">
      <div className="bg-surface border border-default rounded-xl overflow-auto shadow-card">
        <div className="flex min-w-fit">
          {/* Left column */}
          <div className="w-72 shrink-0 border-r border-default">
            <div className="h-11 border-b border-default px-4 flex items-center text-[10px] font-semibold uppercase tracking-wider text-subtle bg-muted">
              Task
            </div>
            {tasks.map((t) => (
              <div
                key={t.id}
                className="h-11 border-b border-default px-4 flex items-center text-sm hover:bg-surface-hover"
              >
                <span className="font-mono text-[10px] text-subtle mr-2.5 w-10 shrink-0">
                  {t.key}
                </span>
                <span className="truncate text-fg">{t.title}</span>
              </div>
            ))}
          </div>

          {/* Timeline */}
          <div className="relative" style={{ width: totalDays * dayWidth }}>
            {/* Header */}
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
                    style={{ width: dayWidth }}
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
                className="absolute top-11 bottom-0 w-px bg-accent/40 pointer-events-none z-10"
                style={{ left: todayOffset * dayWidth + dayWidth / 2 }}
              />
            )}

            {/* Rows */}
            {tasks.map((t) => {
              const offset = differenceInDays(new Date(t.startDate), minDate);
              const length = differenceInDays(new Date(t.dueDate), new Date(t.startDate)) + 1;
              const s = STATUS[t.status] || STATUS.todo;
              return (
                <div key={t.id} className="h-11 border-b border-default relative hover:bg-surface-hover">
                  <div
                    className={cn(
                      "absolute top-2.5 h-6 rounded-md text-xs px-2.5 flex items-center shadow-sm",
                      s.bar,
                      s.text
                    )}
                    style={{ left: offset * dayWidth + 2, width: length * dayWidth - 4 }}
                    title={`${t.title} (${length}d)`}
                  >
                    <span className="truncate font-medium">{t.title}</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
