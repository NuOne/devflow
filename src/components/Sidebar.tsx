"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useSession, signOut } from "next-auth/react";
import {
  LayoutGrid,
  GanttChart,
  Calendar,
  MessageSquare,
  Rocket,
  Settings,
  LogOut,
  Zap,
  LifeBuoy,
  ListTodo,
} from "lucide-react";
import { cn } from "@/lib/cn";

const work = [
  { href: "/", label: "Board", icon: LayoutGrid },
  { href: "/backlog", label: "Backlog", icon: ListTodo },
  { href: "/gantt", label: "Timeline", icon: GanttChart },
  { href: "/calendar", label: "Calendar", icon: Calendar },
];
const collab = [
  { href: "/chat", label: "Messages", icon: MessageSquare },
  { href: "/releases", label: "Releases", icon: Rocket },
];
const support = [{ href: "/tickets", label: "Tickets", icon: LifeBuoy }];
const sys = [{ href: "/settings", label: "Settings", icon: Settings }];

export function Sidebar() {
  const path = usePathname();
  const { data: session } = useSession();
  const user = session?.user;

  return (
    <aside className="w-60 shrink-0 bg-surface border-r border-default flex flex-col">
      <div className="px-5 py-4 flex items-center gap-2">
        <div className="w-8 h-8 rounded-lg bg-brand-500 flex items-center justify-center text-white">
          <Zap size={16} strokeWidth={2.5} />
        </div>
        <div>
          <div className="text-sm font-semibold tracking-tight text-fg">DevFlow</div>
          <div className="text-[10px] text-subtle uppercase tracking-wider">Dev team HQ</div>
        </div>
      </div>

      <nav className="flex-1 px-3 space-y-6 mt-2">
        <Section label="Work" items={work} path={path} />
        <Section label="Collaborate" items={collab} path={path} />
        <Section label="Support" items={support} path={path} />
        <Section label="System" items={sys} path={path} />
      </nav>

      {user && (
        <div className="p-3 border-t border-default">
          <div className="flex items-center gap-3 px-2 py-2 rounded-lg">
            <div className="w-8 h-8 rounded-full bg-gradient-to-br from-brand-400 to-brand-600 text-white flex items-center justify-center text-xs font-semibold ring-2 ring-surface">
              {user.name?.[0]?.toUpperCase() || "?"}
            </div>
            <div className="min-w-0 flex-1">
              <div className="text-sm font-medium truncate text-fg">{user.name}</div>
              <div className="text-[11px] text-subtle truncate">{user.email}</div>
            </div>
            <button
              onClick={() => signOut({ callbackUrl: "/login" })}
              className="p-1.5 text-subtle hover:text-fg hover:bg-surface-hover rounded transition"
              title="Sign out"
            >
              <LogOut size={14} />
            </button>
          </div>
        </div>
      )}
    </aside>
  );
}

function Section({
  label,
  items,
  path,
}: {
  label: string;
  items: { href: string; label: string; icon: any }[];
  path: string;
}) {
  return (
    <div>
      <div className="px-3 mb-1.5 text-[10px] font-semibold text-subtle uppercase tracking-wider">
        {label}
      </div>
      <div className="space-y-0.5">
        {items.map(({ href, label, icon: Icon }) => {
          const active = path === href;
          return (
            <Link
              key={href}
              href={href}
              className={cn(
                "flex items-center gap-3 px-3 py-1.5 rounded-md text-sm transition",
                active
                  ? "bg-accent-soft text-accent font-medium"
                  : "text-muted hover:text-fg hover:bg-surface-hover"
              )}
            >
              <Icon size={15} strokeWidth={active ? 2.25 : 2} />
              {label}
            </Link>
          );
        })}
      </div>
    </div>
  );
}
