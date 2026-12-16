import React from "react";
import { Composition } from "remotion";
import { FPS, HEIGHT, WIDTH } from "./config";
import { SCENES } from "./scenes";
import { totalFrames, Wrapped } from "./Wrapped";

export const Root: React.FC = () => (
  <>
    <Composition id="Wrapped" component={Wrapped} durationInFrames={totalFrames()} fps={FPS} width={WIDTH} height={HEIGHT} />
    {/* One composition per scene, for stills while designing. */}
    {SCENES.map(([Scene], i) => (
      <Composition key={i} id={`S${String(i + 1).padStart(2, "0")}`} component={Scene} durationInFrames={300} fps={FPS} width={WIDTH} height={HEIGHT} />
    ))}
  </>
);
