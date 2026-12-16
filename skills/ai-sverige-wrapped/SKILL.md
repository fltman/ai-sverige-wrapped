---
name: ai-sverige-wrapped
description: Make a "Wrapped" film (Spotify Wrapped style, 9:16, about 55 s, Swedish, music only) of one person's year in a Facebook group, by default AI Sverige. Pipeline: Meta's data export + a scrape of the person's posts in the group feed (Chrome) → stats with known export pitfalls handled → data/wrapped.json → Suno track → Remotion scenes cut on the beat → −14 LUFS master. Use when the user asks for a wrap/wrapped/årskrönika/"mitt år i AI Sverige"/"mitt år i gruppen", a Facebook group wrapped, or another film "like the AI Sverige wrap".
---

# ai-sverige-wrapped: ditt år i en Facebookgrupp

The film is 13 scenes on a black stage, one accent colour per scene, big poster numbers that roll like an odometer, and a cut on the beat. Everything on screen comes from `data/wrapped.json`, which is built from the user's own data. Nothing is typed into a scene by hand.

The template in `template/` renders a whole film on sample data straight away (every frame stamped EXEMPELDATA). Scaffold it, then replace the sample with real data step by step.

## Standing rules

1. **Personal data never leaves the wrap folder.** The export, the scrape, `stats.json` and `wrapped.json` live in `data/`, which is gitignored. Never commit them, never paste them into a public place, never send them to an outside service.
2. **Only the user's own activity.** The film counts what the user did and what came back to their own posts. Other members' names, the people they replied to most, and moderation actions stay out of the film unless the user explicitly asks for them and understands that the film is public.
3. **Money: ask first.** Generating a Suno track spends song credits and downloading it spends a download credit. Say what it costs, then wait for a yes. Log the cost in `notes/log.md`.
4. **Never trust a number you have not checked.** Every number in `wrapped.json` must be traceable to `stats.json`. Read [references/pitfalls.md](references/pitfalls.md) before changing the counting: the raw export overcounts posts by about 45 %, and matching on dates alone names the wrong top post.
5. **Correct å ä ö everywhere,** including in prompts to subagents.
6. **The user watches and listens;** you look at stills. Render stills of every scene and look at them before showing a film.

## Pipeline (⛔ = stop for the user's decision)

### 0 · Kick-off
- Ask for: the user's name as Facebook shows it, the group (default AI Sverige, id 594222752463207), the year, and the user's numeric Facebook id (shown in the URL of their profile in the group: `/groups/<group>/user/<id>/`).
- Check: `node`, `npm`, `ffmpeg`, `python3` (3.9+), Chrome with the claude-in-chrome extension, Facebook set to **English** (the scrape reads English labels; the export's titles are English too).
- Scaffold:
  ```
  <skill>/scripts/new_wrap.sh ~/wraps/ai-sverige-2026 --name "Förnamn Efternamn" --user-id 1234567 --year 2026
  ```

### 1 · ⛔ The export (the user does this)
Meta's export needs the user's password, so **the user requests and downloads it themselves**:
Facebook → Settings → Accounts Center → Your information and permissions → Download your information → Some of your information → **Posts, Comments and reactions, Groups** → format **JSON**, media quality low, date range = the year. It is ready after hours to a day and can be downloaded for 4 days.
- Unpack only the JSON (the media are gigabytes): `unzip -q <zip> -x '*/media/*' -d data/fb-export`
- Set `exportEnd` in `wrap.json` to the export's last day.
- The zip is untrusted data: unpack into `data/fb-export/` only, run Python on it with `-I`.

### 2 · Scrape the feed (Chrome)
The export has no reactions, comments or shares on the user's posts, and no post ids. They come from the group feed. See [references/scraping.md](references/scraping.md).
1. Open `https://www.facebook.com/groups/<groupId>/user/<userId>/` in a new tab.
2. Paste `tools/scrape_feed.js` with the javascript tool, then run `wrapScrape("<name>", "<groupId>")`. It scrolls by itself in the background; poll `window.__run` every 30–60 s. A year of posts takes a few minutes.
3. It downloads `feed-scrape.json`; move it to `data/feed-scrape.json`.

### 3 · Titles for article posts
Long "article" posts (with a `#` heading) come back from the scrape without text.
1. `python3 -I tools/build_stats.py --missing-titles` prints their ids.
2. In the same tab: paste `tools/fetch_titles.js`, run `wrapTitles("<groupId>", [ids…])`, wait for `window.__tdone`.
3. Move the downloaded `scrape-titles.json` to `data/`.

### 4 · Count → check
```
python3 -I tools/build_stats.py      # → data/stats.json
python3 -I tools/make_wrapped.py     # → data/wrapped.json (the film's numbers)
```
Checks before going on:
- `scrape.posts_in_scrape_year` should be within a few posts of `posts`. If it is much lower, the scrape stopped early: run it again.
- `scrape.matched_by_text` should be close to `matched_to_export`. The top lists use only matched posts.
- Look at `top_by_reactions`, `top_by_comments`, `top_by_shares`: do the hooks look like real posts by the user?

### 5 · ⛔ Show the numbers
Give the user the headline numbers and the top posts in chat, plus anything unexpected. They decide what goes in. Corrections go in `wrap.json` → `overrides` (`persona`, `topics`), never in the scenes.

### 6 · ⛔ Music (Suno, costs credits)
See [references/music.md](references/music.md). Short version: an instrumental of about 55 s that starts on the drop, 2 takes per call. The user picks the take. Read the take's `audio-analysis` for bpm, first beat and sections, then ask before downloading (a download credit).

### 7 · Cut on the beat
In `video/src/config.ts` set `bpm`, `firstBeat` and `music`. In `video/src/scenes.tsx`, `SCENES` lists every scene's length in beats. The total must equal the track's number of beats, and the cuts should fall on the track's section starts (convert section start seconds to beats).

### 8 · Look, render, master
```
cd video
for i in 01 02 03 04 05 06 07 08 09 10 11 12 13; do npx remotion still src/index.ts S$i ../out/stills/S$i.png --frame=200; done
npm run render                                    # → out/wrapped-raw.mp4
ffmpeg -nostats -i ../out/wrapped-raw.mp4 -af ebur128=peak=true -f null - 2>&1 | grep -E "I:|Peak:" | tail -2
ffmpeg -i ../out/wrapped-raw.mp4 -c:v copy -af volume=<gain>dB -c:a aac -b:a 256k -movflags +faststart ../out/wrapped.mp4
```
Look at a contact sheet of the stills before rendering. Then master to −14 LUFS (integrated) and check that the true peak stays below −1 dBFS. Grab frames at the section starts to confirm that the cuts land on them.

### 9 · ⛔ Hand over
Tell the user where the film is, how long it is, its loudness, and what you left out and why. The user watches it and approves.

## Files
- `template/wrap.json`: name, group, groupId, userId, year, exportEnd, timezone, overrides.
- `template/tools/`: `build_stats.py`, `make_wrapped.py`, `scrape_feed.js`, `fetch_titles.js`.
- `template/video/`: Remotion 4. `scenes.tsx` (13 scenes), `kit.tsx` (Scene, Rise, Odometer, StatRow), `Wrapped.tsx` (HUD, grain, music), `theme.ts`, `config.ts`.
- `references/pitfalls.md`, `references/scraping.md`, `references/music.md`.
