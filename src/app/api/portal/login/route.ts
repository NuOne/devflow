import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { setPortalCookie } from "@/lib/portal-session";

/**
 * Demo-mode portal login — looks up customer by email and sets cookie.
 * Production should send a magic-link email containing the token.
 */
export async function POST(req: Request) {
  const { email } = await req.json();
  if (!email) return NextResponse.json({ error: "Email required" }, { status: 400 });

  let customer = await db.customer.findUnique({ where: { email } });
  if (!customer) {
    customer = await db.customer.create({
      data: {
        email,
        name: email.split("@")[0],
        portalToken: `tok_${Math.random().toString(36).slice(2)}${Date.now().toString(36)}`,
      },
    });
  }
  if (!customer.portalToken) {
    customer = await db.customer.update({
      where: { id: customer.id },
      data: { portalToken: `tok_${Math.random().toString(36).slice(2)}${Date.now().toString(36)}` },
    });
  }
  setPortalCookie(customer.portalToken!);
  return NextResponse.json({ ok: true });
}
