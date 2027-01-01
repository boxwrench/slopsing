# Slopsing

Type any words and a row of badly generated, carefully painted creatures sings them in harmony.

**[Open Slopsing](https://boxwrench.github.io/slopsing/)**

Nothing is recorded and no AI voice is involved. Every voice is simulated air pushed through a simulated throat.

## The idea

When the camera took over realism, the Impressionists painted what looking feels like instead. Slopsing takes the same abstract view of nature, twice over. The creatures are animals half-remembered in brush dabs. The voices are not a copy of anyone: they are the idea of a throat, reduced to air, folds, tongue and lips, and left to sing.

## Thank you, CHIMERA

Slopsing exists because of **[CHIMERA](https://github.com/jamesondh/chimera-vocal-synth)** by **Jameson Hodge**, a model of the human voice with lungs, vocal folds, tongue and lips. Every sung note, spoken word, beatbox hit, meow and trumpet here comes from that engine. The lyric fitting and three of the tunes (Joyful, Somber and Playful) are adapted from it too.

Thank you, Jameson, for building it and for sharing it under the MIT licence. If you like the voices, go and star the original.

## What you can do

- **Sing:** type words, pick a tune, press Sing these words.
- **Talk:** press Just say it. Choose who talks, their mood, pitch and pace.
- **Share:** copy a link that holds the whole song. Whoever opens it can play it and change their own copy.
- **Build more:** change the singers, write your own tune on a grid, or play a creature live like a piano.
- **Keep it:** save songs in your browser, or download an MP3, a video or the painting.

## Run it on your computer

Double-click index.html. Or, to run it the way it runs online:

    python3 -m http.server 8765

Then open http://localhost:8765.

There is no build step and nothing to install.

## Put it on GitHub Pages

1. Push this folder to a GitHub repository.
2. In the repository, open **Settings**, then **Pages**.
3. Under **Build and deployment**, choose **Deploy from a branch**, then pick `main` and `/ (root)`, and save.

After a minute or two the page is at `https://YOUR-NAME.github.io/YOUR-REPO/`.

## Build more in code

Almost everything you would want to add is a line or two in [js/data.js](js/data.js).

**A tune:** add an entry to `TUNES`. This is a complete one:

    hill: {name: 'Up the Hill', bpm: 100, bar: 4, pickup: 0,
      words: 'Up the hill we go\nDown again too slow',
      phrases: [[[60,1],[62,1],[64,1],[65,1],[67,4]],
                [[67,1],[65,1],[64,1],[62,1],[60,4]]],
      chords: [[0,'M',4],[0,'M',4],[7,'M',4],[0,'M',4]]},

Notes are `[MIDI pitch, beats]`, where 60 is middle C. Chords are `[root, 'M' or 'm', beats]`, where the root runs from 0 for C to 11 for B. The chord beats must add up to the same total as the note beats. `pickup` is how many beats come before the first full bar.

**A singer:** copy an entry in `SINGERS` under a new key and change the numbers. `length` is the size of the throat, `mid` the middle of the singing range, `say` the talking pitch in Hz, and `tension`, `air`, `rough` and `bright` go from 0 to 1. Then add a painting under the same key in `LOOKS` in [js/creatures.js](js/creatures.js). Copying another creature and changing its colours is a good start.

**A talking mood:** add an entry to `MOODS`.

Then check your work with [Node.js](https://nodejs.org):

    node tests/check.js

It checks that the beats add up and every singer has a painting, then sings every tune through the real engine.

## What is where

| File | What it does |
| --- | --- |
| index.html | The page, its styles and the manifesto |
| js/data.js | Tunes, singers' voices, parts, beats, moods and the home-made tune builder |
| js/creatures.js | The paintings: each creature, the lagoon and the lily pads |
| js/worker.js | Turns words into parts and renders each singer with the engine, in Web Workers |
| js/app.js | Playback, mixing, controls, animation, sharing, the shelf and downloads |
| chimera.wasm | The CHIMERA voice engine, compiled for the browser |
| words.txt | The CMU Pronouncing Dictionary |
| licenses.txt | Notices for the two files above. Keep this if you share the project |
| js/offline.js | The engine and dictionary packed up for double-clicking index.html. Online visitors never download it |
| tests/pack-offline.js | Remakes js/offline.js after the engine or dictionary changes |
| tests/check.js | The check described above |

## Good to know

- Saved songs stay in your own browser. Use a link to send one to somebody.
- The two typefaces load from Google Fonts.
- MP3 export loads the lamejs encoder (LGPL) from cdnjs the first time it is used. Videos are MP4 or WebM depending on the browser.

## Rebuild the engine

chimera.wasm is unmodified CHIMERA, built from commit
15fe6d2d8013102733edef6a024a8bc6692c53df
of https://github.com/jamesondh/chimera-vocal-synth:

    rustup target add wasm32-unknown-unknown
    cargo build -p chimera-wasm --release --target wasm32-unknown-unknown

Copy target/wasm32-unknown-unknown/release/chimera_wasm.wasm here as chimera.wasm, then run `node tests/pack-offline.js`.

## Credits

- Voices: [CHIMERA](https://github.com/jamesondh/chimera-vocal-synth) by Jameson Hodge, MIT licence.
- Pronunciations: the CMU Pronouncing Dictionary, Carnegie Mellon University.

The full notices are in [licenses.txt](licenses.txt).
