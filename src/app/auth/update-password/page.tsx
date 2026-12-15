"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { AuthShell, inputCls, primaryBtn } from "@/components/auth/AuthShell";
import { NotConfigured } from "@/components/auth/NotConfigured";
import { getSupabase } from "@/lib/supabase/client";

export default function UpdatePasswordPage() {
  const sb = getSupabase();
  const router = useRouter();
  const [pw, setPw] = useState("");
  const [err, setErr] = useState("");
  return (
    <AuthShell title="Choose a new password" subtitle="Use at least eight characters.">
      {!sb ? <NotConfigured /> : (
        <form className="space-y-3" onSubmit={async (e) => {
          e.preventDefault();
          const { error } = await sb.auth.updateUser({ password: pw });
          if (error) setErr(error.message);
          else router.push("/library");
        }}>
          <input className={inputCls} type="password" minLength={8} required placeholder="New password" value={pw} onChange={(e) => setPw(e.target.value)} autoComplete="new-password" />
          {err && <p role="alert" className="text-sm text-red-700">{err}</p>}
          <button className={primaryBtn}>Update password</button>
        </form>
      )}
    </AuthShell>
  );
}
