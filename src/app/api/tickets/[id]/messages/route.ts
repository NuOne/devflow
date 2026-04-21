import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { auth } from "@/auth";

export async function POST(req: Request, { params }: { params: { id: string } }) {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { content, isInternal } = await req.json();

  const msg = await db.ticketMessage.create({
    data: {
      ticketId: params.id,
      content,
      isInternal: !!isInternal,
      fromCustomer: false,
      authorName: session.user.name || "Support",
    },
  });
  await db.ticket.update({ where: { id: params.id }, data: { updatedAt: new Date() } });
  return NextResponse.json(msg);
}
