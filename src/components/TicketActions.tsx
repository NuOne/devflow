"use client";
import { useRouter } from "next/navigation";
import { TICKET_STATUS_LABELS } from "@/lib/ticket-status";

export function TicketActions({
  ticketId,
  currentStatus,
  currentAssigneeId,
  currentTaskId,
  users,
  tasks,
}: {
  ticketId: string;
  currentStatus: string;
  currentAssigneeId: string | null;
  currentTaskId: string | null;
  users: { id: string; name: string }[];
  tasks: { id: string; key: string; title: string }[];
}) {
  const router = useRouter();

  async function patch(body: any) {
    await fetch(`/api/tickets/${ticketId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    router.refresh();
  }

  return (
    <div className="bg-surface border border-default rounded-xl p-4 shadow-card">
      <div className="text-[10px] font-semibold uppercase tracking-wider text-subtle mb-3">Actions</div>
      <div className="space-y-3">
        <Field label="Status">
          <select
            defaultValue={currentStatus}
            onChange={(e) => patch({ status: e.target.value })}
            className="w-full bg-surface border border-default rounded-md text-sm px-2 py-1.5 text-fg"
          >
            {Object.entries(TICKET_STATUS_LABELS).map(([k, v]) => (
              <option key={k} value={k}>{v}</option>
            ))}
          </select>
        </Field>
        <Field label="Assignee">
          <select
            defaultValue={currentAssigneeId ?? ""}
            onChange={(e) => patch({ assigneeId: e.target.value || null })}
            className="w-full bg-surface border border-default rounded-md text-sm px-2 py-1.5 text-fg"
          >
            <option value="">Unassigned</option>
            {users.map((u) => (
              <option key={u.id} value={u.id}>{u.name}</option>
            ))}
          </select>
        </Field>
        <Field label="Link to task">
          <select
            defaultValue={currentTaskId ?? ""}
            onChange={(e) => patch({ taskId: e.target.value || null })}
            className="w-full bg-surface border border-default rounded-md text-sm px-2 py-1.5 text-fg"
          >
            <option value="">None</option>
            {tasks.map((t) => (
              <option key={t.id} value={t.id}>{t.key} — {t.title}</option>
            ))}
          </select>
          <div className="text-[10px] text-subtle mt-1">
            When task moves to "Done", ticket auto-resolves.
          </div>
        </Field>
      </div>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <div className="text-xs text-muted mb-1">{label}</div>
      {children}
    </div>
  );
}
