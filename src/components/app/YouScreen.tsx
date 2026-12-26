"use client";

import { BookOpenCheck, Bookmark, CircleHelp, Info, Languages, LogOut, Palette, ShieldCheck, Type, UserRound } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { useJourney } from "@/components/home/ReadingJourney";
import { useAuth } from "@/components/providers/AppProviders";
import { ReaderSettings } from "@/components/reader/ReaderSettings";
import { Sheet } from "@/components/ui/Sheet";
import { ThemeSwatches } from "@/components/ui/ThemePicker";
import { live, useLibrary } from "@/lib/library/store";
import { THEMES } from "@/lib/themes";
import { UpdateRow } from "./AppUpdate";
import { DailyReminder } from "./DailyReminder";
import { VersionSheet, useVersionName } from "./VersionSheet";
import { Group, Row } from "./ui";

const SYNC = { synced: "Saved to your account", syncing: "Saving…", error: "Will save when you are online", local: "" };

/** Phone app only: the account, what has been kept, and every setting. */
export function YouScreen() {
  const { user, configured, sync, signOut } = useAuth();
  const j = useJourney();
  const kept = useLibrary((s) => live(s.highlights).length + live(s.notes).length + live(s.bookmarks).length);
  const theme = useLibrary((s) => THEMES.find((t) => t.id === s.theme)?.name);
  const version = useVersionName();
  const [sheet, setSheet] = useState<null | "theme" | "text" | "version">(null);
  const close = () => setSheet(null);
  const name = (user?.user_metadata?.full_name as string | undefined) || user?.email;
  const who = (
    <>
      <span className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-accent text-lg font-semibold text-accent-ink">{name ? name[0].toUpperCase() : <UserRound className="h-6 w-6" aria-hidden />}</span>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-[1.05rem] font-semibold text-ink">{name ?? "Sign in"}</span>
        <span className="block truncate text-[0.85rem] text-muted">{user ? SYNC[sync] : "Keep your notes on all your devices"}</span>
      </span>
    </>
  );
  return (
    <div className="app-page">
      {user ? <div className="app-card app-row mt-1 min-h-20">{who}</div> : configured && <Link href="/auth/sign-in" className="app-card app-row mt-1 min-h-20">{who}</Link>}

      <dl className="app-card mt-4 grid grid-cols-3 divide-x divide-line py-4 text-center">
        {[[j.done, "Chapters read"], [j.streak, "Days in a row"], [kept, "Verses kept"]].map(([n, l]) => (
          <div key={l} className="flex flex-col-reverse"><dt className="mt-0.5 text-[0.78rem] text-muted">{l}</dt><dd className="text-[1.5rem] font-semibold tabular-nums leading-none text-ink">{n}</dd></div>
        ))}
      </dl>

      <Group>
        <Row icon={Bookmark} href="/library" label="Saved" note="Highlights, notes, bookmarks" />
        <Row icon={BookOpenCheck} href="/plans" label="Reading plans" />
      </Group>
      <Group title="Settings">
        <Row icon={Palette} label="Theme" value={theme} onClick={() => setSheet("theme")} />
        <Row icon={Languages} label="Bible" value={version} onClick={() => setSheet("version")} />
        <Row icon={Type} label="Text" onClick={() => setSheet("text")} />
        <DailyReminder />
      </Group>
      <Group>
        <Row icon={CircleHelp} href="/help" label="How to use" />
        <UpdateRow />
        <Row icon={Info} href="/about" label="About" />
        <Row icon={ShieldCheck} href="/privacy" label="Privacy" />
        {user && <Row icon={LogOut} label="Sign out" onClick={signOut} plain />}
      </Group>

      <Sheet open={sheet === "theme"} onClose={close} title="Theme"><div className="pt-1"><ThemeSwatches /></div></Sheet>
      <Sheet open={sheet === "text"} onClose={close} title="Text"><ReaderSettings /></Sheet>
      <VersionSheet open={sheet === "version"} onClose={close} />
    </div>
  );
}
