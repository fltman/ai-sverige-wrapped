import React from "react";
import { AbsoluteFill, Easing, interpolate, useCurrentFrame } from "remotion";
import { clamp, ease } from "./anim";
import { framesPerBeat, WIDTH } from "./config";
import { body, C, display, mono } from "./theme";

export const PAD = 84;
export const INNER = WIDTH - PAD * 2;

// Anton runs about 0.5 em per character (digits a touch wider); shrink to fit the width.
export const fit = (text: string, max: number, width = INNER, perChar = 0.5) =>
  Math.min(max, width / Math.max(1, text.length * perChar));

// Scenes start on a beat, so the local frame carries the beat phase.
// A small kick on every beat, a bigger one on every fourth.
export const usePunch = (beat = 0.008, bar = 0.022) => {
  const f = useCurrentFrame();
  const fpb = framesPerBeat();
  const n = Math.floor(f / fpb);
  const t = f - n * fpb;
  return 1 + (n % 4 === 0 ? bar : beat) * Math.exp(-t / 3);
};

// Huge outlined words drifting behind the content.
const Marquee: React.FC<{ word: string; color: string }> = ({ word, color }) => {
  const f = useCurrentFrame();
  const row = Array.from({ length: 6 }, () => word).join("  ");
  return (
    <AbsoluteFill style={{ opacity: 0.13 }}>
      {[0, 1, 2, 3, 4].map((i) => (
        <div key={i} style={{
          position: "absolute", top: 20 + i * 400, left: 0, whiteSpace: "nowrap",
          fontFamily: display, fontSize: 380, lineHeight: 1, color: "transparent", WebkitTextStroke: `3px ${color}`,
          transform: `translateX(${(i % 2 ? -1 : 1) * (f * 2.2) - 600 - i * 230}px)`,
        }}>{row}</div>
      ))}
    </AbsoluteFill>
  );
};

// Every scene: black stage, its accent colour as a curtain that lifts on the cut, a drifting word behind.
export const Scene: React.FC<{ accent: string; marquee?: string; children: React.ReactNode; justify?: "center" | "flex-start" | "flex-end" }> = ({
  accent, marquee, children, justify = "center",
}) => {
  const f = useCurrentFrame();
  const punch = usePunch();
  const lift = interpolate(f, [1, 9], [0, -102], { ...clamp, easing: Easing.in(Easing.cubic) });
  return (
    <AbsoluteFill style={{ background: C.bg, overflow: "hidden" }}>
      {marquee && <Marquee word={marquee} color={accent} />}
      <AbsoluteFill style={{ padding: `190px ${PAD}px 210px`, display: "flex", flexDirection: "column", justifyContent: justify, transform: `scale(${punch})` }}>
        {children}
      </AbsoluteFill>
      <AbsoluteFill style={{ background: accent, transform: `translateY(${lift}%)` }} />
    </AbsoluteFill>
  );
};

// Small mono label: "02 — IMPRESSIONS".
export const Label: React.FC<{ n?: string; children: React.ReactNode; color: string; delay?: number }> = ({ n, children, color, delay = 6 }) => {
  const f = useCurrentFrame();
  const t = ease(f, delay, 10);
  const text = `${n ? n + " — " : ""}${children}`.toUpperCase();
  const shown = text.slice(0, Math.round(text.length * t)); // typed on
  return (
    <div style={{ fontFamily: mono, fontWeight: 700, fontSize: 28, letterSpacing: 4, color, display: "flex", alignItems: "center", gap: 16, marginBottom: 26, minHeight: 34 }}>
      <span style={{ width: 16, height: 16, background: color, display: "inline-block", opacity: t }} />
      {shown}
    </div>
  );
};

// Lines rise out of a mask one after another.
export const Rise: React.FC<{ lines: string[]; size: number; color: string; delay?: number; stagger?: number; font?: string; lineHeight?: number; outline?: boolean[] }> = ({
  lines, size, color, delay = 0, stagger = 4, font = display, lineHeight = 0.92, outline = [],
}) => {
  const f = useCurrentFrame();
  return (
    <div style={{ fontFamily: font, fontSize: size, lineHeight, textTransform: font === display ? "uppercase" : "none" }}>
      {lines.map((l, i) => {
        const t = ease(f, delay + i * stagger, 11);
        return (
          // Masken får plats för prickar och ringar över versalerna (Å Ä Ö) utan att raderna glider isär.
          <div key={i} style={{ overflow: "hidden", paddingBottom: size * 0.04, paddingTop: size * 0.16, marginTop: -size * 0.16 }}>
            <div style={{
              transform: `translateY(${(1 - t) * 105}%)`, whiteSpace: "nowrap",
              color: outline[i] ? "transparent" : color, WebkitTextStroke: outline[i] ? `${Math.max(2, size / 70)}px ${color}` : undefined,
            }}>{l}</div>
          </div>
        );
      })}
    </div>
  );
};

export const Fade: React.FC<{ delay: number; children: React.ReactNode; dy?: number; style?: React.CSSProperties }> = ({ delay, children, dy = 20, style }) => {
  const f = useCurrentFrame();
  const t = ease(f, delay, 12);
  return <div style={{ opacity: t, transform: `translateY(${(1 - t) * dy}px)`, ...style }}>{children}</div>;
};

// A rolling counter, like a mechanical odometer: the last digit turns continuously, every higher wheel
// stands still and only rolls over while the wheel below it goes from 9 to 0. At the final value every wheel rests on a digit.
export const Odometer: React.FC<{ value: number; final: number; size: number; color: string; suffix?: React.ReactNode }> = ({ value, final, size, color, suffix }) => {
  // Svensk tusentalsavgränsning är ett (hårt) mellanslag; den står still medan hjulen rullar.
  const text = Math.round(final).toLocaleString("sv-SE").replace(/\s/g, "\u2009");
  let place = text.replace(/\D/g, "").length;
  const h = size * 1.02;
  return (
    <div style={{ fontFamily: display, fontSize: size, lineHeight: 1, color, display: "flex", height: h, overflow: "hidden", alignItems: "flex-start" }}>
      {[...text].map((ch, i) => {
        if (!/\d/.test(ch)) return <span key={i} style={{ width: size * 0.12 }} />;
        place--;
        const unit = Math.pow(10, place);
        const below = value % unit; // what the lower wheels show
        const carry = place === 0 ? value % 1 : Math.min(1, Math.max(0, below - (unit - 1)));
        const wheel = (Math.floor(value / unit) % 10) + carry;
        return (
          <span key={i} style={{ display: "inline-block", height: h, overflow: "hidden" }}>
            <span style={{ display: "flex", flexDirection: "column", alignItems: "center", transform: `translateY(${-wheel * h}px)` }}>
              {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 0].map((d, k) => <span key={k} style={{ height: h }}>{d}</span>)}
            </span>
          </span>
        );
      })}
      {suffix}
    </div>
  );
};

// A row of mono stats split by hairlines.
export const StatRow: React.FC<{ items: [string, string][]; color: string; delay: number }> = ({ items, color, delay }) => (
  <div style={{ display: "flex", borderTop: `1px solid ${C.line}`, marginTop: 44 }}>
    {items.map(([label, value], i) => (
      <Fade key={i} delay={delay + i * 3} style={{ flex: 1, padding: "22px 0 0", paddingLeft: i ? 26 : 0, borderLeft: i ? `1px solid ${C.line}` : undefined }}>
        <div style={{ fontFamily: mono, fontWeight: 500, fontSize: 24, letterSpacing: 3, color: C.dim }}>{label.toUpperCase()}</div>
        <div style={{ fontFamily: display, fontSize: 76, color, lineHeight: 1.1 }}>{value}</div>
      </Fade>
    ))}
  </div>
);

export const Body: React.FC<{ children: React.ReactNode; size?: number; color?: string; style?: React.CSSProperties }> = ({ children, size = 44, color = C.paper, style }) => (
  <div style={{ fontFamily: body, fontWeight: 500, fontSize: size, lineHeight: 1.25, color, letterSpacing: -0.5, ...style }}>{children}</div>
);
