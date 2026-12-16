// Skrapan kan inte läsa texten i artikelinlägg (de med #-rubrik och fetstil). Deras första rad står i
// sidtiteln på varje permalänk: "<Grupp> | <första raden> | Facebook". Det här hämtar den för alla
// skrapade inlägg som saknar text, så att build_stats.py kan matcha dem på text i stället för datum.
//
// Kör på valfri facebook.com-sida (inloggad):   wrapTitles("<GRUPP-ID>", [ "id1", "id2", … ])
// Id-listan skriver `python3 tools/build_stats.py --missing-titles` ut. Resultatet laddas ner som
// scrape-titles.json → flytta till data/scrape-titles.json. Status: window.__titles, window.__tdone.
window.wrapTitles = (groupId, ids) => {
  window.__titles = {}; window.__tdone = false;
  (async () => {
    for (const id of ids) {
      try {
        const h = await (await fetch(`/groups/${groupId}/permalink/${id}/`, { credentials: "include" })).text();
        const m = h.match(/<title>([^<]*)<\/title>/);
        window.__titles[id] = m ? m[1] : "";
      } catch { window.__titles[id] = ""; }
      await new Promise((r) => setTimeout(r, 700)); // lugnt tempo, en sida i taget
    }
    const blob = new Blob([JSON.stringify(window.__titles, null, 1)], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob); a.download = "scrape-titles.json";
    document.body.appendChild(a); a.click(); a.remove();
    window.__tdone = true;
  })();
  return `started: ${ids.length} sidor, ca ${Math.ceil(ids.length * 0.9)} s`;
};
