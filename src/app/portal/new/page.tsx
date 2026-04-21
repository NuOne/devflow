"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ChevronLeft } from "lucide-react";

export default function NewTicket() {
  const router = useRouter();
  const [subject, setSubject] = useState("");
  const [description, setDescription] = useState("");
  const [priority, setPriority] = useState("medium");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setError("");
    const res = await fetch("/api/portal/tickets", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ subject, description, priority }),
    });
    if (!res.ok) {
      setError("Couldn't submit ticket");
      setSubmitting(false);
      return;
    }
    const { id } = await res.json();
    router.push(`/portal/${id}`);
  }

  return (
    <div className="max-w-2xl">
      <Link href="/portal" className="text-sm text-muted hover:text-fg flex items-center gap-1 mb-4">
        <ChevronLeft size={14} /> Back
      </Link>
      <h1 className="text-2xl font-semibold tracking-tight text-fg">New ticket</h1>
      <p className="text-sm text-muted mt-0.5">Tell us what's happening — we typically reply within a few hours.</p>

      <form onSubmit={submit} className="mt-6 bg-surface border border-default rounded-xl p-5 shadow-card space-y-4">
        <div>
          <label className="text-xs font-medium text-muted">Subject</label>
          <input
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            required
            placeholder="Short summary"
            className="w-full mt-1.5 px-3 py-2.5 bg-surface border border-default rounded-lg text-sm text-fg focus:outline-none focus:ring-2 focus:ring-brand-500/40 focus:border-brand-500"
          />
        </div>
        <div>
          <label className="text-xs font-medium text-muted">Description</label>
          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            required
            rows={6}
            placeholder="Include steps to reproduce, error messages, etc."
            className="w-full mt-1.5 px-3 py-2.5 bg-surface border border-default rounded-lg text-sm text-fg focus:outline-none focus:ring-2 focus:ring-brand-500/40 focus:border-brand-500 resize-none"
          />
        </div>
        <div>
          <label className="text-xs font-medium text-muted">Priority</label>
          <select
            value={priority}
            onChange={(e) => setPriority(e.target.value)}
            className="w-full mt-1.5 px-3 py-2.5 bg-surface border border-default rounded-lg text-sm text-fg"
          >
            <option value="low">Low</option>
            <option value="medium">Medium</option>
            <option value="high">High</option>
            <option value="urgent">Urgent</option>
          </select>
        </div>
        {error && <div className="text-sm text-red-500">{error}</div>}
        <button
          type="submit"
          disabled={submitting}
          className="w-full bg-brand-600 hover:bg-brand-700 text-white py-2.5 rounded-lg text-sm font-medium transition disabled:opacity-50"
        >
          {submitting ? "Submitting…" : "Submit ticket"}
        </button>
      </form>
    </div>
  );
}
