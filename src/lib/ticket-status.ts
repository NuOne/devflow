// Maps engineering Task status → customer-visible Ticket status.
// The customer never sees internal states like "in_review".
export function taskStatusToTicketStatus(taskStatus: string): string {
  switch (taskStatus) {
    case "todo":
      return "triaged";
    case "in_progress":
    case "in_review":
      return "in_progress";
    case "done":
      return "resolved";
    default:
      return "triaged";
  }
}

export const TICKET_STATUS_LABELS: Record<string, string> = {
  new: "New",
  triaged: "Triaged",
  in_progress: "In progress",
  waiting_customer: "Waiting on you",
  resolved: "Resolved",
  closed: "Closed",
};

export const TICKET_STATUS_COLORS: Record<string, { dot: string; bg: string; text: string }> = {
  new:             { dot: "bg-blue-500",    bg: "bg-blue-50 dark:bg-blue-500/10",       text: "text-blue-700 dark:text-blue-300" },
  triaged:         { dot: "bg-indigo-500",  bg: "bg-indigo-50 dark:bg-indigo-500/10",   text: "text-indigo-700 dark:text-indigo-300" },
  in_progress:     { dot: "bg-amber-500",   bg: "bg-amber-50 dark:bg-amber-500/10",     text: "text-amber-700 dark:text-amber-300" },
  waiting_customer:{ dot: "bg-purple-500",  bg: "bg-purple-50 dark:bg-purple-500/10",   text: "text-purple-700 dark:text-purple-300" },
  resolved:        { dot: "bg-emerald-500", bg: "bg-emerald-50 dark:bg-emerald-500/10", text: "text-emerald-700 dark:text-emerald-300" },
  closed:          { dot: "bg-slate-500",   bg: "bg-slate-100 dark:bg-slate-500/10",    text: "text-slate-700 dark:text-slate-300" },
};
