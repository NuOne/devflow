"use client";
import { useEffect, useRef, useState } from "react";
import { format, isToday, isYesterday } from "date-fns";
import { cn } from "@/lib/cn";
import { Hash, Send, Smile } from "lucide-react";

type Channel = { id: string; name: string; type: string };
type User = { id: string; name: string };
type Message = { id: string; content: string; userId: string; createdAt: string; user?: { name: string } };

export function Chat({ channels, me }: { channels: Channel[]; me: User | null }) {
  const [active, setActive] = useState(channels[0]?.id);
  const [messages, setMessages] = useState<Message[]>([]);
  const [text, setText] = useState("");
  const scrollRef = useRef<HTMLDivElement>(null);

  async function loadMessages() {
    if (!active) return;
    const res = await fetch(`/api/messages?channelId=${active}`);
    setMessages(await res.json());
  }

  useEffect(() => {
    loadMessages();
    const id = setInterval(loadMessages, 2000);
    return () => clearInterval(id);
  }, [active]);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [messages]);

  async function send() {
    if (!text.trim() || !active || !me) return;
    const content = text;
    setText("");
    await fetch(`/api/messages`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ channelId: active, content }),
    });
    loadMessages();
  }

  const activeChannel = channels.find((c) => c.id === active);

  return (
    <div className="flex h-screen">
      {/* Channel list */}
      <div className="w-64 border-r border-default bg-surface flex flex-col">
        <div className="p-4 border-b border-default">
          <div className="text-xs font-semibold uppercase tracking-wider text-subtle mb-1">Workspace</div>
          <div className="text-sm font-semibold text-fg">DevFlow HQ</div>
        </div>
        <div className="flex-1 overflow-auto p-2">
          <div className="px-2 py-1 text-[10px] font-semibold uppercase tracking-wider text-subtle">Channels</div>
          <div className="space-y-0.5 mt-1">
            {channels.map((c) => (
              <button
                key={c.id}
                onClick={() => setActive(c.id)}
                className={cn(
                  "w-full text-left px-2 py-1.5 rounded-md text-sm flex items-center gap-2 transition",
                  active === c.id
                    ? "bg-accent-soft text-accent font-medium"
                    : "text-muted hover:text-fg hover:bg-surface-hover"
                )}
              >
                <Hash size={13} className="shrink-0" />
                <span className="truncate">{c.name}</span>
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Conversation */}
      <div className="flex-1 flex flex-col bg-muted">
        <div className="px-6 py-3.5 border-b border-default bg-surface/80 backdrop-blur flex items-center gap-2">
          <Hash size={16} className="text-subtle" />
          <div className="font-semibold text-fg">{activeChannel?.name}</div>
          <div className="text-xs text-subtle ml-2">· {messages.length} messages</div>
        </div>

        <div ref={scrollRef} className="flex-1 overflow-auto px-6 py-4">
          {messages.map((m, i) => {
            const prev = messages[i - 1];
            const samePrev = prev && prev.userId === m.userId &&
              new Date(m.createdAt).getTime() - new Date(prev.createdAt).getTime() < 5 * 60 * 1000;
            return (
              <div key={m.id} className={cn("flex gap-3 group", samePrev ? "mt-0.5" : "mt-4")}>
                <div className="w-9 shrink-0">
                  {!samePrev && (
                    <div className="w-9 h-9 rounded-full bg-gradient-to-br from-brand-400 to-brand-600 text-white flex items-center justify-center text-sm font-semibold ring-2 ring-surface">
                      {m.user?.name?.[0] || "?"}
                    </div>
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  {!samePrev && (
                    <div className="flex items-baseline gap-2">
                      <span className="font-semibold text-sm text-fg">{m.user?.name}</span>
                      <span className="text-[11px] text-subtle">{formatTime(m.createdAt)}</span>
                    </div>
                  )}
                  <div className="text-sm text-fg leading-relaxed">{m.content}</div>
                </div>
              </div>
            );
          })}
        </div>

        <div className="px-6 pb-6 pt-2">
          <div className="bg-surface border border-default rounded-xl shadow-card focus-within:ring-2 focus-within:ring-brand-500/30 focus-within:border-brand-500 transition">
            <textarea
              value={text}
              onChange={(e) => setText(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  send();
                }
              }}
              rows={1}
              placeholder={`Message #${activeChannel?.name}`}
              className="w-full resize-none px-4 pt-3 pb-2 bg-transparent text-sm text-fg placeholder:text-subtle focus:outline-none"
            />
            <div className="flex items-center justify-between px-3 py-2 border-t border-default">
              <button className="p-1.5 text-subtle hover:text-fg hover:bg-surface-hover rounded">
                <Smile size={15} />
              </button>
              <button
                onClick={send}
                disabled={!text.trim()}
                className="flex items-center gap-1.5 bg-brand-600 hover:bg-brand-700 disabled:opacity-40 disabled:cursor-not-allowed text-white text-xs font-medium px-3 py-1.5 rounded-md transition"
              >
                Send <Send size={12} />
              </button>
            </div>
          </div>
          <div className="text-[11px] text-subtle mt-1.5 px-1">
            <kbd className="px-1 py-px bg-surface border border-default rounded">Enter</kbd> to send ·{" "}
            <kbd className="px-1 py-px bg-surface border border-default rounded">Shift</kbd>+
            <kbd className="px-1 py-px bg-surface border border-default rounded">Enter</kbd> for new line
          </div>
        </div>
      </div>
    </div>
  );
}

function formatTime(d: string) {
  const date = new Date(d);
  if (isToday(date)) return `Today at ${format(date, "HH:mm")}`;
  if (isYesterday(date)) return `Yesterday at ${format(date, "HH:mm")}`;
  return format(date, "MMM d, HH:mm");
}
