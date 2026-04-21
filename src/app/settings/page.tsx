import { PageHeader } from "@/components/PageHeader";
import { GitBranch, Cloud, Calendar as CalendarIcon, Webhook } from "lucide-react";

const integrations = [
  { name: "Bitbucket", desc: "Connect repos for PR and release tracking", icon: GitBranch, status: "Not connected" },
  { name: "AWS CodePipeline", desc: "Receive pipeline events via SNS → Lambda webhook", icon: Cloud, status: "Not connected" },
  { name: "Azure DevOps", desc: "Native Service Hook → webhook endpoint", icon: Cloud, status: "Not connected" },
  { name: "Google Calendar", desc: "Two-way sync meetings and deadlines", icon: CalendarIcon, status: "Not connected" },
];

export default function SettingsPage() {
  return (
    <>
      <PageHeader title="Settings" description="Workspace, integrations, and webhooks" />
      <div className="px-8 py-6 max-w-3xl space-y-6">
        <section>
          <div className="text-xs font-semibold uppercase tracking-wider text-subtle mb-3">Integrations</div>
          <div className="bg-surface border border-default rounded-xl divide-y divide-[hsl(var(--border))] shadow-card overflow-hidden">
            {integrations.map((i) => (
              <div key={i.name} className="flex items-center justify-between p-4 hover:bg-surface-hover transition">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-lg bg-muted flex items-center justify-center text-muted">
                    <i.icon size={16} />
                  </div>
                  <div>
                    <div className="font-medium text-fg text-sm">{i.name}</div>
                    <div className="text-xs text-muted">{i.desc}</div>
                  </div>
                </div>
                <button className="text-xs font-medium px-3 py-1.5 bg-surface border border-default hover:bg-surface-hover rounded-md transition">
                  Connect
                </button>
              </div>
            ))}
          </div>
        </section>

        <section>
          <div className="text-xs font-semibold uppercase tracking-wider text-subtle mb-3 flex items-center gap-1.5">
            <Webhook size={12} /> Webhook endpoints
          </div>
          <div className="bg-surface border border-default rounded-xl p-4 shadow-card font-mono text-xs text-muted space-y-1.5">
            <div><span className="text-emerald-500 font-semibold">POST</span> /api/webhooks/bitbucket</div>
            <div><span className="text-emerald-500 font-semibold">POST</span> /api/webhooks/aws</div>
            <div><span className="text-emerald-500 font-semibold">POST</span> /api/webhooks/azure</div>
          </div>
        </section>

        <section>
          <div className="text-xs font-semibold uppercase tracking-wider text-subtle mb-3">Danger zone</div>
          <div className="bg-surface border border-red-500/20 rounded-xl p-4 shadow-card flex items-center justify-between">
            <div>
              <div className="text-sm font-medium text-fg">Delete workspace</div>
              <div className="text-xs text-muted">Permanently remove all projects, tasks, and messages.</div>
            </div>
            <button className="text-xs font-medium px-3 py-1.5 border border-red-500/30 text-red-500 hover:bg-red-500/10 rounded-md transition">
              Delete
            </button>
          </div>
        </section>
      </div>
    </>
  );
}
