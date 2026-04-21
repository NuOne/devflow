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
  Plus,
  ChevronDown,
  Home,
  Users,
} from "lucide-react";
import { cn } from "@/lib/cn";

// Single flat list of nav items — Taskze keeps it minimal with no
// section dividers, just the labels.
const NAV = [
  { href: "/", label: "Dashboard", icon: Home },
  { href: "/board", label: "Board", icon: LayoutGrid },
  { href: "/backlog", label: "Backlog", icon: ListTodo },
  { href: "/gantt", label: "Timeline", icon: GanttChart },
  { href: "/calendar", label: "Calendar", icon: Calendar },
  { href: "/chat", label: "Messages", icon: MessageSquare },
  { href: "/tickets", label: "Tickets", icon: LifeBuoy },
  { href: "/releases", label: "Releases", icon: Rocket },
  { href: "/users", label: "Users", icon: Users },
  { href: "/settings", label: "Settings", icon: Settings },
];

export function Sidebar() {
  const path = usePathname();
  const { data: session } = useSession();
  const user = session?.user;

  return (
    // No border-r, no surface bg — sidebar shares the page's cream bg so
    // the cards in `<main>` look like they're floating on the same canvas.
    <aside className="w-64 shrink-0 flex flex-col py-5 px-4">
      {/* Brand mark */}
      <Link href="/" className="flex items-center gap-2.5 px-2 mb-6">
        <div className="w-9 h-9 rounded-xl bg-brand-600 flex items-center justify-center text-white shadow-card">
          <Zap size={18} strokeWidth={2.5} />
        </div>
        <span className="font-semibold tracking-tight text-fg text-[15px]">DevFlow</span>
      </Link>

      {/* Primary CTA — pill, deep emerald */}
      <Link
        href="/tasks/new"
        className="flex items-center gap-2 bg-brand-600 hover:bg-brand-700 text-white px-3 py-2.5 rounded-xl text-sm font-medium shadow-card transition mb-5"
      >
        <span className="w-5 h-5 rounded-md bg-white/20 flex items-center justify-center">
          <Plus size={13} strokeWidth={2.75} />
        </span>
        Create New Task
      </Link>

      {/* Navigation */}
      <nav className="flex-1 space-y-0.5">
        {NAV.map(({ href, label, icon: Icon }) => {
          const active = href === "/" ? path === "/" : path.startsWith(href);
          return (
            <Link
              key={href}
              href={href}
              className={cn(
                "flex items-center gap-3 px-3 py-2.5 rounded-xl text-[13.5px] transition",
                active
                  ? "bg-surface text-brand-700 font-medium shadow-card"
                  : "text-muted hover:text-fg hover:bg-surface/60"
              )}
            >
              <Icon size={17} strokeWidth={active ? 2.25 : 1.75} />
              {label}
            </Link>
          );
        })}
      </nav>

      {/* Workspace selector */}
      <div className="mt-6 mb-2 px-1">
        <div className="text-[10px] font-semibold uppercase tracking-wider text-subtle px-2 mb-1.5">
          Workspace
        </div>
        <button
          type="button"
          className="w-full flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-surface hover:bg-surface-hover transition text-left shadow-card"
        >
          <div className="flex items-center gap-2 min-w-0">
            <div className="w-6 h-6 rounded-md bg-brand-100 text-brand-700 text-[10px] font-bold flex items-center justify-center">
              DF
            </div>
            <span className="text-sm font-medium text-fg truncate">devflow.com</span>
          </div>
          <ChevronDown size={14} className="text-subtle shrink-0" />
        </button>
      </div>

      {/* User row + log out */}
      {user && (
        <div className="mt-2 pt-3 border-t border-default">
          <div className="flex items-center gap-3 px-2 py-1.5">
            <div className="w-8 h-8 rounded-full bg-gradient-to-br from-brand-400 to-brand-700 text-white flex items-center justify-center text-xs font-semibold">
              {user.name?.[0]?.toUpperCase() || "?"}
            </div>
            <div className="min-w-0 flex-1">
              <div className="text-sm font-medium truncate text-fg">{user.name}</div>
              <div className="text-[11px] text-subtle truncate">{user.email}</div>
            </div>
          </div>
          <button
            onClick={() => signOut({ callbackUrl: "/login" })}
            className="mt-1 w-full flex items-center gap-3 px-3 py-2 rounded-xl text-[13px] text-muted hover:text-fg hover:bg-surface/60 transition"
          >
            <LogOut size={15} strokeWidth={1.75} />
            Log out
          </button>
        </div>
      )}
    </aside>
  );
}
