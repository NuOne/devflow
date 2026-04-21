"use client";
import { useState } from "react";
import { signIn } from "next-auth/react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Github, Zap } from "lucide-react";

export default function RegisterPage() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");
    const res = await fetch("/api/auth/register", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, email, password }),
    });
    if (!res.ok) {
      const j = await res.json().catch(() => ({}));
      setError(j.error || "Registration failed");
      setLoading(false);
      return;
    }
    await signIn("credentials", { email, password, redirect: false });
    // Force the root layout to re-fetch the session so the sidebar appears.
    router.push("/");
    router.refresh();
  }

  return (
    <div className="min-h-screen flex bg-muted">
      <div className="hidden lg:flex flex-1 relative overflow-hidden bg-gradient-to-br from-brand-600 via-brand-500 to-brand-700 text-white p-12 flex-col justify-between">
        <div className="flex items-center gap-2">
          <div className="w-9 h-9 rounded-lg bg-white/10 backdrop-blur flex items-center justify-center">
            <Zap size={18} strokeWidth={2.5} />
          </div>
          <span className="font-semibold tracking-tight">DevFlow</span>
        </div>
        <div className="relative z-10 max-w-md">
          <h1 className="text-4xl font-semibold tracking-tight leading-tight mb-4">
            Start shipping faster, together.
          </h1>
          <p className="text-white/80 text-base leading-relaxed">
            Free for up to 3 users. No credit card required.
          </p>
        </div>
        <div className="text-xs text-white/60">© {new Date().getFullYear()} DevFlow</div>
        <div className="absolute top-1/2 right-0 translate-x-1/3 -translate-y-1/2 w-[500px] h-[500px] rounded-full bg-white/10 blur-3xl" />
      </div>

      <div className="flex-1 flex items-center justify-center p-6">
        <div className="w-full max-w-sm">
          <div className="lg:hidden flex items-center gap-2 mb-8">
            <div className="w-8 h-8 rounded-lg bg-brand-500 flex items-center justify-center text-white">
              <Zap size={16} strokeWidth={2.5} />
            </div>
            <span className="font-semibold text-fg">DevFlow</span>
          </div>

          <h2 className="text-2xl font-semibold tracking-tight text-fg">Create your account</h2>
          <p className="text-sm text-muted mt-1">Join your team in under a minute</p>

          <button
            type="button"
            onClick={() => signIn("github", { callbackUrl: "/" })}
            className="mt-8 w-full flex items-center justify-center gap-2 bg-surface border border-default text-fg py-2.5 rounded-lg text-sm font-medium hover:bg-surface-hover transition shadow-card"
          >
            <Github size={16} /> Sign up with GitHub
          </button>

          <div className="my-6 flex items-center gap-3 text-xs text-subtle">
            <div className="flex-1 h-px bg-[hsl(var(--border))]" />
            OR WITH EMAIL
            <div className="flex-1 h-px bg-[hsl(var(--border))]" />
          </div>

          <form onSubmit={submit} className="space-y-4">
            <Field label="Name" type="text" value={name} onChange={setName} />
            <Field label="Email" type="email" value={email} onChange={setEmail} />
            <Field label="Password" type="password" value={password} onChange={setPassword} />
            {error && <div className="text-sm text-red-500">{error}</div>}
            <button
              type="submit"
              disabled={loading}
              className="w-full bg-brand-600 hover:bg-brand-700 text-white py-2.5 rounded-lg text-sm font-medium transition disabled:opacity-50"
            >
              {loading ? "Creating…" : "Create account"}
            </button>
          </form>

          <div className="mt-6 text-center text-sm text-muted">
            Already have an account?{" "}
            <Link href="/login" className="text-accent font-medium hover:underline">
              Sign in
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}

function Field({
  label,
  type,
  value,
  onChange,
}: {
  label: string;
  type: string;
  value: string;
  onChange: (v: string) => void;
}) {
  return (
    <div>
      <label className="text-xs font-medium text-muted">{label}</label>
      <input
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        required
        minLength={type === "password" ? 6 : undefined}
        className="w-full mt-1.5 px-3 py-2.5 bg-surface border border-default rounded-lg text-sm text-fg focus:outline-none focus:ring-2 focus:ring-brand-500/40 focus:border-brand-500 transition"
      />
    </div>
  );
}
