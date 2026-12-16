import React from "react";
import { AbsoluteFill, Audio, Sequence, staticFile, useCurrentFrame } from "remotion";
import { config, FPS, framesPerBeat, HEIGHT, WIDTH } from "./config";
import { data } from "./data";
import { PAD } from "./kit";
import { SCENES } from "./scenes";
import { C, mono } from "./theme";

// Scene starts come from the running beat count, so rounding never drifts off the grid.
const at = (beat: number) => Math.round(beat * framesPerBeat());
export const totalFrames = () => at(SCENES.reduce((s, [, n]) => s + n, 0));
const starts = () => {
  let beat = 0;
  return SCENES.map(([, n]) => { const s = at(beat); beat += n; return [s, at(beat)] as const; });
};

// Moving film grain and a soft vignette over everything.
const Grain: React.FC = () => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      <svg width={WIDTH} height={HEIGHT} style={{ position: "absolute", opacity: 0.11, mixBlendMode: "overlay" }}>
        <filter id="grain">
          <feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="2" seed={f % 12} stitchTiles="stitch" />
          <feColorMatrix type="saturate" values="0" />
        </filter>
        <rect width="100%" height="100%" filter="url(#grain)" />
      </svg>
      <AbsoluteFill style={{ background: "radial-gradient(ellipse at center, rgba(0,0,0,0) 55%, rgba(0,0,0,0.45) 100%)" }} />
    </AbsoluteFill>
  );
};

// Fixed frame: name and year on top, one progress segment per scene at the bottom, like stories.
const Hud: React.FC = () => {
  const f = useCurrentFrame();
  const segs = starts();
  const style: React.CSSProperties = { fontFamily: mono, fontWeight: 500, fontSize: 24, letterSpacing: 4, color: C.paper, opacity: 0.75 };
  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      <div style={{ position: "absolute", top: 56, left: PAD, right: PAD, display: "flex", justifyContent: "space-between", ...style }}>
        <span>{data.name.toUpperCase()}</span>
        <span>{data.group.toUpperCase()} · {data.year}</span>
      </div>
      <div style={{ position: "absolute", bottom: 64, left: PAD, right: PAD, display: "flex", gap: 8 }}>
        {segs.map(([s, e], i) => {
          const p = Math.max(0, Math.min(1, (f - s) / (e - s)));
          return (
            <div key={i} style={{ flex: 1, height: 5, background: "rgba(242,240,234,0.2)" }}>
              <div style={{ width: `${p * 100}%`, height: "100%", background: C.paper }} />
            </div>
          );
        })}
      </div>
      <div style={{ position: "absolute", bottom: 86, right: PAD, ...style, fontSize: 22 }}>
        {String(Math.min(segs.length, segs.findIndex(([, e]) => f < e) + 1 || segs.length)).padStart(2, "0")}/{segs.length}
      </div>
    </AbsoluteFill>
  );
};

// Marked on every frame while the numbers are placeholders, so a sample film can never be posted by mistake.
const SampleStamp: React.FC = () =>
  data.sample ? (
    <div style={{ position: "absolute", top: 120, right: -70, transform: "rotate(35deg)", background: C.orange, color: C.paper, fontFamily: mono, fontWeight: 700, fontSize: 28, padding: "8px 110px", letterSpacing: 4 }}>
      EXEMPELDATA
    </div>
  ) : null;

export const Wrapped: React.FC = () => (
  <AbsoluteFill style={{ background: C.bg }}>
    {SCENES.map(([Scene], i) => {
      const [s, e] = starts()[i];
      return (
        <Sequence key={i} from={s} durationInFrames={e - s}>
          <Scene />
        </Sequence>
      );
    })}
    <Grain />
    <Hud />
    <SampleStamp />
    {config.music && (
      <Audio src={staticFile(config.music)} startFrom={Math.round(config.firstBeat * FPS)} volume={(f) => Math.pow(10, config.musicGainDb / 20) * Math.min(1, (totalFrames() - f) / 20)} />
    )}
  </AbsoluteFill>
);
