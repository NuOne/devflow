"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Send } from "lucide-react";

export function PortalReply({ ticketId }: { ticketId: string }) {
  const router = useRouter();
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);

  async function send() {
    if (!text.trim()) return;
    setSending(true);
    await fetch(`/api/portal/tickets/${ticketId}/messages`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ content: text }),
    });
    setText("");
    setSending(false);
    router.refresh();
  }

  return (
    <div className="bg-surface border border-default rounded-xl p-3 shadow-card focus-within:ring-2 focus-within:ring-brand-500/30">
      <textarea
        value={text}
        onChange={(e) => setText(e.target.value)}
        placeholder="Add a reply…"
        rows={3}
        className="w-full bg-transparent text-sm text-fg placeholder:text-subtle focus:outline-none resize-none"
      />
      <div className="flex items-center justify-end pt-2 border-t border-default">
        <button
          onClick={send}
          disabled={!text.trim() || sending}
          className="flex items-center gap-1.5 bg-brand-600 hover:bg-brand-700 disabled:opacity-40 text-white text-xs font-medium px-3 py-1.5 rounded-md transition"
        >
          Send reply <Send size={12} />
        </button>
      </div>
    </div>
  );
}
