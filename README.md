# ai-sverige-wrapped

[![Support me on Patreon](https://img.shields.io/badge/Patreon-Support%20my%20work-FF424D?style=flat&logo=patreon&logoColor=white)](https://www.patreon.com/AndersBjarby)

En **skill för Claude Code** som gör en "Wrapped"-film av ditt år i en Facebookgrupp, som standard **AI Sverige**. Filmen är 9:16, ungefär 55 sekunder, på svenska och har bara musik. Den visar dina inlägg och kommentarer, reaktionerna du fick tillbaka, din månad, din timme, dina mest gillade inlägg, verktygen du pratade om och din "roll" i gruppen. Allt klipps på musikens taktslag.

![Mallens 13 scener med påhittade exempeldata](docs/preview.jpg)

*Bilden visar mallens exempeldata. Siffrorna och inläggen är påhittade.*

## Hur det funkar

```
Metas dataexport (du laddar ner den själv)  ─┐
                                              ├─→ stats.json ─→ wrapped.json ─→ Remotion ─→ 9:16-film
gruppflödet skrapat i Chrome (dina inlägg)  ─┘                                      ↑
                                                                 Suno-spår, klippt på takten
```

- **Exporten** ger dina inlägg, kommentarer och reaktioner med exakta tider.
- **Skrapan** läser dina inlägg i gruppflödet och ger det exporten saknar: reaktioner, kommentarer och delningar på dina inlägg.
- **`build_stats.py`** räknar och hanterar exportens kända fel. Ett inlägg med flera bilder kommer till exempel som en post per bild, så rådata räknar ungefär 45 % för många inlägg. Alla fällor finns beskrivna i [`references/pitfalls.md`](skills/ai-sverige-wrapped/references/pitfalls.md).
- **Filmen** hämtar varje siffra från `data/wrapped.json`. Ingenting skrivs in för hand.

## Dina data stannar hos dig

Exporten, skrapan och allt som räknas fram ur dem ligger i wrap-mappens `data/`, som aldrig committas. Inget skickas någonstans. Skrapan läser bara sidor du själv ser när du är inloggad, i lugnt tempo. Filmen visar bara din egen aktivitet och det som kom tillbaka till dina inlägg, inga andra medlemmars namn.

## Installera

```
git clone https://github.com/fltman/ai-sverige-wrapped
cd ai-sverige-wrapped
./install.sh            # eller ./install.sh --link för att följa repot
```

Be sedan Claude Code: *"Gör en wrap av mitt år i AI Sverige."* Skillen tar det därifrån och stannar vid de steg där du behöver göra något själv eller säga ja:

1. Du beställer och laddar ner din export från Facebook (det kräver ditt lösenord, så Claude gör det aldrig).
2. Claude skrapar dina inlägg i gruppen via Chrome-tillägget claude-in-chrome.
3. Du får se siffrorna innan något hamnar i filmen.
4. Claude gör musik med Suno. Det kostar Suno-krediter, och Claude frågar först.
5. Filmen renderas och mastras till −14 LUFS.

## Krav

- [Claude Code](https://claude.com/claude-code) med [claude-in-chrome](https://claude.com/chrome)
- Facebook på **engelska** när du skrapar och exporterar
- `node` 18+, `npm`, `ffmpeg`, `python3` 3.9+
- Valfritt: ett Suno-konto via Sunos officiella MCP-koppling för musiken (annars väljer du ett eget spår)

## Andra grupper

Gruppen är bara en inställning. Ge `new_wrap.sh` gruppens namn och id (`--group "Gruppnamn" --group-id 123…`), så räknas allt för den gruppen. Texterna i filmen är på svenska.

## Licenser

Koden är MIT, se [LICENSE](LICENSE). Filmen renderas med [Remotion](https://www.remotion.dev), som är gratis för privatpersoner och små företag men kräver en företagslicens för större organisationer. Läs [Remotions licens](https://www.remotion.dev/license).

Projektet har ingen koppling till Meta, Facebook eller Spotify. "Wrapped" används här som en beskrivning av formatet.
