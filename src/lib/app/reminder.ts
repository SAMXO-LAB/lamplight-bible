import { DAILY_VERSES } from "@/content/curated";
import { pickDaily, refHref } from "@/lib/bible/refs";
import { onIphone } from "./env";
import { passages } from "./scripture";

/**
 * The daily verse reminder. The phone shows it by itself, without internet or a server: each time
 * the app opens, the next few weeks are written into the phone's own notifications, each with its
 * verse. Someone who does not open the app for longer than that is left in peace.
 */
const KEY = "bc:reminder";
const DAYS = 28;
const FIRST_ID = 1000;
const CHANNEL = "daily-verse";

// The module and not the plugin itself: a promise would take the plugin for another promise.
const plugin = () => import("@capacitor/local-notifications");

/** The hour and minute, "07:30", or null when it is off. */
export function reminderTime(): string | null {
  try {
    const t = localStorage.getItem(KEY);
    return t && /^\d\d:\d\d$/.test(t) ? t : null;
  } catch {
    return null;
  }
}

/** The next times it falls due, today included if that is still to come. */
export function nextTimes(time: string, now = new Date(), count = DAYS): Date[] {
  const [h, m] = time.split(":").map(Number);
  const first = new Date(now.getFullYear(), now.getMonth(), now.getDate(), h, m).getTime() > now.getTime() ? 0 : 1;
  // made from the calendar day, so that it keeps to the same hour when the clocks change
  return Array.from({ length: count }, (_, i) => new Date(now.getFullYear(), now.getMonth(), now.getDate() + first + i, h, m));
}

async function clear() {
  await (await plugin()).LocalNotifications.cancel({ notifications: Array.from({ length: DAYS }, (_, i) => ({ id: FIRST_ID + i })) });
}

/** Write the coming weeks again. Called when the app opens and when the time changes. */
export async function refreshReminder() {
  const time = reminderTime();
  if (!time) return;
  const { LocalNotifications: phone } = await plugin();
  if ((await phone.checkPermissions()).display !== "granted") return;
  const times = nextTimes(time);
  const refs = times.map((at) => pickDaily(DAILY_VERSES, 0, at));
  const verses = new Map((await passages([...new Set(refs)])).map((p) => [p.ref, p]));
  if (!onIphone()) await phone.createChannel({ id: CHANNEL, name: "Verse of the day", description: "One verse a day, at the time you chose", importance: 3 });
  await clear();
  await phone.schedule({
    notifications: times.flatMap((at, i) => {
      const p = verses.get(refs[i]);
      if (!p) return [];
      return [{
        id: FIRST_ID + i, channelId: CHANNEL, title: p.reference, body: p.text, largeBody: p.text, summaryText: "Verse of the day",
        smallIcon: "ic_notification", iconColor: "#d19a40", schedule: { at, allowWhileIdle: true }, extra: { href: refHref(p.ref) },
        isExactNotification: false, // a few minutes late is fine; exact would send people to a settings screen first
      }];
    }),
  });
}

/** Turn it on for a time. False when notifications are not allowed for the app. */
export async function setReminder(time: string): Promise<boolean> {
  if ((await (await plugin()).LocalNotifications.requestPermissions()).display !== "granted") return false;
  localStorage.setItem(KEY, time);
  await refreshReminder();
  return true;
}

export async function stopReminder() {
  localStorage.removeItem(KEY);
  await clear();
}
