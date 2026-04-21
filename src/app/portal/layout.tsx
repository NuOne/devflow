import { Zap } from "lucide-react";
import Link from "next/link";
import { ThemeToggle } from "@/components/ThemeToggle";

export default function PortalLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-muted">
      <header className="bg-surface border-b border-default sticky top-0 z-10 backdrop-blur">
        <div className="max-w-4xl mx-auto px-6 h-14 flex items-center justify-between">
          <Link href="/portal" className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-brand-500 flex items-center justify-center text-white">
              <Zap size={14} strokeWidth={2.5} />
            </div>
            <div>
              <div className="font-semibold tracking-tight text-sm text-fg">DevFlow Support</div>
              <div className="text-[10px] text-subtle">Customer Portal</div>
            </div>
          </Link>
          <ThemeToggle />
        </div>
      </header>
      <main className="max-w-4xl mx-auto px-6 py-8 fade-in">{children}</main>
    </div>
  );
}
