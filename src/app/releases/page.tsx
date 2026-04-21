import { db } from "@/lib/db";
import { Rocket, GitBranch, Cloud } from "lucide-react";
import { format } from "date-fns";
import { PageHeader } from "@/components/PageHeader";
import { cn } from "@/lib/cn";

export const dynamic = "force-dynamic";

const STATUS: Record<string, { label: string; dot: string; bg: string; text: string }> = {
  planned: { label: "Planned", dot: "bg-slate-400", bg: "bg-slate-100 dark:bg-slate-500/10", text: "text-slate-700 dark:text-slate-300" },
  in_progress: { label: "In progress", dot: "bg-blue-500", bg: "bg-blue-50 dark:bg-blue-500/10", text: "text-blue-700 dark:text-blue-300" },
  deployed: { label: "Deployed", dot: "bg-emerald-500", bg: "bg-emerald-50 dark:bg-emerald-500/10", text: "text-emerald-700 dark:text-emerald-300" },
};

export default async function ReleasesPage() {
  const releases = await db.release.findMany({
    include: { tasks: true, project: true },
    orderBy: { createdAt: "desc" },
  });
  return (
    <>
      <PageHeader
        title="Releases"
        description="Track versions and CI/CD pipelines"
        action={
          <button className="text-sm font-medium bg-brand-600 hover:bg-brand-700 text-white px-3 py-1.5 rounded-md transition">
            + New release
          </button>
        }
      />
      <div className="px-8 py-6 space-y-3">
        {releases.map((r) => {
          const done = r.tasks.filter((t) => t.status === "done").length;
          const pct = r.tasks.length ? Math.round((done / r.tasks.length) * 100) : 0;
          const s = STATUS[r.status] || STATUS.planned;
          return (
            <div key={r.id} className="bg-surface border border-default rounded-xl p-5 shadow-card hover:shadow-pop transition">
              <div className="flex items-start justify-between mb-4">
                <div className="flex items-start gap-3">
                  <div className="w-10 h-10 rounded-lg bg-accent-soft text-accent flex items-center justify-center">
                    <Rocket size={18} />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-fg">{r.name}</span>
                      <span className="font-mono text-xs text-subtle bg-muted px-1.5 py-0.5 rounded">{r.tagName}</span>
                    </div>
                    <div className="text-xs text-muted mt-0.5">
                      {r.project.name} · {r.releaseDate ? format(new Date(r.releaseDate), "MMM d, yyyy") : "No date set"}
                    </div>
                  </div>
                </div>
                <div className={cn("text-xs px-2.5 py-1 rounded-full flex items-center gap-1.5", s.bg, s.text)}>
                  <span className={cn("w-1.5 h-1.5 rounded-full", s.dot)} />
                  {s.label}
                </div>
              </div>

              <div className="mb-2 flex justify-between text-xs">
                <span className="text-muted">{done} of {r.tasks.length} tasks complete</span>
                <span className="font-medium text-fg">{pct}%</span>
              </div>
              <div className="h-1.5 bg-muted rounded-full overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-brand-500 to-brand-400 transition-all rounded-full"
                  style={{ width: `${pct}%` }}
                />
              </div>

              <div className="mt-5 pt-4 border-t border-default grid grid-cols-3 gap-3">
                <IntegrationChip icon={GitBranch} label="Bitbucket" status="Connected" dot="bg-emerald-500" />
                <IntegrationChip icon={Cloud} label="AWS Pipeline" status="Idle" dot="bg-slate-400" />
                <IntegrationChip icon={Cloud} label="Azure Pipeline" status="Idle" dot="bg-slate-400" />
              </div>
            </div>
          );
        })}
      </div>
    </>
  );
}

function IntegrationChip({
  icon: Icon,
  label,
  status,
  dot,
}: {
  icon: any;
  label: string;
  status: string;
  dot: string;
}) {
  return (
    <div className="flex items-center gap-2.5 text-xs">
      <div className="w-7 h-7 rounded-md bg-muted flex items-center justify-center text-muted">
        <Icon size={13} />
      </div>
      <div className="min-w-0">
        <div className="font-medium text-fg truncate">{label}</div>
        <div className="flex items-center gap-1 text-subtle">
          <span className={cn("w-1 h-1 rounded-full", dot)} />
          {status}
        </div>
      </div>
    </div>
  );
}
