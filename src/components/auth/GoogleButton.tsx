"use client";

import Script from "next/script";
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { useLibrary } from "@/lib/library/store";
import { THEMES } from "@/lib/themes";

/**
 * Google's own sign-in button (Google Identity Services).
 *
 * With Supabase's redirect flow, Google's account chooser says
 * "continue to <project>.supabase.co". This button signs in on the site
 * itself and hands Google's ID token to Supabase, so Google shows the
 * site and app name instead. Needs NEXT_PUBLIC_GOOGLE_CLIENT_ID; without
 * it the caller's fallback (the redirect button) is shown.
 */

type Gsi = {
  accounts: {
    id: {
      initialize: (o: Record<string, unknown>) => void;
      renderButton: (el: HTMLElement, o: Record<string, unknown>) => void;
    };
  };
};
declare global {
  interface Window { google?: Gsi }
}

export const GOOGLE_CLIENT_ID = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID || "";

async function sha256Hex(text: string) {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return Array.from(new Uint8Array(buf), (b) => b.toString(16).padStart(2, "0")).join("");
}

export function GoogleButton({
  mode,
  onToken,
  fallback,
}: {
  mode: "in" | "up";
  /** Called with Google's ID token and the raw nonce, for Supabase's signInWithIdToken. */
  onToken: (token: string, nonce: string) => void;
  fallback: ReactNode;
}) {
  const box = useRef<HTMLDivElement>(null);
  const tokenCb = useRef(onToken);
  const [failed, setFailed] = useState(false);
  const theme = useLibrary((s) => s.theme);
  const dark = THEMES.find((t) => t.id === theme)?.dark ?? true;

  useEffect(() => {
    tokenCb.current = onToken;
  }, [onToken]);

  const render = useCallback(async () => {
    const g = window.google;
    const el = box.current;
    if (!g || !el || !GOOGLE_CLIENT_ID) return;
    const nonce = crypto.randomUUID() + crypto.randomUUID();
    g.accounts.id.initialize({
      client_id: GOOGLE_CLIENT_ID,
      nonce: await sha256Hex(nonce),
      use_fedcm_for_button: true,
      callback: (r: { credential?: string }) => {
        if (r.credential) tokenCb.current(r.credential, nonce);
      },
    });
    el.replaceChildren();
    g.accounts.id.renderButton(el, {
      type: "standard",
      theme: dark ? "filled_black" : "outline",
      size: "large",
      shape: "pill",
      text: mode === "in" ? "signin_with" : "signup_with",
      logo_alignment: "center",
      width: Math.min(400, Math.max(200, Math.round(el.clientWidth))),
    });
  }, [mode, dark]);

  useEffect(() => {
    void render();
  }, [render]);

  // No client ID, or Google's script was blocked: use the redirect button.
  if (!GOOGLE_CLIENT_ID || failed) return <>{fallback}</>;

  return (
    <>
      <Script src="https://accounts.google.com/gsi/client" strategy="afterInteractive" onReady={() => void render()} onError={() => setFailed(true)} />
      <div ref={box} className="flex min-h-[44px] w-full justify-center" aria-label={mode === "in" ? "Sign in with Google" : "Sign up with Google"} />
    </>
  );
}
