# Background audio

The game plays these files in a loop and fades between them. A missing file stays silent.

| File                     | When it plays                                    |
| ------------------------ | ------------------------------------------------ |
| `music/day.mp3`          | On the street and at work, until you get home    |
| `music/evening.mp3`      | At home until 22:00                              |
| `music/night.mp3`        | From 22:00 to midnight                           |
| `ambience/street.mp3`    | Cards on the street                              |
| `ambience/work.mp3`      | Cards at the office                              |
| `ambience/home.mp3`      | Cards at home until 19:00                        |
| `ambience/home-rain.mp3` | Cards at home after 19:00, when the storm starts |

The four ambience loops are synthesized by `scripts/make-ambience.py` (NumPy and SciPy: filtered noise, hum, passing cars, rain and one far thunder), then levelled with ffmpeg `loudnorm`: street −22, work −26, home −30 and home-rain −21 LUFS. A real recording can replace any of them under the same name.

Use MP3 files without vocals. Before adding a track, level it and make its end blend into its start so the loop has no seam (the tracks here were made with ffmpeg `loudnorm` and a 3 second `acrossfade` from the end into the start).

## Sound effects

These play once, not in a loop.

| File            | When it plays                                       | Source                                     |
| --------------- | --------------------------------------------------- | ------------------------------------------ |
| `sfx/glass.mp3` | The screen breaks at the moment of death (3D glass) | Pixabay, under the Pixabay Content License |

`glass.mp3` was cut to its first 2.3 seconds, with a 110 Hz high-pass, a fade-out from 1.6 s and `loudnorm` to −16 LUFS. If it is missing, the death moment uses the built-in synthesized impact.
