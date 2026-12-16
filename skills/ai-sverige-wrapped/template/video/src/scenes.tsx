import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { clamp, countUp, ease, pop } from "./anim";
import { beats } from "./config";
import { data, dateSv, fmt, MONTHS } from "./data";
import { Body, Fade, fit, INNER, Label, Odometer, Rise, Scene, StatRow } from "./kit";
import { body, C, display, mono } from "./theme";

const b = beats;
const pad2 = (n: number) => String(n).padStart(2, "0");

// ── 01 Titel ────────────────────────────────────────────────────────────────
export const Intro: React.FC = () => {
  const f = useCurrentFrame();
  const zoom = interpolate(f, [0, b(8)], [1.06, 1], clamp);
  return (
    <Scene accent={C.lime} marquee="2026">
      <Label color={C.lime}>Året som gått</Label>
      <div style={{ transform: `scale(${zoom})`, transformOrigin: "left center" }}>
        <Rise lines={[String(data.year)]} size={fit(String(data.year), 520, INNER, 0.52)} color={C.paper} delay={b(1)} outline={[true]} />
        <Rise lines={["Wrapped"]} size={fit("WRAPPED", 400, INNER, 0.5)} color={C.lime} delay={b(1.5)} />
      </div>
      <Fade delay={b(3)} style={{ marginTop: 36 }}>
        <Body size={54}>{data.name}. Ett år i {data.group}, i siffror.</Body>
      </Fade>
    </Scene>
  );
};

// ── 02 Inlägg ───────────────────────────────────────────────────────────────
export const Posts: React.FC = () => {
  const f = useCurrentFrame();
  const n = countUp(f, b(0.5), b(3), data.posts);
  return (
    <Scene accent={C.orange} marquee="INLÄGG">
      <Label n="01" color={C.orange}>I år postade du</Label>
      <Odometer value={n} final={data.posts} size={620} color={C.paper} />
      <Rise lines={["inlägg."]} size={200} color={C.orange} delay={b(3)} />
      <Fade delay={b(5)} style={{ marginTop: 40 }}>
        <Body size={50}>Flest i {data.busiestPostMonth.month}: {data.busiestPostMonth.posts} stycken.</Body>
      </Fade>
    </Scene>
  );
};

// ── 03 Kommentarer ──────────────────────────────────────────────────────────
export const Comments: React.FC = () => {
  const f = useCurrentFrame();
  const n = countUp(f, b(0.5), b(3), data.comments);
  return (
    <Scene accent={C.blue} marquee="SVAR">
      <Label n="02" color={C.blue}>Och du kommenterade</Label>
      <Odometer value={n} final={data.comments} size={fit(fmt(data.comments), 520, INNER, 0.46)} color={C.paper} />
      <Rise lines={["gånger."]} size={200} color={C.blue} delay={b(3)} />
      <StatRow color={C.blue} delay={b(5)} items={[["Personer du svarade", fmt(data.peopleRepliedTo)], ["Reaktioner du gav", fmt(data.reactionsGiven)]]} />
    </Scene>
  );
};

// ── 04 Det du fick tillbaka ─────────────────────────────────────────────────
export const Received: React.FC = () => {
  const f = useCurrentFrame();
  const n = countUp(f, b(0.5), b(4), data.reactionsReceived);
  return (
    <Scene accent={C.lime} marquee="TILLBAKA">
      <Label n="03" color={C.lime}>Gruppen svarade med</Label>
      <Odometer value={n} final={data.reactionsReceived} size={fit(fmt(data.reactionsReceived), 400, INNER, 0.46)} color={C.paper} />
      <Rise lines={["reaktioner."]} size={fit("REAKTIONER.", 200)} color={C.lime} delay={b(3)} />
      <StatRow color={C.paper} delay={b(6)} items={[["Kommentarer", fmt(data.commentsReceived)], ["Delningar", fmt(data.sharesReceived)]]} />
    </Scene>
  );
};

// ── 05 Månad för månad ──────────────────────────────────────────────────────
export const Monthly: React.FC = () => {
  const f = useCurrentFrame();
  const max = Math.max(...data.monthly, 1);
  const peak = data.monthly.indexOf(max);
  const H = 640;
  const gap = 10;
  const barW = (INNER - 11 * gap) / 12;
  const month = data.peakMonth.month;
  return (
    <Scene accent={C.violet} marquee="MÅNADER">
      <Label n="04" color={C.violet}>Inlägg och kommentarer per månad</Label>
      <div style={{ position: "relative", height: H, display: "flex", alignItems: "flex-end", gap, borderBottom: `1px solid ${C.line}` }}>
        {[0.25, 0.5, 0.75].map((g) => <div key={g} style={{ position: "absolute", left: 0, right: 0, bottom: g * H, borderTop: `1px dashed ${C.line}` }} />)}
        {data.monthly.map((v, i) => {
          const g = ease(f, b(1) + i * 1.5, 12);
          return <div key={i} style={{ width: barW, height: Math.max(3, (v / max) * H * g), background: i === peak ? C.violet : "rgba(242,240,234,0.22)" }} />;
        })}
      </div>
      <div style={{ display: "flex", gap, marginTop: 12 }}>
        {MONTHS.map((m, i) => <div key={i} style={{ width: barW, textAlign: "center", fontFamily: mono, fontSize: 26, color: i === peak ? C.violet : C.dim }}>{m}</div>)}
      </div>
      <div style={{ fontFamily: mono, fontSize: 22, color: C.dim, textAlign: "right", marginTop: 6, minHeight: 28 }}>{data.monthNote}</div>
      <div style={{ marginTop: 44 }}>
        <Rise lines={[month]} size={fit(month.toUpperCase(), 250)} color={C.paper} delay={b(4)} />
        <Fade delay={b(6)}><Body size={50} color={C.violet}>var din månad: {fmt(max)} inlägg och kommentarer.</Body></Fade>
      </div>
    </Scene>
  );
};

// ── 06 Toppinlägget ─────────────────────────────────────────────────────────
export const TopPost: React.FC = () => {
  const f = useCurrentFrame();
  const p = data.topPosts[0];
  const words = p.hook.split(" ");
  const shown = Math.floor(interpolate(f, [b(1.5), b(4)], [0, words.length], clamp));
  const quote = pop(f, b(1), 10);
  return (
    <Scene accent={C.orange} marquee="ETTAN">
      <Label n="05" color={C.orange}>Ditt mest gillade inlägg</Label>
      <div style={{ fontFamily: display, fontSize: 300, lineHeight: 1, color: C.orange, height: 170, marginTop: 10, overflow: "hidden", transform: `scale(${quote})`, transformOrigin: "left top" }}>”</div>
      <div style={{ fontFamily: body, fontWeight: 700, fontSize: p.hook.length > 40 ? 96 : 124, lineHeight: 1.04, letterSpacing: -3, color: C.paper, minHeight: 400 }}>
        {words.map((w, i) => <span key={i} style={{ opacity: i < shown ? 1 : 0.12 }}>{w} </span>)}
      </div>
      <Fade delay={b(4.5)}>
        <div style={{ fontFamily: mono, fontSize: 26, letterSpacing: 3, color: C.dim, marginTop: 18 }}>{dateSv(p.date).toUpperCase()}</div>
      </Fade>
      <StatRow color={C.orange} delay={b(6)} items={[
        ["Reaktioner", fmt(countUp(f, b(6), b(3), p.reactions))],
        ["Kommentarer", fmt(countUp(f, b(6.4), b(3), p.comments))],
        ["Delningar", fmt(countUp(f, b(6.8), b(3), p.shares))],
      ]} />
    </Scene>
  );
};

// ── 07 Topp tre ─────────────────────────────────────────────────────────────
export const Podium: React.FC = () => {
  const f = useCurrentFrame();
  return (
    <Scene accent={C.pink} marquee="TOPP TRE">
      <Label n="06" color={C.pink}>Din topp tre</Label>
      <div style={{ display: "flex", flexDirection: "column" }}>
        {data.topPosts.slice(0, 3).map((p, i) => {
          const t = ease(f, b(1) + i * b(1.5), 12);
          return (
            <div key={i} style={{ display: "flex", gap: 30, alignItems: "center", padding: "34px 0", borderTop: `1px solid ${C.line}`, opacity: t, transform: `translateY(${(1 - t) * 40}px)` }}>
              <div style={{ fontFamily: display, fontSize: 200, lineHeight: 0.9, width: 200, color: i === 0 ? C.pink : "transparent", WebkitTextStroke: i === 0 ? undefined : `3px ${C.pink}` }}>0{i + 1}</div>
              <div style={{ flex: 1 }}>
                <div style={{ fontFamily: body, fontWeight: 700, fontSize: 46, lineHeight: 1.12, letterSpacing: -0.5, color: C.paper }}>{p.hook}</div>
                <div style={{ fontFamily: mono, fontSize: 28, letterSpacing: 2, color: C.pink, marginTop: 12 }}>{fmt(p.reactions)} REAKTIONER</div>
              </div>
            </div>
          );
        })}
      </div>
    </Scene>
  );
};

// ── 08 Klockan ──────────────────────────────────────────────────────────────
export const Clock: React.FC = () => {
  const f = useCurrentFrame();
  const max = Math.max(...data.hours, 1);
  const H = 420;
  const gap = 6;
  const barW = (INNER - 23 * gap) / 24;
  const hh = `${pad2(data.peakHour)}:00`;
  return (
    <Scene accent={C.blue} marquee="KLOCKAN">
      <Label n="07" color={C.blue}>Dygnet runt</Label>
      <Rise lines={[hh]} size={fit(hh, 420, INNER, 0.5)} color={C.paper} delay={b(0.5)} />
      <Fade delay={b(2)}><Body size={50} color={C.blue}>var din timme i gruppen.</Body></Fade>
      <div style={{ height: H, display: "flex", alignItems: "flex-end", gap, borderBottom: `1px solid ${C.line}`, marginTop: 60 }}>
        {data.hours.map((v, i) => {
          const g = ease(f, b(2) + i * 0.8, 10);
          const night = i < 5;
          return <div key={i} style={{ width: barW, height: Math.max(3, (v / max) * H * g), background: i === data.peakHour ? C.blue : night ? C.orange : "rgba(242,240,234,0.22)" }} />;
        })}
      </div>
      <div style={{ display: "flex", justifyContent: "space-between", fontFamily: mono, fontSize: 24, color: C.dim, marginTop: 10 }}>
        <span>00</span><span>06</span><span>12</span><span>18</span><span>23</span>
      </div>
      <Fade delay={b(6)} style={{ marginTop: 40 }}>
        <Body size={44}><span style={{ color: C.orange }}>{data.night} gånger</span> var du igång mellan midnatt och fem på morgonen.</Body>
      </Fade>
    </Scene>
  );
};

// ── 09 På repeat: en löpsedel per verktyg ───────────────────────────────────
export const Topics: React.FC = () => {
  const f = useCurrentFrame();
  const accents = [C.lime, C.paper, C.lime, C.paper, C.lime, C.paper];
  return (
    <Scene accent={C.lime}>
      <Label n="09" color={C.lime}>På repeat</Label>
      <div style={{ margin: "10px -84px 0", display: "flex", flexDirection: "column", gap: 10 }}>
        {data.topics.slice(0, 6).map((t, i) => {
          const inn = ease(f, b(0.5) + i * b(0.6), 10);
          const dir = i % 2 ? 1 : -1;
          const x = dir * f * 3.2 - (i % 2 ? 1400 : 300);
          const row = Array.from({ length: 6 }, () => t.toUpperCase()).join(" · ");
          return (
            <div key={i} style={{ overflow: "hidden", height: 190, opacity: inn }}>
              <div style={{
                whiteSpace: "nowrap", fontFamily: display, fontSize: 190, lineHeight: 1, transform: `translateX(${x + (1 - inn) * dir * -300}px)`,
                color: i % 2 ? "transparent" : accents[i], WebkitTextStroke: i % 2 ? `3px ${accents[i]}` : undefined,
              }}>{row}</div>
            </div>
          );
        })}
      </div>
    </Scene>
  );
};

// ── 10 Dagarna ──────────────────────────────────────────────────────────────
export const Days: React.FC = () => {
  const f = useCurrentFrame();
  const n = countUp(f, b(0.5), b(3), data.activeDays);
  const tag = ease(f, b(4.5), 8);
  return (
    <Scene accent={C.pink} marquee="DAGAR">
      <Label n="08" color={C.pink}>Du var aktiv i gruppen</Label>
      <Odometer value={n} final={data.activeDays} size={620} color={C.paper} />
      <Rise lines={["dagar."]} size={200} color={C.pink} delay={b(3)} />
      <div style={{ marginTop: 40, alignSelf: "flex-start", overflow: "hidden" }}>
        <div style={{ background: C.pink, color: C.bg, fontFamily: mono, fontWeight: 700, fontSize: 36, letterSpacing: 2, padding: "14px 24px", transform: `translateX(${(tag - 1) * 105}%)` }}>
          LÄNGSTA RAKEN: {data.streak} DAGAR I FÖLJD
        </div>
      </div>
      <StatRow color={C.paper} delay={b(6)} items={[["Ord skrivna", fmt(data.words)], ["På helgen", `${data.weekendPct} %`]]} />
    </Scene>
  );
};

// ── 10 Mest delat ───────────────────────────────────────────────────────────
export const Shared: React.FC = () => {
  const f = useCurrentFrame();
  const ms = data.mostShared ?? { hook: "", shares: 0, date: `${data.year}-01-01` };
  const n = countUp(f, b(0.5), b(2.5), ms.shares);
  return (
    <Scene accent={C.violet} marquee="DELAT">
      <Label n="10" color={C.violet}>Mest delat</Label>
      <div style={{ fontFamily: body, fontWeight: 700, fontSize: 104, lineHeight: 1.04, letterSpacing: -3, color: C.paper }}>
        <Fade delay={b(0.5)}>”{ms.hook}”</Fade>
      </div>
      <div style={{ display: "flex", alignItems: "flex-end", gap: 30, marginTop: 50 }}>
        <Odometer value={n} final={ms.shares} size={460} color={C.violet} />
        <Rise lines={["delningar."]} size={120} color={C.paper} delay={b(3)} />
      </div>
      <Fade delay={b(4.5)}>
        <div style={{ fontFamily: mono, fontSize: 26, letterSpacing: 3, color: C.dim, marginTop: 24 }}>{dateSv(ms.date).toUpperCase()}</div>
      </Fade>
    </Scene>
  );
};

// ── 11 Persona ──────────────────────────────────────────────────────────────
export const Persona: React.FC = () => {
  const f = useCurrentFrame();
  const words = data.persona.lines.map((w) => w.toUpperCase());
  // Några rutor färgförskjutning när titeln landar.
  const split = interpolate(f, [b(1.5), b(1.5) + 8], [18, 0], clamp);
  const size = fit(words.reduce((a, w) => (w.length > a.length ? w : a), ""), 330);
  const title = (color: string, dx: number) => (
    <div style={{ position: dx ? "absolute" : "relative", inset: 0, transform: `translateX(${dx}px)`, mixBlendMode: dx ? "screen" : "normal" }}>
      <Rise lines={words} size={size} color={color} delay={b(1)} stagger={3} lineHeight={0.86} />
    </div>
  );
  return (
    <Scene accent={C.lime} marquee={data.persona.lines[0].replace(/-$/, "").toUpperCase()}>
      <Label n="11" color={C.lime}>{`Din roll i ${data.group} ${data.year}`}</Label>
      <div style={{ position: "relative" }}>
        {split > 0.5 && title(C.orange, -split)}
        {split > 0.5 && title(C.blue, split)}
        {title(C.lime, 0)}
      </div>
      <Fade delay={b(3.5)} style={{ marginTop: 40 }}>
        <Body size={54}>{data.persona.line}</Body>
      </Fade>
    </Scene>
  );
};

// ── 12 Slut ─────────────────────────────────────────────────────────────────
export const Outro: React.FC = () => (
  <Scene accent={C.orange} marquee={String(data.year + 1)}>
    <Label color={C.orange}>Tack för att ni läser, svarar och bråkar</Label>
    <Rise lines={["Vi ses", `${data.year + 1}.`]} size={fit("VI SES", 380)} color={C.paper} delay={b(0.5)} stagger={3} outline={[false, true]} />
    <Fade delay={b(2.5)} style={{ marginTop: 36 }}>
      <div style={{ fontFamily: mono, fontWeight: 700, fontSize: 34, letterSpacing: 4, color: C.orange }}>— {data.name.toUpperCase()}</div>
    </Fade>
  </Scene>
);

// Längder i taktslag. Mallen är satt för ett 116 slag långt spår (29 takter, ca 55 s vid 127 BPM) med
// delar vid slag 16, 32, 60, 80 och 96. Byt spår → läs dess delar (Suno audio-analysis) och flytta klippen dit;
// summan ska vara spårets antal slag. Se references/music.md i skillen.
// Utan "mest delat" (ingen skrapa med delningar) faller den scenen bort och personan tar dess slag.
export const SCENES: [React.FC, number][] = [
  [Intro, 8], [Posts, 8], [Comments, 8], [Received, 8], [Monthly, 10], [TopPost, 10],
  [Podium, 8], [Clock, 10], [Days, 10], [Topics, 8],
  ...(data.mostShared ? ([[Shared, 8], [Persona, 12]] as [React.FC, number][]) : ([[Persona, 20]] as [React.FC, number][])),
  [Outro, 8],
];
