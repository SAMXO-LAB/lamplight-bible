/**
 * Curated references. Only references are stored; verse text is always
 * fetched from the active scripture provider.
 * Format: BOOK.CHAPTER.VERSE or BOOK.CHAPTER.VERSE-VERSE
 */

export const DAILY_VERSES = [
  "JHN.3.16", "PSA.23.1", "PHP.4.6-7", "ISA.40.31", "JER.29.11", "ROM.8.28", "PRO.3.5-6", "MAT.11.28", "PSA.46.1",
  "JOS.1.9", "2CO.5.17", "LAM.3.22-23", "PSA.119.105", "ROM.15.13", "MAT.6.33", "HEB.11.1", "1JN.4.19", "PSA.37.4",
  "ISA.41.10", "JHN.14.27", "GAL.5.22-23", "EPH.2.8", "PSA.121.1-2", "1PE.5.7", "ROM.12.2", "PSA.91.1", "MAT.5.14",
  "JHN.8.12", "PSA.139.14", "COL.3.23", "MIC.6.8", "PSA.27.1", "ROM.5.8", "JAS.1.5", "PHP.4.13", "PSA.34.18",
  "ZEP.3.17", "JHN.15.5", "ISA.26.3", "2TI.1.7", "PSA.16.11", "MAT.28.20", "HEB.13.8", "PSA.103.12", "ROM.8.38-39",
  "1CO.13.4", "DEU.31.8", "PSA.55.22", "JHN.10.11", "REV.21.4", "ECC.3.1", "PSA.1.3", "ISA.43.2", "NUM.6.24-26",
];

export const HERO_VERSES = ["PSA.119.105", "JHN.1.5", "ISA.40.31", "PSA.19.1", "REV.21.5"];

export interface Topic {
  slug: string;
  name: string;
  blurb: string;
  refs: string[];
  tone: string; // css colour
}

export const TOPICS: Topic[] = [
  { slug: "love", name: "Love", tone: "#b0646e", blurb: "The love of God poured out, and the love He calls us to share.", refs: ["JHN.3.16", "1CO.13.4-7", "1JN.4.7-8", "1JN.4.19", "ROM.5.8", "ROM.8.38-39", "JHN.15.13", "DEU.6.5", "ZEP.3.17", "EPH.3.17-19"] },
  { slug: "faith", name: "Faith", tone: "#a87b2f", blurb: "Trusting God beyond what we can see.", refs: ["HEB.11.1", "HEB.11.6", "ROM.10.17", "MRK.11.22-24", "2CO.5.7", "EPH.2.8", "GAL.2.20", "JAS.2.17", "MAT.17.20", "HAB.2.4"] },
  { slug: "hope", name: "Hope", tone: "#4a6f8f", blurb: "An anchor for the soul, sure and steadfast.", refs: ["JER.29.11", "ROM.15.13", "ROM.5.3-5", "HEB.6.19", "LAM.3.22-24", "PSA.42.11", "ISA.40.31", "1PE.1.3", "ROM.8.24-25", "PSA.71.14"] },
  { slug: "forgiveness", name: "Forgiveness", tone: "#6b7d3a", blurb: "Mercy received and mercy given.", refs: ["1JN.1.9", "PSA.103.12", "EPH.4.32", "COL.3.13", "MAT.6.14-15", "ISA.1.18", "MIC.7.18-19", "LUK.6.37", "PSA.32.1", "ACT.3.19"] },
  { slug: "wisdom", name: "Wisdom", tone: "#7a2e1f", blurb: "The fear of the Lord and the path of understanding.", refs: ["PRO.1.7", "PRO.3.5-6", "JAS.1.5", "PRO.2.6", "PRO.9.10", "COL.3.16", "PSA.90.12", "JAS.3.17", "PRO.4.7", "ECC.12.13"] },
  { slug: "peace", name: "Peace", tone: "#5a6b7a", blurb: "The peace of God that guards heart and mind.", refs: ["JHN.14.27", "PHP.4.6-7", "ISA.26.3", "NUM.6.24-26", "ROM.5.1", "COL.3.15", "PSA.4.8", "JHN.16.33", "PSA.46.10", "2TH.3.16"] },
  { slug: "strength", name: "Strength", tone: "#8c4a1c", blurb: "Power made perfect in weakness.", refs: ["ISA.40.29-31", "PHP.4.13", "2CO.12.9", "PSA.46.1", "ISA.41.10", "JOS.1.9", "PSA.28.7", "NEH.8.10", "EPH.6.10", "PSA.73.26"] },
  { slug: "salvation", name: "Salvation", tone: "#a87b2f", blurb: "Rescued, redeemed and made new in Christ.", refs: ["ROM.10.9", "EPH.2.8-9", "JHN.14.6", "ACT.4.12", "ROM.6.23", "TIT.3.5", "2CO.5.17", "JHN.1.12", "ROM.3.23-24", "ISA.53.5"] },
  { slug: "grace", name: "Grace", tone: "#b0646e", blurb: "Undeserved favour, freely given.", refs: ["EPH.2.8", "2CO.12.9", "HEB.4.16", "TIT.2.11", "JHN.1.16-17", "ROM.5.20", "2CO.8.9", "JAS.4.6", "1PE.5.10", "ROM.3.24"] },
  { slug: "prayer", name: "Prayer", tone: "#4a6f8f", blurb: "Drawing near to the Father who hears.", refs: ["MAT.6.9-13", "PHP.4.6", "1TH.5.16-18", "JER.33.3", "MAT.7.7", "JAS.5.16", "1JN.5.14", "PSA.145.18", "ROM.8.26", "MRK.11.24"] },
  { slug: "anxiety", name: "Anxiety", tone: "#5a6b7a", blurb: "Casting every care on the One who cares for you.", refs: ["1PE.5.7", "MAT.6.34", "PHP.4.6-7", "PSA.94.19", "ISA.41.10", "PSA.55.22", "JHN.14.1", "MAT.11.28-30", "PSA.56.3", "PRO.12.25"] },
  { slug: "fear", name: "Fear", tone: "#7a2e1f", blurb: "Courage rooted in God's presence.", refs: ["2TI.1.7", "PSA.27.1", "ISA.43.1", "PSA.23.4", "JOS.1.9", "1JN.4.18", "DEU.31.6", "PSA.34.4", "ISA.41.13", "HEB.13.6"] },
  { slug: "eternal-life", name: "Eternal life", tone: "#a87b2f", blurb: "Life that begins now and never ends.", refs: ["JHN.3.16", "JHN.10.28", "JHN.17.3", "ROM.6.23", "1JN.5.11-13", "JHN.11.25-26", "JHN.5.24", "REV.21.4", "TIT.3.7", "1CO.15.54-55"] },
  { slug: "promises", name: "God's promises", tone: "#6b7d3a", blurb: "Words God has bound Himself to keep.", refs: ["2CO.1.20", "NUM.23.19", "JOS.21.45", "ISA.40.8", "HEB.10.23", "MAT.28.20", "DEU.31.8", "PHP.1.6", "ROM.8.28", "2PE.1.4"] },
  { slug: "comfort", name: "Comfort", tone: "#b0646e", blurb: "Consolation for the brokenhearted.", refs: ["PSA.34.18", "MAT.5.4", "2CO.1.3-4", "PSA.147.3", "ISA.66.13", "REV.21.4", "JHN.14.18", "PSA.23.4", "ISA.40.1", "ROM.8.18"] },
];

export const TOPIC_BY_SLUG = new Map(TOPICS.map((t) => [t.slug, t]));

export interface CuratedCollection {
  slug: string;
  title: string;
  subtitle: string;
  scene: { motif: import("./chapters").SceneMotif; time: import("./chapters").SceneTime; water?: boolean };
  refs: string[];
}

export const CURATED_COLLECTIONS: CuratedCollection[] = [
  { slug: "night-psalms", title: "Psalms for the Night", subtitle: "Quiet words for sleepless hours", scene: { motif: "stars", time: "night" }, refs: ["PSA.4.8", "PSA.121.3-4", "PSA.63.6-7", "PSA.91.1-2", "PSA.42.8", "PSA.16.7-8", "PSA.139.11-12"] },
  { slug: "morning-mercies", title: "Morning Mercies", subtitle: "Begin the day with Him", scene: { motif: "light", time: "dawn" }, refs: ["LAM.3.22-23", "PSA.5.3", "PSA.143.8", "PSA.90.14", "ISA.50.4", "PSA.118.24", "MRK.1.35"] },
  { slug: "words-of-jesus", title: "Words of Jesus", subtitle: "Sayings to carry with you", scene: { motif: "hill", time: "day", water: true }, refs: ["MAT.11.28-30", "JHN.14.6", "JHN.8.12", "JHN.10.10", "MAT.5.3-9", "JHN.15.5", "JHN.16.33", "MAT.22.37-39"] },
  { slug: "anxious-hearts", title: "For Anxious Hearts", subtitle: "Promises when the world feels heavy", scene: { motif: "river", time: "dawn", water: true }, refs: ["PHP.4.6-7", "1PE.5.7", "ISA.26.3", "MAT.6.25-27", "PSA.94.19", "JHN.14.27", "ISA.41.10"] },
  { slug: "benedictions", title: "Benedictions", subtitle: "Blessings spoken over God's people", scene: { motif: "dove", time: "day" }, refs: ["NUM.6.24-26", "2CO.13.14", "HEB.13.20-21", "JUD.1.24-25", "ROM.15.13", "EPH.3.20-21", "2TH.3.16"] },
  { slug: "creation-praise", title: "The Heavens Declare", subtitle: "Creation's song of praise", scene: { motif: "creation", time: "dawn", water: true }, refs: ["PSA.19.1-2", "PSA.8.3-4", "GEN.1.1", "PSA.104.24", "ROM.1.20", "JOB.38.4-7", "COL.1.16"] },
];

/** Chapter of the Day rotates through chapters that have complete guides. */
export const CHAPTER_OF_THE_DAY_POOL = [
  "GEN.1", "PSA.23", "JHN.3", "EXO.14", "MAT.5", "ISA.40", "LUK.15", "ROM.8", "PSA.91", "JHN.11", "REV.21", "1CO.13",
  "DAN.6", "GEN.22", "PHP.4", "PSA.139", "JHN.15", "ACT.2", "HEB.11", "LUK.2", "PSA.46", "ISA.53", "MRK.4", "EZK.37",
];
