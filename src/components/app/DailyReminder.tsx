"use client";

import { useSyncExternalStore, useState } from "react";
import { Bell } from "lucide-react";
import { useToast } from "@/components/ui/Toast";
import { Knob } from "./ui";
import { reminderTime, setReminder, stopReminder } from "@/lib/app/reminder";

const CHANGED = "bc:reminder-changed";
const subscribe = (run: () => void) => { window.addEventListener(CHANGED, run); return () => window.removeEventListener(CHANGED, run); };
const changed = () => window.dispatchEvent(new Event(CHANGED));

/** Phone app only: a row that turns on a verse each day as a notification, at a time the reader chooses. */
export function DailyReminder() {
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
    <div>
      <button type="button" role="switch" aria-checked={on} disabled={busy} onClick={toggle} className="app-row">
        <Bell className="h-[21px] w-[21px] shrink-0 text-accent" strokeWidth={1.7} aria-hidden />
        <span className="flex-1 text-[1rem] text-ink">Daily verse reminder</span>
        <Knob on={on} />
      </button>
      {on && (
        <label className="app-row pt-0! pl-[3.3rem]! text-[0.95rem] text-muted">
          <span className="flex-1">Every day at</span>
          <input type="time" value={time} onChange={(e) => void set(e.target.value)} className="rounded-xl border border-line bg-bg px-3 py-1.5 text-[1rem] text-ink" />
        </label>
      )}
    </div>
  );
}
