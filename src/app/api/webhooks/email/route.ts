import { NextResponse } from "next/server";
import { db } from "@/lib/db";

/**
 * Inbound email webhook — compatible with SendGrid / Mailgun / Postmark.
 * Normalize to: { from: string, fromName?: string, subject: string, body: string }
 *
 * For local testing:
 *   curl -X POST http://localhost:3000/api/webhooks/email \
 *     -H "Content-Type: application/json" \
 *     -d '{"from":"jane@acme.com","fromName":"Jane","subject":"Login broken","body":"Cannot log in."}'
 */
export async function POST(req: Request) {
  const body = await req.json().catch(() => ({} as any));
  const from = body.from as string | undefined;
  const fromName = (body.fromName as string | undefined) || from?.split("@")[0] || "Customer";
  const subject = (body.subject as string | undefined) || "(no subject)";
  const content = (body.body as string | undefined) || (body.text as string | undefined) || "";

  if (!from) return NextResponse.json({ error: "Missing 'from'" }, { status: 400 });

  // Find or auto-register the customer
  let customer = await db.customer.findUnique({ where: { email: from } });
  if (!customer) {
    customer = await db.customer.create({
      data: {
        email: from,
        name: fromName,
        portalToken: `tok_${Math.random().toString(36).slice(2)}`,
      },
    });
  }

  // Reply detection — if subject starts with "Re:" and mentions T-XXXX, append to existing
  const refMatch = subject.match(/T-\d{4,}/);
  if (refMatch) {
    const existing = await db.ticket.findUnique({ where: { number: refMatch[0] } });
    if (existing && existing.customerId === customer.id) {
      const msg = await db.ticketMessage.create({
        data: {
          ticketId: existing.id,
          content,
          fromCustomer: true,
          authorName: customer.name,
        },
      });
      await db.ticket.update({
        where: { id: existing.id },
        data: { status: existing.status === "waiting_customer" ? "in_progress" : existing.status },
      });
      return NextResponse.json({ ok: true, ticketId: existing.id, messageId: msg.id, appended: true });
    }
  }

  // New ticket
  const count = await db.ticket.count();
  const number = `T-${String(count + 1).padStart(5, "0")}`;
  const ticket = await db.ticket.create({
    data: {
      number,
      subject,
      description: content,
      customerId: customer.id,
      source: "email",
      status: "new",
    },
  });
  await db.ticketMessage.create({
    data: {
      ticketId: ticket.id,
      content,
      fromCustomer: true,
      authorName: customer.name,
    },
  });

  return NextResponse.json({ ok: true, ticketId: ticket.id, number });
}
