// Timing: every scene is measured in beats, so the film locks to the track.
// Set bpm + firstBeat from the chosen Suno take (audio-analysis), and music to its file in public/.
export const FPS = 30;
export const WIDTH = 1080;
export const HEIGHT = 1920; // 9:16 — Reels/Stories och mobilflödet
export const config = {
  // Sätt från det valda spårets analys (Suno audio-analysis: bpm, första slagets tid). music = fil i public/.
  bpm: 127.2,
  firstBeat: 0,
  music: null as string | null, // t.ex. "music/track.wav"
  musicGainDb: 0,
};
export const framesPerBeat = () => (60 / config.bpm) * FPS;
export const beats = (n: number) => Math.round(n * framesPerBeat());
