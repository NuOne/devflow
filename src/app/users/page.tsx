import Link from "next/link";
import { db } from "@/lib/db";
import { auth } from "@/auth";
import { redirect } from "next/navigation";
import { format } from "date-fns";
import { UserPlus, Shield } from "lucide-react";
import { ThemeToggle } from "@/components/ThemeToggle";

export const dynamic = "force-dynamic";

export default async function UsersPage() {
  const session = await auth();
  if (!session?.user) redirect("/login");
  if ((session.user as any).role !== "admin") {
    return (
      <div className="px-8 py-10">
        <div className="bg-surface rounded-2xl p-8 max-w-md shadow-card">
          <Shield size={22} className="text-subtle mb-3" />
          <h2 className="text-lg font-semibold text-fg">Admins only</h2>
          <p className="text-sm text-muted mt-1">
            You need the <span className="font-medium">admin</span> role to manage users.
          </p>
        </div>
      </div>
    );
  }

  const users = await db.user.findMany({
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      createdAt: true,
      _count: { select: { tasks: true, tickets: true } },
    },
  });

  return (
    <div className="px-2 pt-2">
      <div className="bg-surface rounded-3xl shadow-card overflow-hidden h-[calc(100vh-1.25rem)] flex flex-col">
        {/* header */}
        <div className="px-8 pt-6 pb-4 flex items-end justify-between border-b border-default">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight text-fg">Users</h1>
            <div className="text-sm text-subtle mt-1">
              {users.length} team member{users.length === 1 ? "" : "s"}
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Link
              href="/users/new"
              className="inline-flex items-center gap-1.5 bg-brand-600 hover:bg-brand-700 text-white text-sm font-medium px-4 py-2 rounded-full shadow-card transition"
            >
              <UserPlus size={14} />
              Add new user
            </Link>
            <ThemeToggle />
          </div>
        </div>

        {/* list */}
        <div className="flex-1 overflow-auto px-8 py-6">
          <div className="bg-muted rounded-2xl overflow-hidden">
            <div className="grid grid-cols-[1fr_1.2fr_110px_110px_120px_120px] gap-4 px-5 py-3 border-b border-default text-[10px] font-semibold uppercase tracking-wider text-subtle">
              <div>Name</div>
              <div>Email</div>
              <div>Role</div>
              <div>Tasks</div>
              <div>Tickets</div>
              <div>Joined</div>
            </div>
            {users.map((u) => (
              <div
                key={u.id}
                className="grid grid-cols-[1fr_1.2fr_110px_110px_120px_120px] gap-4 px-5 py-3 border-b border-default last:border-b-0 items-center text-sm bg-surface/50 hover:bg-surface-hover transition"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-8 h-8 rounded-full bg-gradient-to-br from-brand-300 to-brand-700 text-white text-xs font-semibold flex items-center justify-center shrink-0">
                    {u.name[0]?.toUpperCase()}
                  </div>
                  <span className="font-medium text-fg truncate">{u.name}</span>
                </div>
                <div className="text-muted truncate">{u.email}</div>
                <div>
                  <span
                    className={[
                      "text-[11px] px-2 py-0.5 rounded-full font-medium capitalize",
                      u.role === "admin"
                        ? "bg-brand-100 text-brand-700"
                        : "bg-muted text-muted",
                    ].join(" ")}
                  >
                    {u.role}
                  </span>
                </div>
                <div className="text-subtle">{u._count.tasks}</div>
                <div className="text-subtle">{u._count.tickets}</div>
                <div className="text-subtle text-xs">{format(u.createdAt, "MMM d, yyyy")}</div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
