#!/usr/bin/env python3
"""data/stats.json → data/wrapped.json: exakt det filmen visar. Kör build_stats.py först.

Allt som står i filmen kommer härifrån. Vill du skriva om en rad (persona, ämnen) gör du det
i wrap.json under "overrides", inte här och inte i scenerna.
"""
import datetime as dt
import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
CFG = json.loads((ROOT / "wrap.json").read_text())
st = json.loads((ROOT / "data" / "stats.json").read_text())
sc = st["scrape"]
MONTHS = ["jan", "feb", "mar", "apr", "maj", "jun", "jul", "aug", "sep", "okt", "nov", "dec"]
MONTH_NAMES = ["januari", "februari", "mars", "april", "maj", "juni", "juli", "augusti", "september", "oktober", "november", "december"]


def hook(text: str) -> str:
    """Första raden, utan markdown-rubrik och fetstil. Långa inledningar kortas till första meningen."""
    line = next((l for l in text.splitlines() if l.strip()), "")
    line = re.sub(r"^#+\s*", "", line).replace("**", "").strip()
    if len(line) > 70 and ". " in line:
        line = line[: line.index(". ") + 1]
    return line


posts_m = [st["posts_per_month"].get(m, 0) for m in MONTHS]
comm_m = [st["comments_per_month"].get(m, 0) for m in MONTHS]
activity = [a + b for a, b in zip(posts_m, comm_m)]
peak = max(range(12), key=lambda i: activity[i])
hours = [st["per_hour"].get(str(h), 0) for h in range(24)]
peak_hour = max(range(24), key=lambda h: hours[h])
wd = st["per_weekday"]
total_acts = sum(wd.values()) or 1
weekend = wd.get("lördag", 0) + wd.get("söndag", 0)

# Sista månaden är ofta ofullständig (exporten slutar den dag den beställs) — säg det i diagrammet.
# wrap.json "exportEnd" = exportens slutdatum; annars sista dagen med aktivitet.
last = dt.date.fromisoformat(CFG.get("exportEnd") or st["last_activity_date"])
month_note = ""
if last.year == int(CFG["year"]) and last.month == 12 and last.day < 31:
    month_note = f"DEC = 1–{last.day} DEC"
elif last.year == int(CFG["year"]) and last.month < 12:
    month_note = f"T.O.M. {last.day} {MONTHS[last.month - 1].upper()}"

top = [{"hook": hook(p["text"]), "date": p["date"], "reactions": p["reactions"], "comments": p["comments"], "shares": p["shares"]}
       for p in sc["top_by_reactions"][:3]]
shared = sc["top_by_shares"][0] if sc["top_by_shares"] else None

# Ämnen: de verktyg som nämns oftast (inlägg + kommentarer). Persona: det verktyg som oftast nämns i inläggen.
tools = [t for t, n in st["tools_mentioned"].items() if n > 0]
pm = st["posts_mentioning"]
lead = max(pm, key=lambda t: pm[t]) if pm and max(pm.values()) > 0 else None
ov = CFG.get("overrides", {})

w = {
    "sample": False,
    "name": CFG["name"],
    "group": CFG["group"],
    "year": int(CFG["year"]),
    "posts": st["posts"],
    "busiestPostMonth": {"month": MONTH_NAMES[max(range(12), key=lambda i: posts_m[i])], "posts": max(posts_m)},
    "comments": st["comments"],
    "peopleRepliedTo": st["people_replied_to"],
    "reactionsReceived": sc["reactions_received"],
    "commentsReceived": sc["comments_received"],
    "sharesReceived": sc["shares_received"],
    "reactionsGiven": st["reactions_given_in_group"],
    "monthly": activity,
    "monthNote": month_note,
    "peakMonth": {"month": MONTH_NAMES[peak], "actions": activity[peak]},
    "topPosts": top,
    "mostShared": {"hook": hook(shared["text"]), "shares": shared["shares"], "date": shared["date"]} if shared else None,
    "hours": hours,
    "peakHour": peak_hour,
    "night": st["actions_00_05"],
    "weekendPct": round(100 * weekend / total_acts),
    "activeDays": st["active_days"],
    "streak": st["longest_streak_days"],
    "words": st["words_written"],
    "topics": ov.get("topics", tools[:6]),
    "persona": ov.get("persona", {
        "lines": [f"{lead}-", "viskaren"] if lead else ["Gruppens", "röst"],
        "line": f"{pm[lead]} av dina {st['posts']} inlägg nämnde {lead}." if lead else f"{st['posts']} inlägg, {st['comments']} kommentarer.",
    }),
}
(ROOT / "data" / "wrapped.json").write_text(json.dumps(w, ensure_ascii=False, indent=1))
print(json.dumps({k: v for k, v in w.items() if k != "hours"}, ensure_ascii=False, indent=1))
