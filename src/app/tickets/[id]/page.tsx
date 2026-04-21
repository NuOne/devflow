import { db } from "@/lib/db";
import { PageHeader } from "@/components/PageHeader";
import { notFound } from "next/navigation";
import { format } from "date-fns";
import { cn } from "@/lib/cn";
import { TICKET_STATUS_LABELS, TICKET_STATUS_COLORS } from "@/lib/ticket-status";
import { TicketActions } from "@/components/TicketActions";
import { TicketReply } from "@/components/TicketReply";
import { AiResolvePanel } from "@/components/AiResolvePanel";
import { Lock } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function TicketDetail({ params }: { params: { id: string } }) {
  const ticket = await db.ticket.findUnique({
    where: { id: params.id },
    include: { customer: true, assignee: true, task: true, messages: { orderBy: { createdAt: "asc" } } },
  });
  if (!ticket) return notFound();
  const users = await db.user.findMany();
  const tasks = await db.task.findMany({ orderBy: { createdAt: "desc" }, take: 50 });

  const s = TICKET_STATUS_COLORS[ticket.status];

  return (
    <>
      <PageHeader title={ticket.subject} description={`${ticket.number} · from ${ticket.customer.name} (${ticket.customer.email})`} />
      <div className="px-8 py-6 grid grid-cols-3 gap-6">
        <div className="col-span-2 space-y-4">
          {ticket.messages.map((m) => (
            <div
              key={m.id}
              className={cn(
                "rounded-xl border p-4 shadow-card",
                m.isInternal
                  ? "bg-amber-50/60 dark:bg-amber-500/5 border-amber-500/30"
                  : m.fromCustomer
                  ? "bg-surface border-default"
                  : "bg-accent-soft border-transparent"
              )}
            >
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-2">
                  <div className={cn(
                    "w-7 h-7 rounded-full text-white text-xs font-semibold flex items-center justify-center",
                    m.fromCustomer ? "bg-slate-500" : "bg-gradient-to-br from-brand-400 to-brand-600"
                  )}>
                    {m.authorName[0]}
                  </div>
                  <div>
                    <div className="text-sm font-medium text-fg flex items-center gap-1.5">
                      {m.authorName}
                      {m.isInternal && (
                        <span className="text-[10px] text-amber-600 dark:text-amber-400 flex items-center gap-0.5">
                          <Lock size={10} /> Internal note
                        </span>
                      )}
                    </div>
                    <div className="text-[11px] text-subtle">{format(m.createdAt, "MMM d, yyyy · HH:mm")}</div>
                  </div>
                </div>
                <div className="text-[10px] text-subtle uppercase tracking-wider">
                  {m.fromCustomer ? "Customer" : m.isInternal ? "Private" : "Reply"}
                </div>
              </div>
              <div className="text-sm text-fg whitespace-pre-wrap leading-relaxed">{m.content}</div>
            </div>
          ))}
          <TicketReply ticketId={ticket.id} />
        </div>

        {/* Sidebar */}
        <div className="space-y-4">
          <div className="bg-surface border border-default rounded-xl p-4 shadow-card">
            <div className="text-[10px] font-semibold uppercase tracking-wider text-subtle mb-3">Ticket</div>
            <div className="space-y-3 text-sm">
              <Row label="Status">
                <span className={cn("text-xs px-2 py-0.5 rounded-full flex items-center gap-1.5 w-fit", s.bg, s.text)}>
                  <span className={cn("w-1.5 h-1.5 rounded-full", s.dot)} />
                  {TICKET_STATUS_LABELS[ticket.status]}
                </span>
              </Row>
              <Row label="Priority"><span className="capitalize">{ticket.priority}</span></Row>
              <Row label="Source"><span className="capitalize">{ticket.source}</span></Row>
              <Row label="Customer">
                <div>
                  <div className="text-fg">{ticket.customer.name}</div>
                  <div className="text-xs text-subtle">{ticket.customer.email}</div>
                  {ticket.customer.company && <div className="text-xs text-subtle">{ticket.customer.company}</div>}
                </div>
              </Row>
              <Row label="Assignee">
                {ticket.assignee ? ticket.assignee.name : <span className="text-subtle">Unassigned</span>}
              </Row>
              <Row label="Linked task">
                {ticket.task ? (
                  <span className="font-mono text-xs text-accent bg-accent-soft px-1.5 py-0.5 rounded">
                    {ticket.task.key}
                  </span>
                ) : (
                  <span className="text-subtle">None</span>
                )}
              </Row>
            </div>
          </div>

          <TicketActions
            ticketId={ticket.id}
            currentStatus={ticket.status}
            currentAssigneeId={ticket.assigneeId}
            currentTaskId={ticket.taskId}
            users={users.map((u) => ({ id: u.id, name: u.name })) as any}
            tasks={tasks.map((t) => ({ id: t.id, key: t.key, title: t.title })) as any}
          />

          <AiResolvePanel
            ticketId={ticket.id}
            priority={ticket.priority}
            aiStatus={ticket.aiStatus}
            aiError={ticket.aiError}
            aiAttempts={ticket.aiAttempts}
            pullRequestUrl={ticket.pullRequestUrl}
            pullRequestNum={ticket.pullRequestNum}
          />
        </div>
      </div>
    </>
  );
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex justify-between gap-3">
      <span className="text-xs text-subtle">{label}</span>
      <div className="text-right">{children}</div>
    </div>
  );
}
