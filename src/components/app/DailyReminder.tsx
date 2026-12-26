"use client";

import { useSyncExternalStore, useState } from "react";
import { Bell } from "lucide-react";
import { useToast } from "@/components/ui/Toast";
import { reminderTime, setReminder, stopReminder } from "@/lib/app/reminder";

const CHANGED = "bc:reminder-changed";
const subscribe = (run: () => void) => { window.addEventListener(CHANGED, run); return () => window.removeEventListener(CHANGED, run); };
const changed = () => window.dispatchEvent(new Event(CHANGED));

/** Phone app only: a verse each day as a notification, at a time the reader chooses. */
export function DailyReminder({ className = "" }: { className?: string }) {
  const toast = useToast();
  const time = useSyncExternalStore(subscribe, reminderTime, () => null);
  const [busy, setBusy] = useState(false);
  const on = time !== null;

  const set = async (t: string) => {
    if (!t || busy) return;
    setBusy(true);
    const allowed = await setReminder(t).catch(() => false);
    setBusy(false);
    changed();
    if (!allowed) toast("Allow notifications for Bible Comet in your phone’s settings first");
  };
  const toggle = async () => {
    if (!on) return set("07:00");
    await stopReminder().catch(() => {});
    changed();
  };

  return (
    <section aria-labelledby="reminder-h" className={`rounded-3xl border border-line bg-surface/60 p-6 ${className}`}>
      <div className="flex items-center gap-4">
        <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-accent/15 text-accent"><Bell className="h-5 w-5" strokeWidth={1.6} aria-hidden /></span>
        <div className="min-w-0 flex-1">
          <h2 id="reminder-h" className="font-display text-2xl leading-tight text-ink">Daily verse reminder</h2>
          <p className="mt-0.5 text-sm text-muted">One verse a day as a notification.</p>
        </div>
        <button type="button" role="switch" aria-checked={on} aria-labelledby="reminder-h" disabled={busy} onClick={toggle} className={`relative h-8 w-14 shrink-0 rounded-full transition-colors ${on ? "bg-accent" : "bg-ink/20"}`}>
          <span className={`absolute left-1 top-1 h-6 w-6 rounded-full bg-bg shadow transition-transform ${on ? "translate-x-6" : ""}`} />
        </button>
      </div>
      {on && (
        <label className="mt-5 flex items-center justify-between gap-4 border-t border-line pt-4 text-ink">
          Every day at
          <input type="time" value={time} onChange={(e) => void set(e.target.value)} className="rounded-xl border border-line bg-raised px-3 py-2 text-lg text-ink" />
        </label>
      )}
    </section>
  );
}
