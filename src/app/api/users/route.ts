import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { auth } from "@/auth";
import { db } from "@/lib/db";

/**
 * Admin user management.
 * - GET  /api/users        list all users (admin)
 * - POST /api/users        create a new user (admin)
 *
 * Rationale: `/api/auth/register` is the public signup endpoint. This route
 * is for an admin to provision teammates without needing them to self-sign
 * up — and it lets the admin set `role`.
 */

async function requireAdmin() {
  const session = await auth();
  if (!session?.user) return { error: "Unauthorized" as const, status: 401 };
  if ((session.user as any).role !== "admin") return { error: "Forbidden" as const, status: 403 };
  return null;
}

export async function GET() {
  const guard = await requireAdmin();
  if (guard) return NextResponse.json({ error: guard.error }, { status: guard.status });

  const users = await db.user.findMany({
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      avatar: true,
      createdAt: true,
      _count: { select: { tasks: true, tickets: true } },
    },
  });
  return NextResponse.json(users);
}

export async function POST(req: Request) {
  const guard = await requireAdmin();
  if (guard) return NextResponse.json({ error: guard.error }, { status: guard.status });

  const body = await req.json().catch(() => ({}));
  const { name, email, password, role } = body as {
    name?: string;
    email?: string;
    password?: string;
    role?: string;
  };

  if (!name || !email || !password) {
    return NextResponse.json({ error: "Name, email, and password are required" }, { status: 400 });
  }
  if (password.length < 6) {
    return NextResponse.json({ error: "Password must be at least 6 characters" }, { status: 400 });
  }
  if (!["admin", "member"].includes(role ?? "member")) {
    return NextResponse.json({ error: "Role must be 'admin' or 'member'" }, { status: 400 });
  }
  const exists = await db.user.findUnique({ where: { email } });
  if (exists) return NextResponse.json({ error: "Email already in use" }, { status: 409 });

  const hash = await bcrypt.hash(password, 10);
  const user = await db.user.create({
    data: { name, email, password: hash, role: role ?? "member" },
    select: { id: true, name: true, email: true, role: true, createdAt: true },
  });
  return NextResponse.json(user, { status: 201 });
}
