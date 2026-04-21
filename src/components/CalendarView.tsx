"use client";
import { useState } from "react";
import { addMonths, format, startOfMonth, endOfMonth, startOfWeek, endOfWeek, addDays, isSameMonth, isSameDay } from "date-fns";
import { cn } from "@/lib/cn";
import { ChevronLeft, ChevronRight } from "lucide-react";

type Event = { id: string; title: string; date: string; type: string };

const TYPE: Record<string, { dot: string; text: string; bg: string }> = {
  meeting: { dot: "bg-blue-500", text: "text-blue-700 dark:text-blue-300", bg: "bg-blue-50 dark:bg-blue-500/10" },
  deadline: { dot: "bg-red-500", text: "text-red-700 dark:text-red-300", bg: "bg-red-50 dark:bg-red-500/10" },
  release: { dot: "bg-purple-500", text: "text-purple-700 dark:text-purple-300", bg: "bg-purple-50 dark:bg-purple-500/10" },
  deployment: { dot: "bg-emerald-500", text: "text-emerald-700 dark:text-emerald-300", bg: "bg-emerald-50 dark:bg-emerald-500/10" },
};

export function CalendarView({ events }: { events: Event[] }) {
  const [cursor, setCursor] = useState(new Date());
  const monthStart = startOfMonth(cursor);
  const monthEnd = endOfMonth(cursor);
  const gridStart = startOfWeek(monthStart);
  const gridEnd = endOfWeek(monthEnd);

  const days: Date[] = [];
  let d = gridStart;
  while (d <= gridEnd) {
    days.push(d);
    d = addDays(d, 1);
  }

  return (
    <div className="px-8 py-6">
      <div className="bg-surface border border-default rounded-xl overflow-hidden shadow-card">
        <div className="flex items-center justify-between px-5 py-3 border-b border-default">
          <h2 className="font-semibold tracking-tight text-fg">{format(cursor, "MMMM yyyy")}</h2>
          <div className="flex items-center gap-1">
            <button onClick={() => setCursor(addMonths(cursor, -1))} className="p-1.5 hover:bg-surface-hover rounded-md text-muted">
              <ChevronLeft size={15} />
            </button>
            <button onClick={() => setCursor(new Date())} className="px-2.5 py-1 text-xs font-medium hover:bg-surface-hover rounded-md text-muted">
              Today
            </button>
            <button onClick={() => setCursor(addMonths(cursor, 1))} className="p-1.5 hover:bg-surface-hover rounded-md text-muted">
              <ChevronRight size={15} />
            </button>
          </div>
        </div>
        <div className="grid grid-cols-7 border-b border-default bg-muted text-[10px] font-semibold uppercase tracking-wider text-subtle">
          {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((d) => (
            <div key={d} className="p-2.5 text-center">{d}</div>
          ))}
        </div>
        <div className="grid grid-cols-7">
          {days.map((day, i) => {
            const dayEvents = events.filter((e) => isSameDay(new Date(e.date), day));
            const inMonth = isSameMonth(day, cursor);
            const isToday = isSameDay(day, new Date());
            return (
              <div
                key={i}
                className={cn(
                  "min-h-28 border-b border-r border-default p-2 text-xs",
                  !inMonth && "bg-muted",
                  isToday && "bg-accent-soft"
                )}
              >
                <div className={cn(
                  "inline-flex items-center justify-center w-6 h-6 rounded-full font-medium mb-1.5",
                  isToday ? "bg-brand-600 text-white" : inMonth ? "text-fg" : "text-subtle"
                )}>
                  {format(day, "d")}
                </div>
                <div className="space-y-1">
                  {dayEvents.map((e) => {
                    const t = TYPE[e.type] || TYPE.meeting;
                    return (
                      <div
                        key={e.id}
                        className={cn("truncate text-[11px] px-1.5 py-0.5 rounded flex items-center gap-1.5", t.bg, t.text)}
                        title={e.title}
                      >
                        <span className={cn("w-1.5 h-1.5 rounded-full shrink-0", t.dot)} />
                        <span className="truncate">{e.title}</span>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
