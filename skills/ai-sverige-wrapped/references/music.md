# Music: one Suno track, cut on its beats

Use Suno's own MCP connector (`mcp__suno__*`, a suno.com sign-in). Never use third-party Suno APIs.

## Generate (costs song credits: 2 takes per call)
`audio-create` with `instrumental: true`, `duration: 55`, a `negative_style` that rules out slow starts, and section tags so it **starts on the drop**: no intro, no build-up. On a phone you have two seconds before people swipe.

Style that worked (2026):
```
driving electro house, 126 bpm, punchy four-on-the-floor kick from the first beat, rolling analog bassline,
bright plucked synth hook, sidechained chords, clap on 2 and 4, Scandinavian club energy, tight and physical,
no intro, no build-up, no ambient pads, instrumental
```
lyrics: `[Drop] [Main Hook] [Drop] [Break] [Drop] [Outro]` (one per line). negative_style: `ambient, new age, long intro, slow build, vocals, cinematic`.

Wait with `audio-wait` (`until: "complete"`), then tell the user both takes (length and song_url). ⛔ The user picks one.

## Analyse (free)
`audio-analysis <id>`: poll until `status` is `complete`. You get every beat (`time_s`, `bar_position`), `bpm`, `sections` (start/end in seconds, repeated labels = same material) and the key.
- `config.ts`: `bpm` = 60 / mean beat interval, `firstBeat` = the first beat's `time_s`.
- Number of beats = the track's length in beats. The scenes in `SCENES` must add up to it.
- Section starts in beats = `(start_s - firstBeat) / (60 / bpm)`. Put scene cuts on them, and put the strongest scene (the persona) on the last drop.

## Download (⛔ costs a download credit)
`audio-download` without `confirm` first. It answers `requires_credit` with the number left: ask the user, then call again with `confirm: true`, format `wav`. The signed URL expires in about an hour. Save the file as `music/track-<id>.wav` and copy it to `video/public/music/track.wav`. Both are gitignored.

## Master
Render, measure with `ebur128`, then adjust the gain to reach −14 LUFS integrated. The 2026 film needed +1.3 dB (−15.3 → −14.1 LUFS, peak −2.3 dBFS). Add `-movflags +faststart`.
