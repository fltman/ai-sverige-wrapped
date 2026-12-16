// Skrapar dina inlägg i en Facebookgrupp: reaktioner per typ, kommentarer, delningar och post-id.
// Kör på https://www.facebook.com/groups/<GRUPP-ID>/user/<DITT-ID>/ med Facebook på ENGELSKA
// (skriptet läser aria-etiketter som "Like: 48 people" och "Comment on <Namn>'s post").
//
// Klistra in hela filen, kör sedan:   wrapScrape("Ditt Namn", "<GRUPP-ID>")
// Den skrollar själv i bakgrunden (ett anrop över CDP tål inte långa väntor) och laddar ner
// feed-scrape.json när flödet tar slut. Status: window.__run. Stoppa: window.__run.stop = true.
// Flytta filen till data/feed-scrape.json i wrap-mappen.
window.wrapScrape = (name, groupId) => {
  window.__wr = new Map();
  const sel = `[aria-label^="Comment on ${name}"]`;
  const collect = () => {
    for (const b of document.querySelectorAll(sel)) {
      // Klättra till den största behållaren som bara innehåller just det här inlägget.
      let c = b;
      while (c.parentElement && c.parentElement.querySelectorAll(sel).length === 1) c = c.parentElement;
      const msgEl = c.querySelector('[data-ad-preview="message"],[data-ad-comet-preview="message"]');
      const text = (msgEl ? msgEl.innerText : "").trim();
      const labels = [...c.querySelectorAll("[aria-label]")].map((e) => e.getAttribute("aria-label"));
      const reactions = {};
      for (const l of labels) {
        const m = l.match(/^(Like|Love|Care|Haha|Wow|Sad|Angry): ([\d,.]+K?) (people|person)$/);
        if (m) reactions[m[1]] = m[2];
      }
      const cm = (b.getAttribute("aria-label").match(/(\d[\d,]*) comments?/) || [])[1] || "0";
      const sh = (labels.find((l) => l.startsWith(`Share ${name}'s post`)) || "").match(/(\d[\d,]*) shares?/);
      const link = [...c.querySelectorAll("a[href]")].map((a) => a.href).find((h) => /\/(posts|permalink)\/\d+/.test(h)) || null;
      const ext = [...c.querySelectorAll('a[href*="l.facebook.com"]')]
        .map((a) => { try { return new URL(a.href).searchParams.get("u"); } catch { return null; } })
        .filter(Boolean);
      const key = (text.slice(0, 120) || link || ext[0] || "?") + "";
      if (!window.__wr.has(key)) {
        window.__wr.set(key, {
          text, reactions,
          comments: +cm.replace(/,/g, ""),
          shares: sh ? +sh[1].replace(/,/g, "") : 0,
          id: link ? (link.match(/\/(?:posts|permalink)\/(\d+)/) || [])[1] || null : null,
          ext: [...new Set(ext)].slice(0, 3),
          hasVideo: !!c.querySelector("video"),
          imgs: c.querySelectorAll('img[src*="scontent"]').length,
        });
      }
    }
    return window.__wr.size;
  };
  const save = () => {
    const posts = [...window.__wr.values()].map((p, i) => ({ i, ...p }));
    const blob = new Blob([JSON.stringify({ collected: new Date().toISOString(), group: groupId, posts }, null, 1)], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "feed-scrape.json";
    document.body.appendChild(a); a.click(); a.remove();
  };
  window.__run = { done: false, stale: 0, iter: 0, size: 0 };
  (async () => {
    let last = collect();
    while (window.__run.stale < 12 && window.__run.iter < 1500 && !window.__run.stop) {
      window.scrollBy(0, 1800);
      await new Promise((r) => setTimeout(r, 1500));
      const n = collect();
      window.__run.iter++; window.__run.size = n;
      if (n === last) window.__run.stale++; else { window.__run.stale = 0; last = n; }
    }
    save();
    window.__run.done = true;
  })();
  return "started — läs window.__run";
};
