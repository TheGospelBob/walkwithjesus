# Narration credits and licenses

## Text
King James Version (1611/1769). Public domain.

## AI voices
The George, Michael, Emma and Hope recordings in `kjv/` were generated with **Kokoro-82M** text-to-speech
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
In Hope's Luke 1, "Gabriel" is given as phonemes (GAY-bree-el, the usual US English way; Bobby, 2026-12-18)
in verses 19 and 26, which were spoken again and spliced into the chapter.
AI chapters so far: Matthew 1, 2, 3 and 4, Mark 1, Luke 1, 2 and 5.

Not used: Coqui XTTS (its model license forbids commercial use).

## Human readers (LibriVox)
These chapter recordings are by LibriVox volunteers. All LibriVox recordings are in the
public domain (https://librivox.org/pages/public-domain/), so they can be shipped with the
game, including commercially. Credit to the readers is a courtesy, not a requirement.

| Narrator | Chapter | Source |
|---|---|---|
| Michael Packard | Matthew 4 | *Bible (KJV) NT 01: Matthew*, https://librivox.org/matthew-king-james-version/ (file `matthew_04_kjv_64kb.mp3`, https://archive.org/details/matthew_kjv_mp_librivox) |
| Sundiata | Mark 1 | *Bible (KJV) NT 02: Mark*, https://librivox.org/gospel-of-mark-king-james-version/ (file `gospelofmark_01_kjv_64kb.mp3`, chapters 1 and 2, https://archive.org/details/mark_kjv_sw_librivox) |
| Greg Giordano | Mark 1 | *Bible Passages Collection 001*, https://librivox.org/bible-passages-collection-001/ (file `bpc001_18_mark1kjv_gg_64kb.mp3`, https://archive.org/details/bpc001_1609_librivox) |

How they were prepared: each file was trimmed to the chapter itself (the LibriVox spoken
introduction and closing were cut, and Sundiata's file was cut at the start of chapter 2),
normalized to about the same loudness as the AI voices, and saved as 64 kbps mono MP3.
The verse start times in `index.json` were found with Windows speech recognition matched
against the KJV text, then checked by hand. Sundiata's reading leaves out Mark 1:26, so
that verse is not highlighted when he reads.

Each reader recorded only one of the two chapters. When the chosen reader hasn't recorded
the chapter on screen, the game plays another LibriVox reader for it (Michael Packard for
Matthew 4, Sundiata for Mark 1) and the credit line names who is reading.

## Adding a translation
Add a folder `data/audio/<translation id>/<narrator>/` and a matching entry under
`translations` in `index.json`. Copyrighted translations (NIV, NLT) need the publisher's
permission before any audio of them is made.

## Music
`music/title-theme.mp3`: "Walk with Jesus - Main Menu" (instrumental version of the theme, 2026-12-10), made by the game's creator. Loops on the title screen. (Cover art and tags removed, audio unchanged.)
`music/morning-in-nazareth.mp3`: "Morning in Nazareth" (3:12 version, 2026-12-09), made by the game's creator with Suno. Used as the village overworld song in every Nazareth chapter.
(re-encoded to 128 kbps, cover art removed). Commercial use depends on the Suno plan the song
was made on (paid plans grant ownership of the output; free-plan songs are non-commercial).
`music/moonlit-caravan-0.mp3` to `-6.mp3`: "Moonlit Caravan Dash" (1:06, 2026-12-26), made by the game's creator with Suno. Loops during the runs of The Flight to Egypt; 0 is the original tempo and 1 to 6 are quicker copies at the same pitch (up to 1.3 times), played as the cart speeds up (first bars lifted a little and the end blended into the start for the loop, 128 kbps, cover art and tags removed). Same Suno plan note as above.
`music/credits.mp3`: "Walk with Jesus — Main Title Theme" (3:28, 2026-12-10), made by the game's creator with Suno. The credits (`../credits/credits-v3.m4a`, js/credits.js) play its opening after the last chapter (re-encoded to 128 kbps, cover art and tags removed). Same Suno plan note as above.
`music/spinning-song.mp3`: "Spinning song" (2026-12-12), made by the game's creator with Suno. The spinning rhythm game at the weaver's house uses its first 62 s (fade at the end, 128 kbps, cover art removed); the notes follow its 105 BPM beat. Same Suno plan note as above.

## Voice
`voice/gospelbob-prayer.mp3`: Gospel Bob's closing prayer, recorded by the game's creator, Bobby Kraft (2026-12-12). Trimmed, loudness-normalized, 96 kbps mono.

## Button sounds
`sfx/sd-squelchy.mp3` (the title menu clicks) is from **Button Sounds** by Josh W. Comeau
(https://buttons.joshwcomeau.com, npm package `button-sounds` 1.0.2), released under the MIT License:

> MIT License
>
> Copyright (c) 2026-present Josh Comeau
>
> Permission is hereby granted, free of charge, to any person obtaining a copy of this software and associated documentation files (the "Software"), to deal in the Software without restriction, including without limitation the rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, and to permit persons to whom the Software is furnished to do so, subject to the following conditions:
>
> The above copyright notice and this permission notice shall be included in all copies or substantial portions of the Software.
>
> THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.
- `../flight/verse-13.mp3`, `verse-14.mp3`: Hope reading parts of Matthew 2:13 and 2:14 (KJV), cut from `kjv/heart/matthew-2.mp3` for the resting places in The Flight to Egypt.
- `../joseph/n19.mp3`, `n20.mp3`: Hope reading Matthew 1:19 and the start of 1:20 (KJV), cut from `kjv/heart/matthew-1.mp3`; `../joseph/n30.mp3` to `n35.mp3`: Luke 1:30-35, cut from `kjv/heart/luke-1.mp3`; for the walk home in Joseph's Dream.
- `../joseph/i2.mp3`, `i6.mp3`: Isaiah 9:2 and 9:6 (KJV) in the same voice, made with Kokoro (af_heart, speed 0.9).
