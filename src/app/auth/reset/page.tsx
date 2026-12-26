"use client";

import { useState } from "react";
import { AuthShell, inputCls, primaryBtn } from "@/components/auth/AuthShell";
import { NotConfigured } from "@/components/auth/NotConfigured";
import { authCallback } from "@/lib/app/env";
import { getSupabase } from "@/lib/supabase/client";

export default function ResetPage() {
  const sb = getSupabase();
  const [email, setEmail] = useState("");
  const [state, setState] = useState<"idle" | "busy" | "sent" | string>("idle");
  return (
    <AuthShell title="Reset password" subtitle="We'll email you a link to choose a new password.">
      {!sb ? <NotConfigured /> : state === "sent" ? (
        <p className="rounded-2xl border border-line bg-surface p-6 text-ink">If an account exists for {email}, a reset link is on its way.</p>
      ) : (
        <form className="space-y-3" onSubmit={async (e) => {
          e.preventDefault();
          setState("busy");
          const { error } = await sb.auth.resetPasswordForEmail(email, { redirectTo: authCallback("/auth/update-password") });
          setState(error ? error.message : "sent");
        }}>
          <input className={inputCls} type="email" required placeholder="Email address" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" />
          {state !== "idle" && state !== "busy" && <p role="alert" className="text-sm text-red-700">{state}</p>}
          <button className={primaryBtn} disabled={state === "busy"}>Send reset link</button>
        </form>
      )}
    </AuthShell>
  );
}
