"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { cn } from "@/lib/cn";
import { Send, Lock } from "lucide-react";

export function TicketReply({ ticketId }: { ticketId: string }) {
  const router = useRouter();
  const [text, setText] = useState("");
  const [internal, setInternal] = useState(false);
  const [sending, setSending] = useState(false);

  async function send() {
    if (!text.trim()) return;
    setSending(true);
    await fetch(`/api/tickets/${ticketId}/messages`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ content: text, isInternal: internal }),
    });
    setText("");
    setSending(false);
    router.refresh();
  }

  return (
    <div className={cn(
      "rounded-xl border p-3 shadow-card transition",
      internal
        ? "bg-amber-50/60 dark:bg-amber-500/5 border-amber-500/30"
        : "bg-surface border-default"
    )}>
      <textarea
        value={text}
        onChange={(e) => setText(e.target.value)}
        placeholder={internal ? "Internal note — not visible to customer" : "Reply to customer…"}
        rows={3}
        className="w-full bg-transparent text-sm text-fg placeholder:text-subtle focus:outline-none resize-none"
      />
      <div className="flex items-center justify-between pt-2 border-t border-default">
        <label className="flex items-center gap-2 text-xs text-muted cursor-pointer">
          <input type="checkbox" checked={internal} onChange={(e) => setInternal(e.target.checked)} />
          <Lock size={11} /> Internal note
        </label>
        <button
          onClick={send}
          disabled={!text.trim() || sending}
          className="flex items-center gap-1.5 bg-brand-600 hover:bg-brand-700 disabled:opacity-40 text-white text-xs font-medium px-3 py-1.5 rounded-md transition"
        >
          Send <Send size={12} />
        </button>
      </div>
    </div>
  );
}
