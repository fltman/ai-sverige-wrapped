import { loadFont as loadDisplay } from "@remotion/google-fonts/Anton";
import { loadFont as loadBody } from "@remotion/google-fonts/SpaceGrotesk";
import { loadFont as loadMono } from "@remotion/google-fonts/JetBrainsMono";

// Anton: condensed poster type for the numbers and headlines.
export const display = loadDisplay().fontFamily;
export const body = loadBody("normal", { weights: ["500", "700"], subsets: ["latin"] }).fontFamily;
export const mono = loadMono("normal", { weights: ["500", "700"], subsets: ["latin"] }).fontFamily;

export const C = {
  bg: "#0B0B0C",
  paper: "#F2F0EA",
  dim: "#7A7873",
  line: "rgba(242,240,234,0.18)",
  lime: "#C6FF00",
  orange: "#FF4D1A",
  blue: "#3D5AFE",
  pink: "#FF5FD2",
  violet: "#9B8CFF",
};
