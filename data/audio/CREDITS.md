# Narration credits and licenses

## Text
King James Version (1611/1769). Public domain.

## Voices
The chapter recordings in `kjv/` were generated with **Kokoro-82M** text-to-speech
(model by hexgrad, Apache License 2.0), run with the `kokoro-onnx` package (MIT License)
and its v1.0 model and voice files. Kokoro's voices are released under Apache 2.0, so these
recordings can be shipped with the game, including commercially.

| Narrator | Kokoro voice | Accent |
|---|---|---|
| George | bm_george | British |
| Michael | am_michael | American |
| Emma | bf_emma | British |
| Hope | af_heart | American |

How they were made: each verse was spoken separately at 0.9x speed with a short pause between
verses, then joined into one MP3 per chapter (48 kbps mono). The verse start times are in
`index.json`, so the chapter page can highlight each verse as it is read. A few names were
spelled out phonetically for the voice (Esaias, Zabulon, Nephthalim, Capernaum, Zebedee, Decapolis).

Not used: Coqui XTTS (its model license forbids commercial use).

## Adding a translation
Add a folder `data/audio/<translation id>/<narrator>/` and a matching entry under
`translations` in `index.json`. Copyrighted translations (NIV, NLT) need the publisher's
permission before any audio of them is made.
