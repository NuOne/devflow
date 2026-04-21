"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Sparkles, ExternalLink, Loader2, AlertTriangle, CheckCircle2 } from "lucide-react";
import { cn } from "@/lib/cn";

type Props = {
  ticketId: string;
  priority: string;
  aiStatus: string | null;
  aiError: string | null;
  aiAttempts: number;
  pullRequestUrl: string | null;
  pullRequestNum: number | null;
};

/**
 * "Try AI fix" panel shown only on low/medium tickets.
 * Calls POST /api/tickets/:id/ai-resolve which runs Claude → GitHub PR.
 */
export function AiResolvePanel(props: Props) {
  const { ticketId, priority } = props;
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  // Local mirrors so the UI updates instantly; server is source of truth on refresh.
  const [status, setStatus] = useState(props.aiStatus);
  const [error, setError] = useState(props.aiError);
  const [prUrl, setPrUrl] = useState(props.pullRequestUrl);
  const [prNum, setPrNum] = useState(props.pullRequestNum);
  const [attempts, setAttempts] = useState(props.aiAttempts);

  const eligible = priority === "low" || priority === "medium";

  if (!eligible) {
    return (
      <div className="bg-surface border border-default rounded-xl p-4 shadow-card">
        <div className="flex items-center gap-2 mb-1.5">
          <Sparkles size={14} className="text-subtle" />
          <div className="text-[10px] font-semibold uppercase tracking-wider text-subtle">
            AI auto-resolve
          </div>
        </div>
        <div className="text-xs text-muted">
          Only available for <span className="font-medium">low</span> or{" "}
          <span className="font-medium">medium</span> priority tickets. This one is{" "}
          <span className="capitalize font-medium">{priority}</span> — needs a human.
        </div>
      </div>
    );
  }

  async function run() {
    setBusy(true);
    setError(null);
    setStatus("running");
    try {
      const res = await fetch(`/api/tickets/${ticketId}/ai-resolve`, { method: "POST" });
      const data = await res.json();
      if (!res.ok) {
        setStatus("failed");
        setError(data.error ?? "Unknown error");
        setAttempts((a) => a + 1);
      } else {
        setStatus("succeeded");
        setPrUrl(data.pullRequestUrl);
        setPrNum(data.pullRequestNum);
        setAttempts((a) => a + 1);
        // Refresh server data so the new internal message + status appear.
        router.refresh();
      }
    } catch (e: any) {
      setStatus("failed");
      setError(e?.message ?? "Network error");
      setAttempts((a) => a + 1);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div
      className={cn(
        "rounded-xl p-4 shadow-card border",
        status === "succeeded"
          ? "bg-emerald-500/5 border-emerald-500/30"
          : status === "failed"
          ? "bg-red-500/5 border-red-500/30"
          : "bg-gradient-to-br from-brand-500/5 to-accent-soft border-brand-500/20"
      )}
    >
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center gap-2">
          <Sparkles size={14} className="text-brand-500" />
          <div className="text-[10px] font-semibold uppercase tracking-wider text-fg">
            AI auto-resolve
          </div>
        </div>
        {attempts > 0 && (
          <div className="text-[10px] text-subtle">
            {attempts} attempt{attempts === 1 ? "" : "s"}
          </div>
        )}
      </div>

      {status === "succeeded" && prUrl ? (
        <div className="space-y-2.5">
          <div className="flex items-center gap-1.5 text-xs text-emerald-700 dark:text-emerald-400">
            <CheckCircle2 size={14} />
            <span>Pull request opened.</span>
          </div>
          <a
            href={prUrl}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-brand-600 dark:text-brand-400 hover:underline"
          >
            View PR #{prNum}
            <ExternalLink size={12} />
          </a>
          <button
            onClick={run}
            disabled={busy}
            className="block w-full text-xs text-subtle hover:text-fg underline-offset-2 hover:underline disabled:opacity-50"
          >
            Run again with new context
          </button>
        </div>
      ) : status === "failed" ? (
        <div className="space-y-2.5">
          <div className="flex items-start gap-1.5 text-xs text-red-700 dark:text-red-400">
            <AlertTriangle size={14} className="mt-0.5 shrink-0" />
            <span className="break-words">{error ?? "AI run failed."}</span>
          </div>
          <button
            onClick={run}
            disabled={busy}
            className="w-full bg-brand-500 hover:bg-brand-600 text-white text-sm font-medium px-3 py-1.5 rounded-md disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {busy ? "Working…" : "Retry"}
          </button>
        </div>
      ) : status === "running" || busy ? (
        <div className="flex items-center gap-2 text-xs text-muted">
          <Loader2 size={14} className="animate-spin text-brand-500" />
          <span>Claude is analyzing the ticket and drafting a PR…</span>
        </div>
      ) : (
        <div className="space-y-2.5">
          <div className="text-xs text-muted leading-relaxed">
            Let Claude read this ticket and open a draft pull request with a proposed fix.
            You'll review it on GitHub before anything ships.
          </div>
          <button
            onClick={run}
            disabled={busy}
            className="w-full inline-flex items-center justify-center gap-1.5 bg-brand-500 hover:bg-brand-600 text-white text-sm font-medium px-3 py-1.5 rounded-md disabled:opacity-50"
          >
            <Sparkles size={13} />
            Try AI fix
          </button>
        </div>
      )}
    </div>
  );
}
