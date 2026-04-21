import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getPortalCustomer } from "@/lib/portal-session";

export async function POST(req: Request, { params }: { params: { id: string } }) {
  const customer = await getPortalCustomer();
  if (!customer) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const ticket = await db.ticket.findUnique({ where: { id: params.id } });
  if (!ticket || ticket.customerId !== customer.id) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const { content } = await req.json();
  const msg = await db.ticketMessage.create({
    data: {
      ticketId: ticket.id,
      content,
      fromCustomer: true,
      authorName: customer.name,
    },
  });
  await db.ticket.update({
    where: { id: ticket.id },
    data: {
      status: ticket.status === "waiting_customer" ? "in_progress" : ticket.status,
      updatedAt: new Date(),
    },
  });
  return NextResponse.json(msg);
}
