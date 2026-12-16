#!/usr/bin/env python3
"""Bygger data/stats.json — alla Wrapped-siffror för ett år i en Facebookgrupp.

Inställningar i wrap.json (namn, grupp, grupp-id, år). Källor (allt under data/, aldrig i git):
  data/fb-export/          Metas export (JSON, uppackad utan media), kontospråk engelska
  data/feed-scrape.json    gruppflödet skrapat i Chrome med tools/scrape_feed.js
  data/scrape-titles.json  (valfri) första raden i artikelinlägg, tools/fetch_titles.js

Exporten har ingen statistik på vad andra gjort med dina inlägg; den kommer bara från skrapan.
Fällorna och varför koden ser ut som den gör: references/pitfalls.md i skillen.
"""
from __future__ import annotations

import collections
import datetime as dt
import json
import re
import bisect
import sys
from pathlib import Path
from zoneinfo import ZoneInfo

ROOT = Path(__file__).resolve().parent.parent
EXP = ROOT / "data" / "fb-export" / "your_facebook_activity"
CFG = json.loads((ROOT / "wrap.json").read_text())
YEAR = int(CFG["year"])
GROUP = CFG["group"]
GROUP_ID = str(CFG["groupId"])
TZ = ZoneInfo(CFG.get("timezone", "Europe/Stockholm"))


def local(ts: int) -> dt.datetime:
    """UTC-epok → lokal tid (sommartid ingår)."""
    return dt.datetime.fromtimestamp(ts, TZ)


def fx(o):
    """Facebook exporterar UTF-8 som latin-1-escapat; vänd tillbaka."""
    if isinstance(o, str):
        try:
            return o.encode("latin1").decode("utf8")
        except (UnicodeEncodeError, UnicodeDecodeError):
            return o
    if isinstance(o, list):
        return [fx(x) for x in o]
    if isinstance(o, dict):
        return {k: fx(v) for k, v in o.items()}
    return o


def load(rel: str):
    return fx(json.loads((EXP / rel).read_text()))


def flat(lvs, pre=""):
    out = {}
    for lv in lvs:
        lab = pre + (lv.get("label") or lv.get("title") or "")
        if "value" in lv:
            out[lab] = lv["value"]
        if "timestamp_value" in lv:
            out[lab] = lv["timestamp_value"]
        if "dict" in lv:
            out.update(flat(lv["dict"], lab + "."))
    return out


def in_year(ts: int) -> bool:
    return local(ts).year == YEAR


# ---------- inlägg ----------
posts_raw = load("groups/group_posts_and_comments.json")["group_posts_v2"]
# Exporten delar upp ett inlägg med flera bilder i en post per bild: textposten plus
# textlösa poster med (nästan) samma tidsstämpel. Slå ihop dem till ett inlägg.
entries = []
untitled = 0
for p in posts_raw:
    if not in_year(p["timestamp"]):
        continue
    m = re.search(r" posted in (.+)\.$", p.get("title", ""))
    if not m:
        untitled += 1
        continue
    if m.group(1) != GROUP:
        continue
    text = next((d["post"] for d in p.get("data", []) if "post" in d), "")
    media, gen_ai, ext = [], set(), []
    for a in p.get("attachments", []):
        for d in a.get("data", []):
            if "media" in d:
                media.append(d["media"]["uri"])
                if d["media"].get("provenance_info", {}).get("is_gen_ai") == "true":
                    gen_ai.add(d["media"]["uri"])
            if "external_context" in d:
                ext.append(d["external_context"])
    entries.append({"ts": p["timestamp"], "text": text, "media": media, "gen_ai": gen_ai, "ext": ext})
entries.sort(key=lambda e: e["ts"])
posts = []
for e in entries:
    last = posts[-1] if posts else None
    same_post = last and abs(e["ts"] - last["ts"]) <= 120 and (not e["text"].strip() or e["text"].strip() == last["text"].strip())
    if same_post:
        for u in e["media"]:
            if u not in last["media"]:
                last["media"].append(u)
        last["gen_ai"] |= e["gen_ai"]
        if not last["text"].strip():
            last["text"] = e["text"]
        continue
    posts.append(e)
for p in posts:
    p["gen_ai"] = len(p["gen_ai"])
posts.sort(key=lambda x: x["ts"])

# ---------- kommentarer ----------
comments = []
for c in load("groups/your_comments_in_groups.json")["group_comments_v2"]:
    if not c.get("data") or not in_year(c["timestamp"]):
        continue
    cm = c["data"][0]["comment"]
    if cm.get("group") != GROUP:
        continue
    m = re.search(r"(?:commented on|replied to) (.+?)'s? (post|comment|photo|video)", c.get("title", ""))
    target = m.group(1) if m else None
    if re.search(r" (his|her|their) own ", c.get("title", "")):
        target = "(dig själv)"
    comments.append({"ts": c["timestamp"], "text": cm.get("comment", ""), "to": target, "title": c.get("title", "")})

# ---------- reaktioner du gett i gruppen ----------
reactions_given = collections.Counter()
for r in load("comments_and_reactions/likes_and_reactions.json"):
    f = flat(r["label_values"])
    if not in_year(r["timestamp"]):
        continue
    if f"/groups/{GROUP_ID}/" in (f.get("URL") or ""):
        reactions_given[f.get("Reaction")] += 1

# ---------- moderering ----------
mod = []
for x in load("groups/your_actions_on_violating_content_in_your_groups.json"):
    f = flat(x["label_values"])
    ts = f.get("Event time")
    if not ts or not in_year(ts) or f.get("Group..Name") != GROUP:
        continue
    url = f.get("Content..URL") or ""
    mod.append({"ts": ts, "kind": "kommentar" if "comment_id" in url else "inlägg",
                "author": f.get("Content..Author..Name") or f.get("Content..Owner..Name")})

# ---------- skrapan (engagemang du fått) ----------
scrape = json.loads((ROOT / "data" / "feed-scrape.json").read_text())["posts"]
# Skrapan kunde inte läsa texten i artikelinlägg (de med #-rubrik). Deras första rad har
# hämtats ur sidtiteln på varje permalänk (data/scrape-titles.json: id → "AI Sverige | …").
_titles_file = ROOT / "data" / "scrape-titles.json"
if _titles_file.exists():
    import html as _html
    _titles = json.loads(_titles_file.read_text())
    for s_ in scrape:
        t = _titles.get(s_.get("id") or "")
        if not s_["text"] and t:
            s_["text"] = _html.unescape(t).removeprefix(GROUP + " | ").removesuffix(" | Facebook")

if "--missing-titles" in sys.argv:
    # Id:n för skrapade inlägg som fortfarande saknar text → ge listan till tools/fetch_titles.js.
    print(json.dumps([s_["id"] for s_ in scrape if not s_["text"] and s_.get("id")]))
    sys.exit(0)

# Skrapan saknar datum. Gruppens post-id stiger med tiden, och exporten har (id, tid)-par
# i URL:erna för dina reaktioner och moderingsåtgärder. Tiden för en åtgärd är alltid
# efter postningen, så minsta tiden bland grannarna ger ett datum med någon dags marginal.
ID_RX = re.compile(rf"/groups/{GROUP_ID}/(?:permalink|posts)/(\d+)")


def walk(o):
    if isinstance(o, dict):
        yield o
        for v in o.values():
            yield from walk(v)
    elif isinstance(o, list):
        for v in o:
            yield from walk(v)


calib = []
for r in load("comments_and_reactions/likes_and_reactions.json"):
    for d in walk(r):
        m = ID_RX.search(str(d.get("value", "")))
        if m:
            calib.append((int(m.group(1)), r["timestamp"]))
for x in load("groups/your_actions_on_violating_content_in_your_groups.json"):
    ts = flat(x["label_values"]).get("Event time")
    for d in walk(x):
        m = ID_RX.search(str(d.get("value", "")))
        if m and ts:
            calib.append((int(m.group(1)), ts))
calib.sort()
calib_ids = [c[0] for c in calib]


def est_date(pid: str | None):
    if not pid:
        return None
    k = bisect.bisect_left(calib_ids, int(pid))
    near = calib[max(0, k - 1):k + 1]
    return local(min(t for _, t in near)).date() if near else None


# Skrapan är i flödesordning (nyast först). Inlägg utan id ärver grannens datum.
last = None
for s_ in scrape:
    s_["est"] = est_date(s_.get("id")) or last
    last = s_["est"]
scrape_all = scrape
scrape = [s_ for s_ in scrape_all if s_["est"] and s_["est"].year == YEAR]


def norm(s: str) -> str:
    return re.sub(r"\W+", " ", s.replace("…", "")).strip().lower()[:80]


by_text = {}
for p in posts:
    if p["text"].strip():
        by_text.setdefault(norm(p["text"])[:60], p)
# Matcha skrapa → export. Båda är i exakt tidsordning (skrapan i flödesordning, nyast först),
# så de justeras mot varandra som en diff: lika text = träff; saknas text på ena sidan får
# datumen skilja högst 3 dagar; olika text matchar aldrig.
GAP = 4.0


def match_cost(s, p):
    st, pt = norm(s["text"])[:60], norm(p["text"])[:60]
    if st and pt:
        k = min(len(st), len(pt), 40)
        return 0.0 if k >= 12 and st[:k] == pt[:k] else None
    d = abs((local(p["ts"]).date() - s["est"]).days)
    return 1.0 + d if d <= 3 else None


seq_s = list(reversed(scrape))  # äldst först
seq_p = posts
n, m = len(seq_s), len(seq_p)
INF = float("inf")
D = [[INF] * (m + 1) for _ in range(n + 1)]
B = [[None] * (m + 1) for _ in range(n + 1)]
D[0][0] = 0.0
for i in range(n + 1):
    for j in range(m + 1):
        if i == j == 0:
            continue
        best = (INF, None)
        if i and D[i - 1][j] + GAP < best[0]:
            best = (D[i - 1][j] + GAP, "s")
        if j and D[i][j - 1] + GAP < best[0]:
            best = (D[i][j - 1] + GAP, "p")
        if i and j:
            c = match_cost(seq_s[i - 1], seq_p[j - 1])
            if c is not None and D[i - 1][j - 1] + c < best[0]:
                best = (D[i - 1][j - 1] + c, "m")
        D[i][j], B[i][j] = best
i, j, matched, by_text_n = n, m, 0, 0
while i or j:
    step = B[i][j]
    if step == "m":
        sp, pp = seq_s[i - 1], seq_p[j - 1]
        pp["scrape"] = sp
        pp["match"] = "text" if norm(sp["text"]) and norm(pp["text"]) else "ordning+datum"
        matched += 1
        by_text_n += pp["match"] == "text"
        i, j = i - 1, j - 1
    elif step == "s":
        i -= 1
    else:
        j -= 1
for s in scrape:
    s["react_total"] = sum(int(str(v).replace(" ", "") or 0) for v in s["reactions"].values())


# ---------- räkna ----------
def days(items):
    return sorted({local(i["ts"]).date() for i in items})


all_acts = posts + comments
active_days = days(all_acts)
best, cur = 1, 1
best_end = active_days[0]
for a, b in zip(active_days, active_days[1:]):
    cur = cur + 1 if (b - a).days == 1 else 1
    if cur > best:
        best, best_end = cur, b
per_day = collections.Counter(local(i["ts"]).date() for i in all_acts)
top_day, top_day_n = per_day.most_common(1)[0]

months = ["jan", "feb", "mar", "apr", "maj", "jun", "jul", "aug", "sep", "okt", "nov", "dec"]
wd = ["måndag", "tisdag", "onsdag", "torsdag", "fredag", "lördag", "söndag"]
hours = collections.Counter(local(i["ts"]).hour for i in all_acts)
night = sum(n for h, n in hours.items() if h < 5)
early = sum(n for h, n in hours.items() if 5 <= h < 7)

TOOLS = {
    "Claude": r"\bclaude\b|\bopus\b|\bsonnet\b|anthropic",
    "ChatGPT": r"chat ?gpt|\bgpt-?\d|openai|\bcodex\b",
    "Gemini": r"\bgemini\b|nano ?banana|\bveo\b",
    "Suno": r"\bsuno\b",
    "ElevenLabs": r"eleven ?labs",
    "Grok": r"\bgrok\b",
    "Midjourney": r"midjourney",
    "Claude Code": r"claude code",
    "Copilot": r"copilot",
    "Sora": r"\bsora\b",
    "Kling": r"\bkling\b",
}
tool_hits = collections.Counter()
for i in all_acts:
    t = i["text"].lower()
    for name, rx in TOOLS.items():
        if re.search(rx, t):
            tool_hits[name] += 1

words = collections.Counter()
STOP = set("och att det som är en på jag för i av med har till inte om kan den du man så vi de ett men var eller från här bara vad när nu också mer ska alla hur sin sig han hon får vill finns blir kommer mycket något göra även då där ju dom detta efter under över utan sedan https www com mig min mitt mina dig din ditt era er oss vår väl ni lite hade varit skulle andra just bra eller jo nej ja tack hade fick gör går gå både vara blev tror tycker ser bli ingen inga inget samma hela the to and of a is in it for that this you on".split())
for i in all_acts:
    for w in re.findall(r"[a-zåäöé][a-zåäöé\-]{3,}", i["text"].lower()):
        if w not in STOP and not w.startswith("http"):
            words[w] += 1

replied_to = collections.Counter(c["to"] for c in comments if c["to"] and c["to"] != "(dig själv)")

with_scrape = [p for p in posts if "scrape" in p]
top_react = sorted(with_scrape, key=lambda p: -p["scrape"]["react_total"])[:5]
top_comm = sorted(with_scrape, key=lambda p: -p["scrape"]["comments"])[:5]
top_share = sorted(with_scrape, key=lambda p: -p["scrape"]["shares"])[:5]
react_types = collections.Counter()
for s in scrape:
    for k, v in s["reactions"].items():
        react_types[k] += int(str(v).replace(" ", "") or 0)


def short(p, n=140):  # noqa: E302
    return {"date": local(p["ts"]).strftime("%Y-%m-%d"), "text": p["text"][:n],
            "reactions": p["scrape"]["react_total"], "comments": p["scrape"]["comments"],
            "shares": p["scrape"]["shares"], "media": p["media"][:3],
            "match": p["match"], "post_id": p["scrape"].get("id")}


chars = sum(len(i["text"]) for i in all_acts)
stats = {
    "period": str(YEAR),
    "last_activity_date": str(max(local(i["ts"]).date() for i in all_acts)),
    "group": GROUP,
    "posts": len(posts),
    "posts_untitled_any_group": untitled,
    "comments": len(comments),
    "comments_on_own_posts": sum(1 for c in comments if c["to"] == "(dig själv)"),
    "reactions_given_in_group": sum(reactions_given.values()),
    "reactions_given_by_type": dict(reactions_given),
    "moderation_actions": len(mod),
    "moderation_by_kind": dict(collections.Counter(m["kind"] for m in mod)),
    "moderation_per_month": {months[m - 1]: n for m, n in sorted(collections.Counter(local(x["ts"]).month for x in mod).items())},
    "active_days": len(active_days),
    "longest_streak_days": best,
    "longest_streak_end": str(best_end),
    "top_day": {"date": str(top_day), "actions": top_day_n},
    "posts_per_month": {months[m - 1]: n for m, n in sorted(collections.Counter(local(p["ts"]).month for p in posts).items())},
    "comments_per_month": {months[m - 1]: n for m, n in sorted(collections.Counter(local(c["ts"]).month for c in comments).items())},
    "per_weekday": {wd[d]: n for d, n in sorted(collections.Counter(local(i["ts"]).weekday() for i in all_acts).items())},
    "per_hour": dict(sorted(hours.items())),
    "actions_00_05": night,
    "actions_05_07": early,
    "earliest_time": min((local(i["ts"]).strftime("%H:%M") for i in all_acts if local(i["ts"]).hour >= 3), default=None),
    "posts_with_video_or_image": sum(1 for p in posts if p["media"]),
    "media_files_in_posts": sum(len(p["media"]) for p in posts),
    "media_flagged_gen_ai": sum(p["gen_ai"] for p in posts),
    "characters_written": chars,
    "words_written": sum(len(i["text"].split()) for i in all_acts),
    "tools_mentioned": dict(tool_hits.most_common()),
    "posts_mentioning": {n: sum(1 for p in posts if re.search(rx, p["text"].lower())) for n, rx in TOOLS.items()},
    "top_words": words.most_common(40),
    "most_replied_to": replied_to.most_common(10),
    "people_replied_to": len(replied_to),
    "scrape": {
        "posts_in_scrape_total": len(scrape_all),
        "posts_in_scrape_year": len(scrape),
        "note": "Engagemang du fått kommer bara från skrapan; jämför posts_in_scrape_year med posts. Datum skattade via post-id.",
        "matched_to_export": matched,
        "matched_by_text": by_text_n,
        "reactions_received": sum(s["react_total"] for s in scrape),
        "reactions_received_by_type": dict(react_types.most_common()),
        "comments_received": sum(s["comments"] for s in scrape),
        "shares_received": sum(s["shares"] for s in scrape),
        "top_by_reactions": [short(p) for p in top_react],
        "top_by_comments": [short(p) for p in top_comm],
        "top_by_shares": [short(p) for p in top_share],
    },
}
out = ROOT / "data" / "stats.json"
out.write_text(json.dumps(stats, ensure_ascii=False, indent=1))
print(json.dumps({k: v for k, v in stats.items() if k not in ("top_words",)}, ensure_ascii=False, indent=1))
print("top_words:", ", ".join(f"{w} {n}" for w, n in stats["top_words"][:30]))
