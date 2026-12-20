"use client";

import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import type { Session, User } from "@supabase/supabase-js";
import { getSupabase } from "@/lib/supabase/client";
import { getState, subscribe } from "@/lib/library/store";
import { initialSync, startLiveSync } from "@/lib/library/sync";
import { ToastProvider } from "@/components/ui/Toast";
import { BookOpenerProvider } from "@/components/bible/BookOpener";
import { THEME_BG } from "@/lib/theme-colors";

type SyncState = "local" | "syncing" | "synced" | "error";
interface AuthCtx {
  user: User | null;
  ready: boolean;
  configured: boolean;
  sync: SyncState;
  signOut: () => Promise<void>;
}
const Ctx = createContext<AuthCtx>({ user: null, ready: false, configured: false, sync: "local", signOut: async () => {} });
export const useAuth = () => useContext(Ctx);

function ThemeController() {
  useEffect(() => {
    const apply = () => {
      const { theme, reader } = getState();
      const root = document.documentElement;
      if (root.dataset.theme !== theme) root.dataset.theme = theme;
      root.dataset.hl = reader.highlightStyle;
      // Browser and installed-app status bar follow the page colour.
      const bar = THEME_BG[theme];
      document.querySelectorAll<HTMLMetaElement>('meta[name="theme-color"]').forEach((m) => {
        if (bar && m.content !== bar) m.content = bar;
      });
    };
    apply();
    return subscribe(apply);
  }, []);
  return null;
}

export function AppProviders({ children }: { children: ReactNode }) {
  const sb = getSupabase();
  const [session, setSession] = useState<Session | null>(null);
  const [ready, setReady] = useState(!sb);
  const [sync, setSync] = useState<SyncState>("local");

  useEffect(() => {
    if (!sb) return;
    sb.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setReady(true);
    });
    const { data } = sb.auth.onAuthStateChange((_e, s) => setSession(s));
    return () => data.subscription.unsubscribe();
  }, [sb]);

  const userId = session?.user.id;
  useEffect(() => {
    if (!sb || !userId) {
      setSync("local");
      return;
    }
    let stop: (() => void) | undefined;
    let cancelled = false;
    setSync("syncing");
    initialSync(sb, userId)
      .then(() => {
        if (cancelled) return;
        setSync("synced");
        stop = startLiveSync(sb, userId, (e) => {
          console.error("[sync]", e);
          setSync("error");
        });
      })
      .catch((e) => {
        console.error("[sync]", e);
        if (!cancelled) setSync("error");
      });
    return () => {
      cancelled = true;
      stop?.();
    };
  }, [sb, userId]);

  const value: AuthCtx = {
    user: session?.user ?? null,
    ready,
    configured: Boolean(sb),
    sync,
    signOut: async () => {
      await sb?.auth.signOut();
    },
  };

  return (
    <Ctx.Provider value={value}>
      <ToastProvider>
        <ThemeController />
        <BookOpenerProvider>{children}</BookOpenerProvider>
      </ToastProvider>
    </Ctx.Provider>
  );
}
