"use client";
import { useState } from "react";
import { signIn } from "next-auth/react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { Github, Zap } from "lucide-react";

export default function LoginPage() {
  const router = useRouter();
  const params = useSearchParams();
  const callbackUrl = params.get("callbackUrl") || "/";
  const [email, setEmail] = useState("alice@devflow.app");
  const [password, setPassword] = useState("password123");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");
    const res = await signIn("credentials", { email, password, redirect: false });
    setLoading(false);
    if (res?.error) {
      setError("Invalid email or password");
      return;
    }
    // The root layout reads the session server-side via `await auth()` and
    // shows the sidebar based on it. A soft `router.push` reuses the cached
    // layout (rendered while unauthenticated → no sidebar). `router.refresh()`
    // forces the layout to re-render with the now-valid session cookie.
    router.push(callbackUrl);
    router.refresh();
  }

  return (
    <div className="min-h-screen flex bg-muted">
      {/* Left side — branding */}
      <div className="hidden lg:flex flex-1 relative overflow-hidden bg-gradient-to-br from-brand-600 via-brand-500 to-brand-700 text-white p-12 flex-col justify-between">
        <div className="flex items-center gap-2">
          <div className="w-9 h-9 rounded-lg bg-white/10 backdrop-blur flex items-center justify-center">
            <Zap size={18} strokeWidth={2.5} />
          </div>
          <span className="font-semibold tracking-tight">DevFlow</span>
        </div>
        <div className="relative z-10 max-w-md">
          <h1 className="text-4xl font-semibold tracking-tight leading-tight mb-4">
            The only tool your dev team needs to open in the morning.
          </h1>
          <p className="text-white/80 text-base leading-relaxed">
            Board, timeline, calendar, chat, and CI/CD pipelines across AWS, Azure, and Bitbucket — unified.
          </p>
          <div className="mt-10 grid grid-cols-2 gap-3 text-sm">
            {["Kanban board", "Gantt timeline", "Team chat", "Release tracking"].map((f) => (
              <div key={f} className="flex items-center gap-2">
                <div className="w-1.5 h-1.5 rounded-full bg-white/70" />
                {f}
              </div>
            ))}
          </div>
        </div>
        <div className="text-xs text-white/60">© {new Date().getFullYear()} DevFlow · All rights reserved</div>
        {/* decorative */}
        <div className="absolute top-1/2 right-0 translate-x-1/3 -translate-y-1/2 w-[500px] h-[500px] rounded-full bg-white/10 blur-3xl" />
      </div>

      {/* Right side — form */}
      <div className="flex-1 flex items-center justify-center p-6">
        <div className="w-full max-w-sm">
          <div className="lg:hidden flex items-center gap-2 mb-8">
            <div className="w-8 h-8 rounded-lg bg-brand-500 flex items-center justify-center text-white">
              <Zap size={16} strokeWidth={2.5} />
            </div>
            <span className="font-semibold text-fg">DevFlow</span>
          </div>

          <h2 className="text-2xl font-semibold tracking-tight text-fg">Welcome back</h2>
          <p className="text-sm text-muted mt-1">Sign in to continue to your workspace</p>

          <button
            type="button"
            onClick={() => signIn("github", { callbackUrl })}
            className="mt-8 w-full flex items-center justify-center gap-2 bg-surface border border-default text-fg py-2.5 rounded-lg text-sm font-medium hover:bg-surface-hover transition shadow-card"
          >
            <Github size={16} /> Continue with GitHub
          </button>

          <div className="my-6 flex items-center gap-3 text-xs text-subtle">
            <div className="flex-1 h-px bg-[hsl(var(--border))]" />
            OR CONTINUE WITH EMAIL
            <div className="flex-1 h-px bg-[hsl(var(--border))]" />
          </div>

          <form onSubmit={submit} className="space-y-4">
            <Field label="Email" type="email" value={email} onChange={setEmail} />
            <Field label="Password" type="password" value={password} onChange={setPassword} />
            {error && <div className="text-sm text-red-500">{error}</div>}
            <button
              type="submit"
              disabled={loading}
              className="w-full bg-brand-600 hover:bg-brand-700 text-white py-2.5 rounded-lg text-sm font-medium transition disabled:opacity-50"
            >
              {loading ? "Signing in…" : "Sign in"}
            </button>
          </form>

          <div className="mt-6 text-center text-sm text-muted">
            New to DevFlow?{" "}
            <Link href="/register" className="text-accent font-medium hover:underline">
              Create an account
            </Link>
          </div>

          <div className="mt-10 p-3 bg-surface border border-default rounded-lg text-xs text-muted">
            <span className="font-medium text-fg">Demo:</span> alice@devflow.app · password123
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
        className="w-full mt-1.5 px-3 py-2.5 bg-surface border border-default rounded-lg text-sm text-fg focus:outline-none focus:ring-2 focus:ring-brand-500/40 focus:border-brand-500 transition"
      />
    </div>
  );
}
