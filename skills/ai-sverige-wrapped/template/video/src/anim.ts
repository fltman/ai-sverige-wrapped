import { Easing, interpolate, spring } from "remotion";
import { FPS } from "./config";

export const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

// Pop in with a slight overshoot.
export const pop = (frame: number, delay = 0, damping = 12) =>
  spring({ frame: frame - delay, fps: FPS, config: { damping, stiffness: 180, mass: 0.6 } });

// 0→1 over `dur` frames, ease out.
export const ease = (frame: number, start: number, dur: number) =>
  interpolate(frame, [start, start + dur], [0, 1], { ...clamp, easing: Easing.out(Easing.cubic) });

// Count-up that slows into the final number.
export const countUp = (frame: number, start: number, dur: number, to: number) =>
  to * interpolate(frame, [start, start + dur], [0, 1], { ...clamp, easing: Easing.out(Easing.poly(5)) });  // poly, not exp: exp stops at 99.9 % and shows the wrong number
