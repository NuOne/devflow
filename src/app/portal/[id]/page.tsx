import { db } from "@/lib/db";
import { getPortalCustomer } from "@/lib/portal-session";
import { notFound, redirect } from "next/navigation";
import Link from "next/link";
import { format } from "date-fns";
import { cn } from "@/lib/cn";
import { TICKET_STATUS_LABELS, TICKET_STATUS_COLORS } from "@/lib/ticket-status";
import { ChevronLeft } from "lucide-react";
import { PortalReply } from "@/components/PortalReply";

export const dynamic = "force-dynamic";

export default async function PortalTicket({ params }: { params: { id: string } }) {
  const customer = await getPortalCustomer();
  if (!customer) redirect("/portal/login");

  const ticket = await db.ticket.findUnique({
    where: { id: params.id },
    include: { messages: { where: { isInternal: false }, orderBy: { createdAt: "asc" } } },
  });
  if (!ticket || ticket.customerId !== customer.id) return notFound();

  const s = TICKET_STATUS_COLORS[ticket.status];

  return (
    <div>
      <Link href="/portal" className="text-sm text-muted hover:text-fg flex items-center gap-1 mb-4">
        <ChevronLeft size={14} /> All tickets
      </Link>

      <div className="flex items-start justify-between mb-5">
        <div>
          <div className="text-xs font-mono text-subtle">{ticket.number}</div>
          <h1 className="text-2xl font-semibold tracking-tight text-fg mt-0.5">{ticket.subject}</h1>
        </div>
        <span className={cn("text-xs px-2.5 py-1 rounded-full flex items-center gap-1.5 shrink-0", s.bg, s.text)}>
          <span className={cn("w-1.5 h-1.5 rounded-full", s.dot)} />
          {TICKET_STATUS_LABELS[ticket.status]}
        </span>
      </div>

      <div className="space-y-3 mb-4">
        {ticket.messages.map((m) => (
          <div
            key={m.id}
            className={cn(
              "rounded-xl border p-4 shadow-card",
              m.fromCustomer ? "bg-surface border-default" : "bg-accent-soft border-transparent"
            )}
          >
            <div className="flex items-center gap-2 mb-2">
              <div className={cn(
                "w-7 h-7 rounded-full text-white text-xs font-semibold flex items-center justify-center",
                m.fromCustomer ? "bg-slate-500" : "bg-gradient-to-br from-brand-400 to-brand-600"
              )}>
                {m.authorName[0]}
              </div>
              <div>
                <div className="text-sm font-medium text-fg">{m.fromCustomer ? "You" : m.authorName}</div>
                <div className="text-[11px] text-subtle">{format(m.createdAt, "MMM d, yyyy · HH:mm")}</div>
              </div>
            </div>
            <div className="text-sm text-fg whitespace-pre-wrap leading-relaxed">{m.content}</div>
          </div>
        ))}
      </div>

      {!["resolved", "closed"].includes(ticket.status) && <PortalReply ticketId={ticket.id} />}
    </div>
  );
}
