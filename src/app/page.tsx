import Link from "next/link";
import { db } from "@/lib/db";
import { auth } from "@/auth";
import { format, formatDistanceToNow, startOfWeek, addDays, isSameDay, isAfter } from "date-fns";
import { ThemeToggle } from "@/components/ThemeToggle";
import { StatRing } from "@/components/StatRing";
import { ActivityChart } from "@/components/ActivityChart";
import { MiniCalendar } from "@/components/MiniCalendar";
import { Bell, Search, Filter, Plus, ArrowUpRight, TrendingUp } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function Dashboard() {
  const session = await auth();
  const userName = session?.user?.name ?? "there";
  const firstName = userName.split(" ")[0];

  // ---------- Aggregate data --------------------------------------------
  const [tasks, tickets, recentTickets] = await Promise.all([
    db.task.findMany({
      include: { assignee: true, project: true },
      orderBy: { updatedAt: "desc" },
    }),
    db.ticket.findMany({
      where: { status: { not: "closed" } },
      include: { assignee: true },
      orderBy: { updatedAt: "desc" },
      take: 5,
    }),
    db.ticket.findMany({
      orderBy: { updatedAt: "desc" },
      take: 4,
      include: { assignee: true, customer: true },
    }),
  ]);

  const totalTasks = tasks.length;
  const doneTasks = tasks.filter((t) => t.status === "done").length;
  const inProgress = tasks.filter((t) => t.status === "in_progress").length;
  const pct = totalTasks > 0 ? Math.round((doneTasks / totalTasks) * 100) : 0;

  // Activity: tasks updated per weekday over the current week (Mon→Sun)
  const weekStart = startOfWeek(new Date(), { weekStartsOn: 1 });
  const weekActivity = Array.from({ length: 7 }).map((_, i) => {
    const day = addDays(weekStart, i);
    return tasks.filter((t) => isSameDay(t.updatedAt, day)).length;
  });
  const weekTotal = weekActivity.reduce((a, b) => a + b, 0);

  // Upcoming = next 4 with a due date in the future
  const upcoming = tasks
    .filter((t) => t.dueDate && isAfter(t.dueDate, new Date()) && t.status !== "done")
    .sort((a, b) => (a.dueDate as Date).getTime() - (b.dueDate as Date).getTime())
    .slice(0, 4);

  // The featured "Task today" card — first due-today task, otherwise highest-priority open
  const featured =
    tasks.find((t) => t.dueDate && isSameDay(t.dueDate, new Date()) && t.status !== "done") ??
    tasks.find((t) => t.priority === "urgent" && t.status !== "done") ??
    tasks.find((t) => t.status !== "done");

  // dates for the mini-calendar dots
  const eventDates = tasks
    .filter((t) => t.dueDate)
    .map((t) => (t.dueDate as Date).toISOString());

  return (
    <div className="px-2 pt-2">
      <div className="bg-surface rounded-3xl shadow-card overflow-hidden h-[calc(100vh-1.25rem)] flex flex-col">
        {/* ---------- Top bar ---------------------------------------- */}
        <div className="px-8 pt-6 pb-4 flex items-center justify-between gap-4 border-b border-default">
          <div className="flex items-center gap-3 max-w-md flex-1">
            <Search size={16} className="text-subtle" />
            <input
              placeholder="Search here…"
              className="bg-transparent text-sm text-fg placeholder:text-subtle outline-none w-full"
            />
          </div>
          <div className="flex items-center gap-3">
            <button className="w-9 h-9 rounded-full bg-muted flex items-center justify-center text-subtle hover:text-fg transition relative">
              <Bell size={16} />
              <span className="absolute top-2 right-2.5 w-1.5 h-1.5 rounded-full bg-brand-500" />
            </button>
            <button className="flex items-center gap-1.5 bg-muted text-fg text-sm px-3 py-1.5 rounded-full">
              <Filter size={13} />
              Filters
            </button>
            <ThemeToggle />
          </div>
        </div>

        {/* ---------- Body ----------------------------------------- */}
        <div className="flex-1 overflow-auto px-8 py-6 grid grid-cols-3 gap-6">
          {/* === LEFT (2 cols) =================================== */}
          <div className="col-span-2 space-y-6">
            {/* Greeting + open count */}
            <div className="flex items-end justify-between">
              <div>
                <h1 className="text-2xl font-semibold tracking-tight text-fg">Dashboard</h1>
                <div className="text-sm text-subtle mt-1">{format(new Date(), "EEEE, dd MMMM yyyy")}</div>
              </div>
              <div className="text-sm text-subtle">
                <span className="text-brand-600 font-semibold text-base">{totalTasks - doneTasks}</span>{" "}
                open task{totalTasks - doneTasks === 1 ? "" : "s"}
              </div>
            </div>

            {/* Greeting card */}
            <div className="bg-muted rounded-2xl px-6 py-5">
              <div className="text-lg font-medium text-fg">
                Hi, <span className="text-brand-700 font-semibold">{firstName}</span>
              </div>
              <div className="text-sm text-muted">Let's finish your tasks today!</div>
            </div>

            {/* Hero row: stat ring + activity chart */}
            <div className="grid grid-cols-5 gap-4">
              {/* Total Tasks — emerald hero card */}
              <div className="col-span-2 bg-brand-700 text-white rounded-2xl p-5 relative overflow-hidden">
                <div className="text-[11px] uppercase tracking-wider text-white/70 font-medium">Total Tasks</div>
                <div className="mt-3 flex items-end gap-3">
                  <div className="text-5xl font-semibold leading-none">{totalTasks}</div>
                  <div className="text-xs text-white/60 mb-1.5">/ {Math.max(100, totalTasks)}</div>
                </div>
                <div className="mt-4 flex items-center justify-between">
                  <div className="flex items-center gap-1 text-[11px] text-white/80">
                    <TrendingUp size={11} />
                    {weekTotal} updates this week
                  </div>
                  <StatRing value={doneTasks} total={totalTasks} size={72} stroke={7} />
                </div>
                {/* decorative */}
                <div className="absolute -bottom-12 -right-10 w-40 h-40 rounded-full bg-white/5" />
              </div>

              {/* Activity chart card */}
              <div className="col-span-3 bg-muted rounded-2xl p-5">
                <div className="flex items-center justify-between">
                  <div>
                    <div className="text-sm font-semibold text-fg">Activity</div>
                    <div className="text-[11px] text-subtle">Task updates · this week</div>
                  </div>
                  <button className="text-[11px] text-subtle hover:text-fg">See all</button>
                </div>
                <ActivityChart data={weekActivity} />
              </div>
            </div>

            {/* Progress + Reminders */}
            <div className="grid grid-cols-3 gap-4">
              <div className="bg-muted rounded-2xl p-5">
                <div className="text-[11px] uppercase tracking-wider text-subtle font-medium">Complete</div>
                <div className="mt-2 text-2xl font-semibold text-fg">{pct}%</div>
                <div className="text-[11px] text-subtle">{doneTasks} of {totalTasks} tasks</div>
                <div className="mt-3 h-1.5 bg-brand-100 rounded-full overflow-hidden">
                  <div className="h-full bg-brand-600" style={{ width: `${pct}%` }} />
                </div>
              </div>
              <div className="bg-muted rounded-2xl p-5">
                <div className="text-[11px] uppercase tracking-wider text-subtle font-medium">In progress</div>
                <div className="mt-2 text-2xl font-semibold text-fg">{inProgress}</div>
                <div className="text-[11px] text-subtle">currently active</div>
              </div>
              <div className="bg-amber-100 dark:bg-amber-900/20 rounded-2xl p-5">
                <div className="text-[11px] uppercase tracking-wider text-amber-700 dark:text-amber-300 font-medium">Reminder</div>
                <div className="mt-2 text-2xl font-semibold text-amber-900 dark:text-amber-100">
                  {tickets.filter((t) => t.priority === "urgent" || t.priority === "high").length}
                </div>
                <div className="text-[11px] text-amber-700 dark:text-amber-400">high-priority tickets open</div>
              </div>
            </div>

            {/* Upcoming tasks */}
            <div>
              <div className="flex items-center justify-between mb-3">
                <div>
                  <div className="text-sm font-semibold text-fg">Upcoming Tasks</div>
                  <div className="text-[11px] text-subtle">Next deadlines</div>
                </div>
                <Link href="/backlog" className="text-[11px] text-brand-700 hover:underline flex items-center gap-1">
                  See all <ArrowUpRight size={11} />
                </Link>
              </div>
              <div className="space-y-2">
                {upcoming.length === 0 ? (
                  <div className="text-sm text-subtle italic py-3">No upcoming tasks scheduled.</div>
                ) : (
                  upcoming.map((t) => (
                    <Link
                      key={t.id}
                      href={`/board`}
                      className="flex items-center gap-3 bg-muted hover:bg-surface-hover rounded-xl px-4 py-3 transition group"
                    >
                      <div className="w-9 h-9 rounded-lg bg-brand-100 text-brand-700 flex items-center justify-center font-mono text-[10px] font-bold shrink-0">
                        {t.key.split("-")[0]}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="text-sm font-medium text-fg truncate">{t.title}</div>
                        <div className="text-[11px] text-subtle">
                          {t.project.name} · {t.assignee?.name ?? "Unassigned"}
                        </div>
                      </div>
                      <div className="text-[11px] text-subtle text-right shrink-0">
                        <div className="font-medium text-fg">{format(t.dueDate as Date, "MMM d")}</div>
                        <div className="capitalize">{t.priority}</div>
                      </div>
                    </Link>
                  ))
                )}
              </div>
            </div>
          </div>

          {/* === RIGHT (1 col) =================================== */}
          <div className="space-y-6">
            {/* Featured "Task today" hero card */}
            {featured && (
              <Link href="/board" className="block">
                <div className="bg-gradient-to-br from-slate-700 to-slate-900 text-white rounded-2xl overflow-hidden shadow-card relative h-44">
                  {/* striped decoration */}
                  <div
                    className="absolute inset-0 opacity-40"
                    style={{
                      backgroundImage:
                        "repeating-linear-gradient(45deg, transparent 0 8px, rgba(255,255,255,0.05) 8px 9px)",
                    }}
                  />
                  <div className="relative p-5 flex flex-col justify-end h-full">
                    <div className="text-[10px] uppercase tracking-wider text-white/60 font-medium mb-1">
                      Task today
                    </div>
                    <div className="text-base font-semibold leading-snug">{featured.title}</div>
                    <div className="text-[11px] text-white/70 mt-0.5">{featured.project.name}</div>
                  </div>
                </div>
                <button className="mt-3 w-full bg-brand-600 hover:bg-brand-700 text-white text-sm font-medium px-4 py-2.5 rounded-xl transition flex items-center justify-center gap-1.5 shadow-card">
                  See Details
                  <ArrowUpRight size={14} />
                </button>
              </Link>
            )}

            {/* Mini calendar */}
            <div className="bg-muted rounded-2xl p-5">
              <MiniCalendar eventDates={eventDates} />
            </div>

            {/* Other tasks (recent ticket activity) */}
            <div>
              <div className="flex items-center justify-between mb-3">
                <div className="text-sm font-semibold text-fg">Other tasks</div>
                <Link href="/tickets" className="text-[11px] text-brand-700 hover:underline">
                  View all
                </Link>
              </div>
              <div className="space-y-2">
                {recentTickets.map((t) => (
                  <Link
                    key={t.id}
                    href={`/tickets/${t.id}`}
                    className="flex items-center gap-3 hover:bg-surface-hover rounded-xl px-3 py-2 transition"
                  >
                    <div className="w-8 h-8 rounded-full bg-gradient-to-br from-brand-300 to-brand-600 text-white text-xs font-semibold flex items-center justify-center shrink-0">
                      {t.assignee?.name?.[0] ?? t.customer?.name?.[0] ?? "?"}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="text-[13px] font-medium text-fg truncate">{t.subject}</div>
                      <div className="text-[10.5px] text-subtle">
                        {t.assignee?.name ?? "Unassigned"} ·{" "}
                        {formatDistanceToNow(t.updatedAt, { addSuffix: true })}
                      </div>
                    </div>
                  </Link>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
