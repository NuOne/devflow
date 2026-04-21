import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getPortalCustomer } from "@/lib/portal-session";

export async function POST(req: Request) {
  const customer = await getPortalCustomer();
  if (!customer) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { subject, description, priority } = await req.json();
  if (!subject || !description) {
    return NextResponse.json({ error: "Missing fields" }, { status: 400 });
  }

  const count = await db.ticket.count();
  const number = `T-${String(count + 1).padStart(5, "0")}`;

  const ticket = await db.ticket.create({
    data: {
      number,
      subject,
      description,
      priority: priority || "medium",
      source: "portal",
      status: "new",
      customerId: customer.id,
    },
  });
  await db.ticketMessage.create({
    data: {
      ticketId: ticket.id,
      content: description,
      fromCustomer: true,
      authorName: customer.name,
    },
  });

  return NextResponse.json({ id: ticket.id, number });
}
