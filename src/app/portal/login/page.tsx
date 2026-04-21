"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Mail } from "lucide-react";

export default function PortalLogin() {
  const router = useRouter();
  const [email, setEmail] = useState("jane@acme.com");
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState("");

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");
    const res = await fetch("/api/portal/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email }),
    });
    setLoading(false);
    if (!res.ok) {
      const j = await res.json().catch(() => ({}));
      setError(j.error || "Couldn't sign you in");
      return;
    }
    setSent(true);
    // In demo mode the API signs in immediately — redirect.
    setTimeout(() => router.push("/portal"), 400);
  }

  return (
    <div className="max-w-md mx-auto pt-10">
      <div className="bg-surface border border-default rounded-xl p-6 shadow-card">
        <div className="w-10 h-10 rounded-lg bg-accent-soft text-accent flex items-center justify-center mb-4">
          <Mail size={18} />
        </div>
        <h1 className="text-xl font-semibold tracking-tight text-fg">Access your support tickets</h1>
        <p className="text-sm text-muted mt-1">Enter your email — we'll send you a secure link.</p>

        <form onSubmit={submit} className="mt-5 space-y-3">
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@company.com"
            required
            className="w-full px-3 py-2.5 bg-surface border border-default rounded-lg text-sm text-fg focus:outline-none focus:ring-2 focus:ring-brand-500/40 focus:border-brand-500"
          />
          {error && <div className="text-sm text-red-500">{error}</div>}
          <button
            type="submit"
            disabled={loading || sent}
            className="w-full bg-brand-600 hover:bg-brand-700 text-white py-2.5 rounded-lg text-sm font-medium transition disabled:opacity-50"
          >
            {sent ? "Signing in…" : loading ? "Sending…" : "Continue"}
          </button>
        </form>

        <div className="mt-6 p-3 bg-muted rounded-lg text-xs text-muted">
          <div className="font-medium text-fg mb-1">Demo accounts:</div>
          • jane@acme.com<br />
          • tom@globex.io
        </div>
      </div>
    </div>
  );
}
