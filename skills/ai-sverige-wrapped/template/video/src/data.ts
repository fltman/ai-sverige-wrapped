import raw from "../../data/wrapped.json";

// Byggs av tools/make_wrapped.py ur data/stats.json (Metas export + skrapan av gruppflödet).
// Mallen levereras med påhittade siffror och "sample": true — då bär varje bildruta en EXEMPELDATA-stämpel.
export type Post = { hook: string; date: string; reactions: number; comments: number; shares: number };
export type Wrapped = {
  sample: boolean;
  name: string;
  group: string;
  year: number;
  posts: number;
  busiestPostMonth: { month: string; posts: number };
  comments: number;
  peopleRepliedTo: number;
  reactionsReceived: number;
  commentsReceived: number;
  sharesReceived: number;
  reactionsGiven: number;
  monthly: number[]; // inlägg + kommentarer per månad
  monthNote: string; // t.ex. "DEC = 1–15 DEC" när sista månaden inte är hel
  peakMonth: { month: string; actions: number };
  topPosts: Post[];
  mostShared: { hook: string; shares: number; date: string } | null;
  hours: number[]; // inlägg + kommentarer per timme, svensk tid
  peakHour: number;
  night: number; // 00–05
  weekendPct: number;
  activeDays: number;
  streak: number;
  words: number;
  topics: string[];
  persona: { lines: string[]; line: string };
};
export const data = raw as Wrapped;

export const fmt = (n: number) => Math.round(n).toLocaleString("sv-SE");
export const MONTHS = ["J", "F", "M", "A", "M", "J", "J", "A", "S", "O", "N", "D"];
export const dateSv = (iso: string) => new Date(iso).toLocaleDateString("sv-SE", { month: "long", day: "numeric" });
