import { redirect } from "next/navigation";
import Link from "next/link";
import { db } from "@/lib/db";
import { getPortalCustomer } from "@/lib/portal-session";
import { TICKET_STATUS_LABELS, TICKET_STATUS_COLORS } from "@/lib/ticket-status";
import { cn } from "@/lib/cn";
import { formatDistanceToNow } from "date-fns";
import { Plus } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function PortalHome() {
  const customer = await getPortalCustomer();
  if (!customer) redirect("/portal/login");

  const tickets = await db.ticket.findMany({
    where: { customerId: customer.id },
    orderBy: { updatedAt: "desc" },
    include: { _count: { select: { messages: true } } },
  });
  const open = tickets.filter((t) => !["resolved", "closed"].includes(t.status)).length;

  return (
    <div>
      <div className="flex items-end justify-between mb-6">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-fg">Hi {customer.name.split(" ")[0]} 👋</h1>
          <p className="text-sm text-muted mt-0.5">
            {open > 0 ? `${open} open ticket${open === 1 ? "" : "s"}` : "You have no open tickets"}
          </p>
        </div>
        <Link
          href="/portal/new"
          className="flex items-center gap-1.5 bg-brand-600 hover:bg-brand-700 text-white text-sm font-medium px-3 py-2 rounded-lg transition"
        >
          <Plus size={14} /> New ticket
        </Link>
      </div>

      {tickets.length === 0 ? (
        <div className="bg-surface border border-default rounded-xl p-10 text-center shadow-card">
          <div className="text-fg font-medium">No tickets yet</div>
          <p className="text-sm text-muted mt-1">Create your first ticket or email us at support@devflow.app</p>
        </div>
      ) : (
        <div className="bg-surface border border-default rounded-xl overflow-hidden shadow-card divide-y divide-[hsl(var(--border))]">
          {tickets.map((t) => {
            const s = TICKET_STATUS_COLORS[t.status];
            return (
              <Link
                key={t.id}
                href={`/portal/${t.id}`}
                className="flex items-center gap-4 px-4 py-3.5 hover:bg-surface-hover transition"
              >
                <div className="font-mono text-xs text-subtle w-16 shrink-0">{t.number}</div>
                <div className="flex-1 min-w-0">
                  <div className="font-medium text-fg truncate">{t.subject}</div>
                  <div className="text-xs text-subtle mt-0.5">
                    Updated {formatDistanceToNow(t.updatedAt, { addSuffix: true })}
                    {t._count.messages > 1 && ` · ${t._count.messages} messages`}
                  </div>
                </div>
                <span className={cn("text-xs px-2.5 py-1 rounded-full flex items-center gap-1.5 shrink-0", s.bg, s.text)}>
                  <span className={cn("w-1.5 h-1.5 rounded-full", s.dot)} />
                  {TICKET_STATUS_LABELS[t.status]}
                </span>
              </Link>
            );
          })}
        </div>
      )}

      <div className="mt-8 text-center text-xs text-subtle">
        Need help? Email <span className="font-mono text-fg">support@devflow.app</span>
      </div>
    </div>
  );
}
