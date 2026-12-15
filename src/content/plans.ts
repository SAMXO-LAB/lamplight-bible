import { BOOKS } from "@/lib/bible/books";

export interface ReadingPlan {
  id: string;
  title: string;
  length: "7 days" | "30 days" | "90 days" | "1 year";
  description: string;
  /** days[i] = chapter ids for day i+1 */
  days: string[][];
}

const chaptersOf = (ids: string[]) => BOOKS.filter((b) => ids.includes(b.id)).flatMap((b) => Array.from({ length: b.chapters }, (_, i) => `${b.id}.${i + 1}`));
const all = (t: "OT" | "NT") => BOOKS.filter((b) => b.testament === t).flatMap((b) => Array.from({ length: b.chapters }, (_, i) => `${b.id}.${i + 1}`));

/** Split a list into n nearly equal consecutive parts. */
function split(list: string[], n: number): string[][] {
  return Array.from({ length: n }, (_, i) => list.slice(Math.round((i * list.length) / n), Math.round(((i + 1) * list.length) / n)));
}

export const PLANS: ReadingPlan[] = [
  {
    id: "7-psalms-of-peace", title: "Psalms of Peace", length: "7 days",
    description: "A week in the Psalms that steady the heart: the Shepherd, the refuge, the keeper who never sleeps.",
    days: [["PSA.23"], ["PSA.46"], ["PSA.91"], ["PSA.121"], ["PSA.27"], ["PSA.139"], ["PSA.103"]],
  },
  {
    id: "7-life-of-jesus", title: "The Life of Jesus in Seven Days", length: "7 days",
    description: "From the manger to the empty tomb and the coming of the Spirit.",
    days: [["LUK.2"], ["MAT.5"], ["MRK.4"], ["JHN.11"], ["JHN.19"], ["JHN.20"], ["ACT.2"]],
  },
  {
    id: "30-gospels", title: "The Four Gospels", length: "30 days",
    description: "Matthew, Mark, Luke and John: the whole life and teaching of Jesus in a month (about three chapters a day).",
    days: split(chaptersOf(["MAT", "MRK", "LUK", "JHN"]), 30),
  },
  {
    id: "31-proverbs", title: "A Month of Proverbs", length: "30 days",
    description: "One chapter of wisdom each day (a 31st chapter is added on the last day).",
    days: [...split(chaptersOf(["PRO"]).slice(0, 29), 29), ["PRO.30", "PRO.31"]],
  },
  {
    id: "90-new-testament", title: "The New Testament in 90 Days", length: "90 days",
    description: "All 260 chapters of the New Testament, about three a day.",
    days: split(all("NT"), 90),
  },
  {
    id: "90-whole-bible", title: "The Whole Bible in 90 Days", length: "90 days",
    description: "An ambitious journey through all 1,189 chapters, about thirteen a day.",
    days: split([...all("OT"), ...all("NT")], 90),
  },
  {
    id: "one-year", title: "The Bible in a Year", length: "1 year",
    description: "Every chapter in 365 days, reading the Old and New Testaments side by side.",
    days: (() => {
      const ot = split(all("OT"), 365);
      const nt = split(all("NT"), 365);
      return ot.map((d, i) => [...d, ...nt[i]]);
    })(),
  },
];

export const PLAN_BY_ID = new Map(PLANS.map((p) => [p.id, p]));
