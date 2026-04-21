import {
  startOfMonth,
  endOfMonth,
  startOfWeek,
  endOfWeek,
  eachDayOfInterval,
  format,
  isSameMonth,
  isSameDay,
} from "date-fns";

/**
 * Mini month calendar for the dashboard sidebar — current month, today
 * highlighted in brand emerald. Pass a set of dated events as ISO strings
 * to put a tiny dot on those days.
 */
export function MiniCalendar({ eventDates = [] }: { eventDates?: string[] }) {
  const today = new Date();
  const monthStart = startOfMonth(today);
  const monthEnd = endOfMonth(today);
  const days = eachDayOfInterval({
    start: startOfWeek(monthStart, { weekStartsOn: 1 }),
    end: endOfWeek(monthEnd, { weekStartsOn: 1 }),
  });
  const eventSet = new Set(eventDates.map((d) => format(new Date(d), "yyyy-MM-dd")));

  return (
    <div>
      <div className="flex items-center justify-between mb-3">
        <div className="text-sm font-semibold text-fg">{format(today, "MMMM yyyy")}</div>
        <div className="flex gap-1 text-subtle">
          <button className="w-6 h-6 rounded-md hover:bg-surface-hover text-xs">‹</button>
          <button className="w-6 h-6 rounded-md hover:bg-surface-hover text-xs">›</button>
        </div>
      </div>
      <div className="grid grid-cols-7 gap-y-1.5 text-center">
        {["M", "T", "W", "T", "F", "S", "S"].map((d, i) => (
          <div key={i} className="text-[10px] font-medium text-subtle uppercase">
            {d}
          </div>
        ))}
        {days.map((day) => {
          const inMonth = isSameMonth(day, today);
          const isToday = isSameDay(day, today);
          const hasEvent = eventSet.has(format(day, "yyyy-MM-dd"));
          return (
            <div key={day.toISOString()} className="flex justify-center">
              <div
                className={[
                  "w-7 h-7 rounded-full flex items-center justify-center text-xs relative",
                  isToday
                    ? "bg-brand-600 text-white font-semibold shadow-card"
                    : inMonth
                    ? "text-fg hover:bg-surface-hover"
                    : "text-subtle/50",
                ].join(" ")}
              >
                {format(day, "d")}
                {hasEvent && !isToday && (
                  <span className="absolute bottom-0.5 w-1 h-1 rounded-full bg-brand-500" />
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
