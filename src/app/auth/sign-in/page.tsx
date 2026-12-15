"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { AuthShell, inputCls, primaryBtn } from "@/components/auth/AuthShell";
import { NotConfigured } from "@/components/auth/NotConfigured";
import { getSupabase } from "@/lib/supabase/client";

function SignInForm() {
  const sb = getSupabase();
  const router = useRouter();
  const params = useSearchParams();
  const [mode, setMode] = useState<"in" | "up">(params.get("mode") === "up" ? "up" : "in");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ kind: "error" | "info"; text: string } | null>(params.get("error") ? { kind: "error", text: "That sign-in link did not work. Please try again." } : null);

  if (!sb) return <NotConfigured />;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setMsg(null);
    if (mode === "in") {
      const { error } = await sb.auth.signInWithPassword({ email, password });
      if (error) setMsg({ kind: "error", text: error.message });
      else router.push("/library");
    } else {
      const { data, error } = await sb.auth.signUp({ email, password, options: { data: { full_name: name }, emailRedirectTo: `${location.origin}/auth/callback?next=/library` } });
      if (error) setMsg({ kind: "error", text: error.message });
      else if (!data.session) setMsg({ kind: "info", text: "Check your inbox to confirm your email address, then sign in." });
      else router.push("/library");
    }
    setBusy(false);
  };

  const google = async () => {
    const { error } = await sb.auth.signInWithOAuth({ provider: "google", options: { redirectTo: `${location.origin}/auth/callback?next=/library` } });
    if (error) setMsg({ kind: "error", text: error.message });
  };

  return (
    <div className="space-y-6">
      <button type="button" onClick={google} className="flex w-full items-center justify-center gap-3 rounded-full border border-line px-6 py-3.5 text-sm text-ink transition hover:bg-ink/5">
        <svg viewBox="0 0 24 24" className="h-4 w-4" aria-hidden><path fill="#4285F4" d="M22.6 12.2c0-.8-.1-1.6-.2-2.3H12v4.4h5.9a5 5 0 0 1-2.2 3.3v2.7h3.6c2.1-1.9 3.3-4.8 3.3-8.1z"/><path fill="#34A853" d="M12 23c3 0 5.5-1 7.3-2.7l-3.6-2.7c-1 .7-2.2 1.1-3.7 1.1-2.9 0-5.3-1.9-6.2-4.5H2.1v2.8A11 11 0 0 0 12 23z"/><path fill="#FBBC05" d="M5.8 14.2a6.6 6.6 0 0 1 0-4.3V7.1H2.1a11 11 0 0 0 0 9.9l3.7-2.8z"/><path fill="#EA4335" d="M12 5.4c1.6 0 3.1.6 4.2 1.7l3.2-3.2A11 11 0 0 0 2.1 7.1l3.7 2.8C6.7 7.3 9.1 5.4 12 5.4z"/></svg>
        Continue with Google
      </button>
      <div className="flex items-center gap-4 text-xs text-faint"><span className="h-px flex-1 bg-line" />or with email<span className="h-px flex-1 bg-line" /></div>
      <form onSubmit={submit} className="space-y-3">
        {mode === "up" && <input className={inputCls} placeholder="Your name" value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" />}
        <input className={inputCls} type="email" required placeholder="Email address" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" />
        <input className={inputCls} type="password" required minLength={8} placeholder="Password (8+ characters)" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete={mode === "in" ? "current-password" : "new-password"} />
        {msg && <p role="alert" className={`text-sm ${msg.kind === "error" ? "text-red-700 dark:text-red-300" : "text-ink"}`}>{msg.text}</p>}
        <button type="submit" disabled={busy} className={primaryBtn}>{busy ? "Please wait…" : mode === "in" ? "Sign in" : "Create account"}</button>
      </form>
      <div className="flex items-center justify-between text-sm">
        <button type="button" onClick={() => { setMode(mode === "in" ? "up" : "in"); setMsg(null); }} className="text-ink underline underline-offset-4">
          {mode === "in" ? "Create an account" : "I already have an account"}
        </button>
        <Link href="/auth/reset" className="text-muted hover:text-ink">Forgot password?</Link>
      </div>
    </div>
  );
}

export default function SignInPage() {
  return (
    <AuthShell title="Welcome" subtitle="Sign in to sync your library and reading journey across devices. The Bible is always free to read without an account.">
      <Suspense><SignInForm /></Suspense>
    </AuthShell>
  );
}
