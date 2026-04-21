import { db } from "@/lib/db";
import { CalendarView } from "@/components/CalendarView";
import { PageHeader } from "@/components/PageHeader";

export const dynamic = "force-dynamic";

export default async function CalendarPage() {
  const events = await db.calendarEvent.findMany({ orderBy: { start: "asc" } });
  const tasks = await db.task.findMany({
    where: { dueDate: { not: null } },
    select: { id: true, title: true, dueDate: true, key: true },
  });
  const merged = [
    ...events.map((e) => ({ id: e.id, title: e.title, date: e.start, type: e.type })),
    ...tasks.map((t) => ({ id: t.id, title: `${t.key}: ${t.title}`, date: t.dueDate!, type: "deadline" })),
  ];
  return (
    <>
      <PageHeader title="Calendar" description="Meetings, deadlines, and releases" />
      <CalendarView events={merged as any} />
    </>
  );
}
