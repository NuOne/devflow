import { db } from "@/lib/db";
import { PageHeader } from "@/components/PageHeader";
import Link from "next/link";
import { TICKET_STATUS_LABELS, TICKET_STATUS_COLORS } from "@/lib/ticket-status";
import { cn } from "@/lib/cn";
import { formatDistanceToNow } from "date-fns";

export const dynamic = "force-dynamic";

const PRIORITY_DOT: Record<string, string> = {
  low: "bg-slate-400",
  medium: "bg-blue-500",
  high: "bg-amber-500",
  urgent: "bg-red-500",
};

// Pill background + text color per priority. Listed statically so Tailwind
// keeps the classes in the build.
const PRIORITY_PILL: Record<string, string> = {
  low: "bg-slate-500/10 text-slate-600 dark:text-slate-300",
  medium: "bg-blue-500/10 text-blue-600 dark:text-blue-300",
  high: "bg-amber-500/10 text-amber-600 dark:text-amber-300",
  urgent: "bg-red-500/10 text-red-600 dark:text-red-300",
};

const PRIORITY_ORDER: Record<string, number> = {
  urgent: 0,
  high: 1,
  medium: 2,
  low: 3,
};

export default async function TicketsPage() {
  const ticketsRaw = await db.ticket.findMany({
    include: { customer: true, assignee: true, task: true, _count: { select: { messages: true } } },
    orderBy: { updatedAt: "desc" },
  });
  // Show urgent/high tickets first; fall back to recency within each priority.
  const tickets = ticketsRaw.sort((a, b) => {
    const pa = PRIORITY_ORDER[a.priority] ?? 99;
    const pb = PRIORITY_ORDER[b.priority] ?? 99;
    if (pa !== pb) return pa - pb;
    return b.updatedAt.getTime() - a.updatedAt.getTime();
  });
  const open = tickets.filter((t) => !["resolved", "closed"].includes(t.status)).length;

  return (
    <>
      <PageHeader
        title="Tickets"
        description={`${open} open · ${tickets.length} total`}
      />
      <div className="px-8 py-6">
        <div className="bg-surface border border-default rounded-xl overflow-hidden shadow-card">
          <div className="grid grid-cols-[80px_1fr_110px_140px_140px_140px_90px] gap-4 px-4 py-2.5 border-b border-default bg-muted text-[10px] font-semibold uppercase tracking-wider text-subtle">
            <div>ID</div>
            <div>Subject</div>
            <div>Priority</div>
            <div>Customer</div>
            <div>Status</div>
            <div>Assignee</div>
            <div>Updated</div>
          </div>
          {tickets.map((t) => {
            const s = TICKET_STATUS_COLORS[t.status];
            return (
              <Link
                key={t.id}
                href={`/tickets/${t.id}`}
                className="grid grid-cols-[80px_1fr_110px_140px_140px_140px_90px] gap-4 px-4 py-3 border-b border-default hover:bg-surface-hover transition text-sm items-center"
              >
                <div className="font-mono text-xs text-subtle">{t.number}</div>
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="font-medium text-fg truncate">{t.subject}</span>
                    {t.task && (
                      <span className="font-mono text-[10px] text-accent bg-accent-soft px-1.5 py-0.5 rounded">
                        {t.task.key}
                      </span>
                    )}
                    {t._count.messages > 1 && (
                      <span className="text-[10px] text-subtle">{t._count.messages} msgs</span>
                    )}
                  </div>
                </div>
                <div>
                  <span
                    className={cn(
                      "text-xs px-2 py-0.5 rounded-full inline-flex items-center gap-1.5 capitalize font-medium",
                      PRIORITY_PILL[t.priority] ?? "bg-muted text-muted"
                    )}
                  >
                    <span className={cn("w-1.5 h-1.5 rounded-full", PRIORITY_DOT[t.priority])} />
                    {t.priority}
                  </span>
                </div>
                <div className="text-xs text-muted truncate">
                  <div className="font-medium text-fg">{t.customer.name}</div>
                  <div className="text-subtle truncate">{t.customer.company}</div>
                </div>
                <div>
                  <span className={cn("text-xs px-2 py-0.5 rounded-full flex items-center gap-1.5 w-fit", s?.bg, s?.text)}>
                    <span className={cn("w-1.5 h-1.5 rounded-full", s?.dot)} />
                    {TICKET_STATUS_LABELS[t.status]}
                  </span>
                </div>
                <div className="text-xs">
                  {t.assignee ? (
                    <div className="flex items-center gap-2">
                      <div className="w-5 h-5 rounded-full bg-gradient-to-br from-brand-400 to-brand-600 text-white text-[10px] font-semibold flex items-center justify-center">
                        {t.assignee.name[0]}
                      </div>
                      <span className="text-muted">{t.assignee.name}</span>
                    </div>
                  ) : (
                    <span className="text-subtle">Unassigned</span>
                  )}
                </div>
                <div className="text-xs text-subtle">{formatDistanceToNow(t.updatedAt, { addSuffix: true })}</div>
              </Link>
            );
          })}
        </div>
      </div>
    </>
  );
}
