# Scraping the group feed with claude-in-chrome

The page `https://www.facebook.com/groups/<groupId>/user/<userId>/` lists one member's posts in the group, newest first. `tools/scrape_feed.js` reads each post's aria labels.

- **Facebook must be in English.** The script reads labels like `Like: 48 people`, `Comment on <Name>'s post, 11 comments` and `Share <Name>'s post, 1 share`. In another UI language nothing matches and the scrape finds 0 posts.
- **The name must be exactly as Facebook shows it** (it is part of the labels).
- **Long calls time out.** One javascript call over CDP times out after about 45 s, so the script starts a background loop and returns at once. Poll `window.__run` (`{done, stale, iter, size}`) every 30–60 s with short calls. It stops after 12 scrolls with no new posts and downloads `feed-scrape.json` itself.
- **Large results:** return values from the javascript tool are cut at about 1000 characters. Never read the data back through the tool. Let the page download it as a file (the scripts do), then move it from ~/Downloads into `data/`.
- **Be gentle.** The scroll step is 1.5 s and the title fetch waits 0.7 s per page. Do not parallelise. This reads only pages the user can already see while signed in.
- **Stop:** `window.__run.stop = true` (it still saves what it has).
- **Fields per post:** `i` (feed order), `text` (may be empty), `reactions` (`{Like: "48", Love: "3"}`), `comments`, `shares`, `id` (post id or null), `ext` (outbound links), `hasVideo`, `imgs`.
