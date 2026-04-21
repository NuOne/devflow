"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, UserPlus } from "lucide-react";
import { ThemeToggle } from "@/components/ThemeToggle";

/**
 * Admin form to provision a new teammate. Posts to /api/users.
 * The API does the admin gate; if the current user isn't admin they'll get
 * a 403 and we surface it inline.
 */
export default function NewUserPage() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<"member" | "admin">("member");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, password, role }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error ?? "Failed to create user");
        setBusy(false);
        return;
      }
      router.push("/users");
      router.refresh();
    } catch (err: any) {
      setError(err?.message ?? "Network error");
      setBusy(false);
    }
  }

  return (
    <div className="px-2 pt-2">
      <div className="bg-surface rounded-3xl shadow-card overflow-hidden h-[calc(100vh-1.25rem)] flex flex-col">
        {/* header */}
        <div className="px-8 pt-6 pb-4 flex items-center justify-between border-b border-default">
          <div className="flex items-center gap-3">
            <Link
              href="/users"
              className="w-9 h-9 rounded-full bg-muted flex items-center justify-center text-subtle hover:text-fg transition"
            >
              <ArrowLeft size={16} />
            </Link>
            <div>
              <h1 className="text-2xl font-semibold tracking-tight text-fg">Add new user</h1>
              <div className="text-sm text-subtle">Create a teammate account they can sign in with.</div>
            </div>
          </div>
          <ThemeToggle />
        </div>

        {/* form */}
        <div className="flex-1 overflow-auto px-8 py-6">
          <form onSubmit={submit} className="max-w-xl bg-muted rounded-2xl p-6 space-y-5">
            <Field label="Full name" placeholder="Jane Cooper" value={name} onChange={setName} required />
            <Field
              label="Email"
              type="email"
              placeholder="jane@devflow.app"
              value={email}
              onChange={setEmail}
              required
            />
            <Field
              label="Temporary password"
              type="password"
              placeholder="At least 6 characters"
              value={password}
              onChange={setPassword}
              required
            />

            {/* Role selector */}
            <div>
              <label className="text-xs font-medium text-muted">Role</label>
              <div className="mt-1.5 grid grid-cols-2 gap-2">
                {(["member", "admin"] as const).map((r) => (
                  <button
                    key={r}
                    type="button"
                    onClick={() => setRole(r)}
                    className={[
                      "px-4 py-3 rounded-xl text-sm font-medium border transition text-left",
                      role === r
                        ? "border-brand-600 bg-brand-50 text-brand-800 shadow-card"
                        : "border-default bg-surface text-muted hover:text-fg",
                    ].join(" ")}
                  >
                    <div className="capitalize">{r}</div>
                    <div className="text-[11px] text-subtle font-normal mt-0.5">
                      {r === "admin"
                        ? "Full access — manage users, billing, projects."
                        : "Standard team member."}
                    </div>
                  </button>
                ))}
              </div>
            </div>

            {error && (
              <div className="text-sm text-red-600 bg-red-50 dark:bg-red-500/10 border border-red-200 dark:border-red-500/30 rounded-lg px-3 py-2">
                {error}
              </div>
            )}

            <div className="flex items-center justify-end gap-3 pt-2">
              <Link href="/users" className="text-sm text-muted hover:text-fg">
                Cancel
              </Link>
              <button
                type="submit"
                disabled={busy}
                className="inline-flex items-center gap-1.5 bg-brand-600 hover:bg-brand-700 text-white text-sm font-medium px-5 py-2.5 rounded-full shadow-card disabled:opacity-50 transition"
              >
                <UserPlus size={14} />
                {busy ? "Creating…" : "Create user"}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}

function Field({
  label,
  type = "text",
  placeholder,
  value,
  onChange,
  required,
}: {
  label: string;
  type?: string;
  placeholder?: string;
  value: string;
  onChange: (v: string) => void;
  required?: boolean;
}) {
  return (
    <div>
      <label className="text-xs font-medium text-muted">{label}</label>
      <input
        type={type}
        placeholder={placeholder}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        required={required}
        className="w-full mt-1.5 px-3.5 py-2.5 bg-surface border border-default rounded-xl text-sm text-fg focus:outline-none focus:ring-2 focus:ring-brand-500/30 focus:border-brand-500 transition"
      />
    </div>
  );
}
