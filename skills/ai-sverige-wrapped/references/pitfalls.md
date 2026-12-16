# Pitfalls: what the raw data gets wrong

Everything here was found in a real wrap (2026) and is handled by `tools/build_stats.py`. Read this before changing the counting.

## Meta's export

- **Mojibake.** All strings are UTF-8 bytes escaped as Latin-1 (`Ã¤` for `ä`). Fix every string with `s.encode("latin1").decode("utf8")` (`fx()` in the script).
- **One post with N pictures comes as N+1 entries:** the text entry, then one entry per picture, without text and with the same timestamp (±60 s). Counting entries gave 331 posts; the true count was 229. Merge: an entry without text within 120 s of the previous one belongs to it. An entry with the same text within 120 s is a double post.
- **Some entries have no group in the title** (`title` lacks "posted in …"), e.g. shared Spotify links. They cannot be assigned to a group and are counted separately (`posts_untitled_any_group`).
- **Comment titles:** "X replied to Y's comment", "X commented on Y's post", "X commented on his/her/their own post". The group is in `data[0].comment.group`.
- **Reactions you gave:** `likes_and_reactions.json` (the label/value format) has URLs. Filter on `/groups/<groupId>/`. The older `likes_and_reactions_1.json` has no URLs.
- **`your_actions_on_violating_content_in_your_groups.json`** (moderators only) covers all years, and every action flag is `False`, so it does not say what was done. Do not put a number from it in the film without the user knowing what it counts.
- **Timestamps are UTC epochs.** Convert with the group's time zone (`timezone` in `wrap.json`, DST included) before counting hours, days or the year boundary.
- **The export has no engagement counts and no post ids.** Reactions, comments and shares on the user's posts come only from the scrape.

## The scrape

- **No dates.** The feed shows relative times. Group post ids grow with time, though, and the export contains (post id, time) pairs: the URLs in your reactions and in moderation entries. A post can only be acted on after it was posted, so the smallest time among an id's neighbours, by id, dates it within about a day (`est_date()`). Posts without an id inherit their neighbour's date (the feed is in order).
- **Article posts come without text.** Long posts with `#` headings render in a way the scraper cannot read. Their first line is the permalink page's `<title>`: `"<group> | <first line> | Facebook"` (`tools/fetch_titles.js`). A few video posts only have the title "Facebook"; that is fine.
- **Matching the scrape to the export:** both are in exact time order (the scrape newest-first), so they are aligned like a diff (dynamic programming). Equal text (prefix of at least 12 chars) is a match. When one side has no text, dates may differ by at most 3 days. Different text never matches.
- **Never name a post from a date-only match.** Before the titles were fetched, a greedy date matcher and the diff alignment disagreed on the top posts, and each was wrong somewhere. After the titles, 196 of 203 matched on text and all top posts were confirmed. If a top post is a date-only match (`"match": "ordning+datum"` in stats.json), open its permalink (`post_id`) and confirm before showing it.
- **Check coverage:** `posts_in_scrape_year` should be within a few of `posts`. A much lower number means the feed stopped loading: run the scrape again, slower.

## The film

- **Å Ä Ö were clipped** by the rising-text mask (Anton has accents above cap height). The mask in `kit.tsx` has room above the caps now; keep it if you change `Rise`.
- **React children joined with commas:** `<Label>Din roll i {group} {year}</Label>` renders "Din roll i ,AI Sverige, 2026" because Label stringifies its children. Pass one template string.
- **Swedish numbers:** `toLocaleString("sv-SE")` uses a non-breaking space as the thousands separator. The odometer treats any non-digit as a fixed gap.
- **The last month is partial** (the export ends the day it was requested). The month chart says so via `monthNote`, from `exportEnd` in `wrap.json`.
