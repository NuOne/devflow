import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";
const db = new PrismaClient();

async function main() {
  await db.ticketMessage.deleteMany();
  await db.ticket.deleteMany();
  await db.customer.deleteMany();
  await db.message.deleteMany();
  await db.channel.deleteMany();
  await db.task.deleteMany();
  await db.sprint.deleteMany();
  await db.release.deleteMany();
  await db.project.deleteMany();
  await db.calendarEvent.deleteMany();
  await db.user.deleteMany();

  const pw = await bcrypt.hash("password123", 10);
  const alice = await db.user.create({ data: { email: "alice@devflow.app", name: "Alice", password: pw, role: "admin" } });
  const bob = await db.user.create({ data: { email: "bob@devflow.app", name: "Bob", password: pw } });
  const carol = await db.user.create({ data: { email: "carol@devflow.app", name: "Carol", password: pw } });

  const project = await db.project.create({
    data: {
      name: "DevFlow Core",
      key: "DF",
      description: "Main product development",
    },
  });

  const release = await db.release.create({
    data: {
      name: "MVP Launch",
      tagName: "v1.0.0",
      status: "in_progress",
      projectId: project.id,
      releaseDate: new Date(Date.now() + 14 * 86400000),
    },
  });

  const today = new Date();
  const addDays = (d: number) => new Date(today.getTime() + d * 86400000);

  // Active sprint (current 2-week iteration)
  const activeSprint = await db.sprint.create({
    data: {
      name: "Sprint 14 — Core MVP",
      goal: "Ship Kanban + Gantt + Chat to internal beta",
      status: "active",
      startDate: addDays(-3),
      endDate: addDays(11),
      projectId: project.id,
    },
  });

  // Next sprint (planned)
  await db.sprint.create({
    data: {
      name: "Sprint 15 — Integrations",
      goal: "AWS + Azure + Bitbucket pipelines fully wired",
      status: "planned",
      startDate: addDays(12),
      endDate: addDays(26),
      projectId: project.id,
    },
  });

  const tasks = [
    { title: "Design board UI", status: "done", priority: "high", start: -7, due: -2, sp: 3, sprint: "active" },
    { title: "Implement Kanban drag-drop", status: "in_progress", priority: "high", start: -2, due: 3, sp: 5, sprint: "active" },
    { title: "Gantt chart view", status: "in_progress", priority: "medium", start: 0, due: 7, sp: 8, sprint: "active" },
    { title: "Bitbucket webhook handler", status: "in_review", priority: "high", start: -1, due: 5, sp: 5, sprint: "active" },
    { title: "Calendar integration", status: "todo", priority: "medium", start: 4, due: 10, sp: 5, sprint: "active" },
    // Backlog (no sprint yet)
    { title: "Team chat module", status: "todo", priority: "high", start: 6, due: 14, sp: 8, sprint: null },
    { title: "AWS pipeline integration", status: "todo", priority: "urgent", start: 8, due: 18, sp: 13, sprint: null },
    { title: "Azure pipeline integration", status: "todo", priority: "urgent", start: 8, due: 18, sp: 13, sprint: null },
    { title: "SSO via Okta SAML", status: "todo", priority: "medium", start: 15, due: 25, sp: 8, sprint: null },
    { title: "Mobile-responsive Gantt", status: "todo", priority: "medium", start: 12, due: 19, sp: 5, sprint: null },
    { title: "CSV export header bug fix", status: "todo", priority: "high", start: 1, due: 4, sp: 2, sprint: null },
  ];

  for (let i = 0; i < tasks.length; i++) {
    const t = tasks[i];
    await db.task.create({
      data: {
        key: `${project.key}-${i + 1}`,
        title: t.title,
        status: t.status,
        priority: t.priority,
        storyPoints: t.sp,
        startDate: addDays(t.start),
        dueDate: addDays(t.due),
        projectId: project.id,
        releaseId: release.id,
        sprintId: t.sprint === "active" ? activeSprint.id : null,
        assigneeId: [alice.id, bob.id, carol.id][i % 3],
        rank: (i + 1) * 1000,
      },
    });
  }

  const general = await db.channel.create({
    data: { name: "general", type: "general" },
  });
  const projChan = await db.channel.create({
    data: { name: "devflow-core", type: "project", projectId: project.id },
  });
  const releaseChan = await db.channel.create({
    data: { name: "release-v1.0", type: "release", projectId: project.id },
  });

  await db.message.createMany({
    data: [
      { channelId: general.id, userId: alice.id, content: "Welcome to DevFlow 🎉" },
      { channelId: general.id, userId: bob.id, content: "Loving this tool already!" },
      { channelId: projChan.id, userId: carol.id, content: "Pushed the Kanban changes, PR open." },
      { channelId: releaseChan.id, userId: alice.id, content: "Cutting v1.0 next Friday — ship it." },
    ],
  });

  await db.calendarEvent.createMany({
    data: [
      { title: "Sprint Planning", start: addDays(1), end: addDays(1), type: "meeting" },
      { title: "Release v1.0 Deploy", start: addDays(14), end: addDays(14), type: "release" },
      { title: "Gantt chart due", start: addDays(7), end: addDays(7), type: "deadline" },
    ],
  });

  // --- Customers & Tickets ---
  const acme = await db.customer.create({
    data: { email: "jane@acme.com", name: "Jane Cooper", company: "Acme Corp", portalToken: "demo-token-acme" },
  });
  const globex = await db.customer.create({
    data: { email: "tom@globex.io", name: "Tom Hanks", company: "Globex", portalToken: "demo-token-globex" },
  });

  const firstTask = await db.task.findFirst();

  const t1 = await db.ticket.create({
    data: {
      number: "T-00001",
      subject: "Export to CSV is missing column headers",
      description: "When I export the report, the CSV has data but no header row. Expected column names at the top.",
      status: "in_progress",
      priority: "high",
      source: "email",
      customerId: acme.id,
      assigneeId: alice.id,
      taskId: firstTask?.id ?? null,
    },
  });
  await db.ticketMessage.createMany({
    data: [
      { ticketId: t1.id, content: "Export to CSV is missing column headers. Expected column names at the top.", fromCustomer: true, authorName: acme.name },
      { ticketId: t1.id, content: "Thanks Jane — we've reproduced this and are working on a fix.", fromCustomer: false, authorName: alice.name },
      { ticketId: t1.id, content: "Root cause: CSV writer was skipping header row when buffer flushed early.", fromCustomer: false, authorName: alice.name, isInternal: true },
    ],
  });

  await db.ticket.create({
    data: {
      number: "T-00002",
      subject: "Can we get SSO via Okta?",
      description: "Our team uses Okta for all tools. Can we enable SAML SSO?",
      status: "triaged",
      priority: "medium",
      source: "email",
      customerId: globex.id,
    },
  });

  await db.ticket.create({
    data: {
      number: "T-00003",
      subject: "Gantt chart doesn't show on mobile",
      description: "Opened on Safari iOS, Gantt page is blank.",
      status: "new",
      priority: "medium",
      source: "email",
      customerId: acme.id,
    },
  });

  await db.ticket.create({
    data: {
      number: "T-00004",
      subject: "Thanks for the quick fix!",
      description: "The Azure pipeline issue is resolved. Closing this one.",
      status: "resolved",
      priority: "low",
      source: "portal",
      customerId: globex.id,
      assigneeId: bob.id,
    },
  });

  console.log("✅ Seed complete");
}

main().finally(() => db.$disconnect());
