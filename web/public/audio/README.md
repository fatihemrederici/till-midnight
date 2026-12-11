# Background audio

The game plays these files in a loop and fades between them. A missing file stays silent.

| File                  | When it plays                                 |
| --------------------- | --------------------------------------------- |
| `music/day.mp3`       | On the street and at work, until you get home |
| `music/evening.mp3`   | At home until 22:00                           |
| `music/night.mp3`     | From 22:00 to midnight                        |
| `ambience/street.mp3` | Cards on the street                           |
| `ambience/work.mp3`   | Cards at the office                           |
| `ambience/home.mp3`   | Cards at home                                 |

`street` and `work` are real recordings from Pixabay (Pixabay Content License), cut into seamless loops and levelled with ffmpeg `loudnorm`: street −22 and work −26 LUFS. `home` is still synthesized by `scripts/make-ambience.py` (filtered noise and a fridge hum, −30 LUFS) until a recording replaces it under the same name.

A chapter can have its own ambience in `ambience/<chapter>/`, chosen per place and per card in `src/audio/chapterAmbience.ts`. A missing file falls back to the chapter's place, then to the shared one above. The Last Flight has `airport`, `cabin`, `sirens`, `rain`, `bar`, `rooftop`, `fire` and `outside` (Pixabay, seamless loops, −21 to −26 LUFS), and `room-planes` for the open window of the high room (the room tone with a recorded take-off rising through it, −24 LUFS); `hotel`, `taxi` and `boiler` are planned and fall back until they exist. The Countdown has `supermarket`, `winter-street`, `cold-room`, `party`, `evening` (the city before midnight with firecrackers and a distant dog mixed in), `square` (a short crowd recording stitched longer, with fireworks), `smoke-alarm` (a chirp every twelve seconds over the room tone), `tram` and `dog-night`; the morning at home keeps the shared `home`.

Use MP3 files without vocals. Before adding a track, level it and make its end blend into its start so the loop has no seam (the tracks here were made with ffmpeg `loudnorm` and a 3 second `acrossfade` from the end into the start).

## Sound effects

Most short sounds are real recordings from Pixabay (Pixabay Content License). Each one is cut from its first hit, peaked at −1 dBFS and played a little faster or slower and louder or softer every time, so no sound repeats exactly. The code sets each one's volume. If a file is missing, or has not loaded yet, the game plays the sound it makes in code instead, so it is never silent.

| File                                      | When it plays                                                                                                                        |
| ----------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------ |
| `sfx/swipe.mp3`                           | The card flying away                                                                                                                 |
| `sfx/tick.mp3`                            | The clock moving on with every card                                                                                                  |
| `sfx/thud.mp3`                            | Mind or Body dropping                                                                                                                |
| `sfx/heartbeat.mp3`                       | The heartbeat when a meter is at its last point                                                                                      |
| `sfx/drone.mp3`                           | The low hum under danger (a seamless loop)                                                                                           |
| `sfx/message.mp3`                         | A text message on the phone                                                                                                          |
| `sfx/clock-tick.mp3`                      | A countdown: the tick                                                                                                                |
| `sfx/clock-tock.mp3`                      | A countdown: the tock                                                                                                                |
| `sfx/bell.mp3`                            | The last hour starting at 23:00                                                                                                      |
| `sfx/vision-hit.mp3`                      | Every cut of the visions                                                                                                             |
| `sfx/vision-fd-1.mp3` … `vision-fd-5.mp3` | The five cuts of The First Day's vision, one sound each, under a softer hit. The Last Flight has `vision-lf-1` … `vision-lf-4` (engine hum, a cracking pipe, sparks, the explosion) and plays the boom on its last line; The Countdown has `vision-nye-1` … `vision-nye-4` (the crowd, the crowd up close, the last three of the countdown, the ice and the falling rack) |
| `sfx/vision-end.mp3`                      | The last frame of the opening vision, and of a near miss                                                                             |
| `sfx/win.mp3`                             | The survival screen                                                                                                                  |
| `sfx/glass.mp3`                           | The screen breaking at the moment of death (3D glass)                                                                                |

`glass.mp3` was cut to its first 2.3 seconds, with a 110 Hz high-pass, a fade-out from 1.6 s and `loudnorm` to −16 LUFS. If it is missing, the death moment uses the built-in synthesized impact.

Still made in code: the swipe tick at the decision line, the rising breath, the trap creak, TV static, news and call alerts, the low battery beep, eyelids and breaths, the stamp, the death and rewind sounds, and the ear ringing.
