"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Eye, EyeOff } from "lucide-react";
import { AuthShell, inputCls, primaryBtn } from "@/components/auth/AuthShell";
import { NotConfigured } from "@/components/auth/NotConfigured";
import { authCallback, IN_APP } from "@/lib/app/env";
import { useIphone } from "@/lib/app/iphone";
import { getSupabase } from "@/lib/supabase/client";

function SignInForm({ failed }: { failed: boolean }) {
  const sb = getSupabase();
  const router = useRouter();
  const params = useSearchParams();
  const [mode, setMode] = useState<"in" | "up">(params.get("mode") === "up" ? "up" : "in");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);
  // Apple asks for its own sign-in beside Google's. Until that is there, the iPhone app has email only.
  const iphone = useIphone();
  const [show, setShow] = useState(false);
  const [msg, setMsg] = useState<{ kind: "error" | "info"; text: string } | null>(failed ? { kind: "error", text: "That sign-in link did not work. Please try again." } : null);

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
      const { data, error } = await sb.auth.signUp({ email, password, options: { data: { full_name: name }, emailRedirectTo: authCallback("/library") } });
      if (error) setMsg({ kind: "error", text: error.message });
      else if (!data.session) setMsg({ kind: "info", text: "Check your inbox to confirm your email address, then sign in." });
      else router.push("/library");
    }
    setBusy(false);
  };

  const google = async () => {
    setMsg(null);
    // Google does not allow its sign-in page inside an app's own window, so the app opens it in the phone's browser.
    // It comes back through the app's address (components/app/AppShell.tsx).
    const { data, error } = await sb.auth.signInWithOAuth({ provider: "google", options: { redirectTo: authCallback("/library"), skipBrowserRedirect: IN_APP } });
    if (IN_APP && data.url) await (await import("@capacitor/browser")).Browser.open({ url: data.url });
    if (error) setMsg({ kind: "error", text: /provider is not enabled|unsupported provider/i.test(error.message) ? "Google sign-in is not switched on yet. Please use your email address for now." : error.message });
  };
  const switchTo = (m: "in" | "up") => { setMode(m); setMsg(null); };

  return (
    <div className="space-y-6">
      <div role="tablist" aria-label="Sign in or create an account" className="grid grid-cols-2 rounded-full border border-line p-1">
        {(["in", "up"] as const).map((m) => (
          <button key={m} type="button" role="tab" aria-selected={mode === m} onClick={() => switchTo(m)} className="relative rounded-full px-4 py-2.5 text-sm">
            {mode === m && <motion.span layoutId="auth-tab" className="absolute inset-0 rounded-full bg-ink" transition={{ type: "spring", stiffness: 420, damping: 34 }} />}
            <span className={`relative transition-colors ${mode === m ? "text-bg" : "text-muted hover:text-ink"}`}>{m === "in" ? "Sign in" : "Create account"}</span>
          </button>
        ))}
      </div>
      {!iphone && <button type="button" onClick={google} className="flex w-full items-center justify-center gap-3 rounded-full border border-line bg-surface/60 px-6 py-3.5 text-sm font-medium text-ink shadow-sm transition hover:-translate-y-0.5 hover:bg-ink/5 hover:shadow-md active:translate-y-0">
        <svg viewBox="0 0 24 24" className="h-4 w-4" aria-hidden><path fill="#4285F4" d="M22.6 12.2c0-.8-.1-1.6-.2-2.3H12v4.4h5.9a5 5 0 0 1-2.2 3.3v2.7h3.6c2.1-1.9 3.3-4.8 3.3-8.1z"/><path fill="#34A853" d="M12 23c3 0 5.5-1 7.3-2.7l-3.6-2.7c-1 .7-2.2 1.1-3.7 1.1-2.9 0-5.3-1.9-6.2-4.5H2.1v2.8A11 11 0 0 0 12 23z"/><path fill="#FBBC05" d="M5.8 14.2a6.6 6.6 0 0 1 0-4.3V7.1H2.1a11 11 0 0 0 0 9.9l3.7-2.8z"/><path fill="#EA4335" d="M12 5.4c1.6 0 3.1.6 4.2 1.7l3.2-3.2A11 11 0 0 0 2.1 7.1l3.7 2.8C6.7 7.3 9.1 5.4 12 5.4z"/></svg>
        {mode === "in" ? "Sign in with Google" : "Sign up with Google"}
      </button>}
      {!iphone && <div className="flex items-center gap-4 text-xs text-faint"><span className="h-px flex-1 bg-line" />or with email<span className="h-px flex-1 bg-line" /></div>}
      <form onSubmit={submit} className="space-y-3">
        <AnimatePresence initial={false}>
          {mode === "up" && (
            <motion.div key="name" initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }} transition={{ duration: 0.3 }} className="overflow-hidden">
              <input className={inputCls} aria-label="Your name" placeholder="Your name" value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" />
            </motion.div>
          )}
        </AnimatePresence>
        <input className={inputCls} type="email" required aria-label="Email address" placeholder="Email address" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" />
        <div className="relative">
          <input className={`${inputCls} pr-12`} type={show ? "text" : "password"} required minLength={8} aria-label="Password" placeholder="Password (8+ characters)" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete={mode === "in" ? "current-password" : "new-password"} />
          <button type="button" onClick={() => setShow(!show)} aria-label={show ? "Hide password" : "Show password"} className="absolute right-3 top-1/2 grid h-8 w-8 -translate-y-1/2 place-items-center rounded-full text-muted hover:bg-ink/5 hover:text-ink">
            {show ? <EyeOff className="h-4 w-4" strokeWidth={1.6} /> : <Eye className="h-4 w-4" strokeWidth={1.6} />}
          </button>
        </div>
        {msg && <motion.p initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} role="alert" className={`rounded-xl px-3 py-2 text-sm ${msg.kind === "error" ? "bg-red-500/10 text-red-700 dark:text-red-300" : "bg-accent/10 text-ink"}`}>{msg.text}</motion.p>}
        <button type="submit" disabled={busy} className={primaryBtn}>{busy ? "Please wait…" : mode === "in" ? "Sign in" : "Create account"}</button>
      </form>
      <div className="flex items-center justify-between text-sm">
        <button type="button" onClick={() => switchTo(mode === "in" ? "up" : "in")} className="text-ink underline underline-offset-4">
          {mode === "in" ? "New here? Create an account" : "I already have an account"}
        </button>
        {mode === "in" && <Link href="/auth/reset" className="text-muted hover:text-ink">Forgot password?</Link>}
      </div>
      {iphone && mode === "in" && <p className="text-center text-sm text-muted">Joined with Google? Tap “Forgot password?” to choose a password for this app.</p>}
      <p className="text-center text-xs leading-relaxed text-faint">
        By continuing you agree to our <Link href="/terms" className="underline underline-offset-2 hover:text-ink">Terms of Use</Link> and{" "}
        <Link href="/privacy" className="underline underline-offset-2 hover:text-ink">Privacy Policy</Link>.
      </p>
    </div>
  );
}

/** In the app this page can still be open when a sign-in comes back without success; it then starts afresh with the message. */
function SignIn() {
  const error = useSearchParams().get("error");
  return <SignInForm key={error} failed={Boolean(error)} />;
}

export default function SignInPage() {
  return (
    <AuthShell title="Welcome to Bible Comet" subtitle="Sign in or create a free account to keep your reading history. You never need an account to read.">
      <Suspense><SignIn /></Suspense>
    </AuthShell>
  );
}
