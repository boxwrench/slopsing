![A choir of painted creatures singing in a lily pond at sunset, their voices drifting into the sky as ribbons of paint](images/hero.jpg)

# Slopsing

**[Open Slopsing](https://boxwrench.github.io/slopsing/)** and type any words. A row of painted creatures sings them in harmony.

## In defence of slop, about half seriously

In 1874 the critic Louis Leroy looked at Monet's painting of a foggy harbour and wrote that unfinished wallpaper was more finished than this. Monet had called it an impression, so Leroy mocked the whole group as Impressionists. They kept the name.

It became a habit. John Ruskin accused Whistler of flinging a pot of paint in the public's face. A critic called Matisse and his friends wild beasts. Another writer saw Duchamp's nude coming down a staircase and described an explosion in a shingle factory.

The complaint was nearly always the same: it's lazy, it's ugly, it doesn't look like the thing. But looking like the thing was now the camera's job. Painters were free to ask what else paint could do. It could hold the light at one particular minute, or several sides of a face at once, or just be paint.

The camera had its own trial. Baudelaire called photography the refuge of failed painters. It was only a machine, people said, and a machine can't mean anything. Then photographers worked out what a camera could do that a brush couldn't.

So a medium may get interesting when it stops apologising for not being another one. Paint is good at being paint. A simulated throat is a poor copy of a great singer, but it can show you the air moving, and it can belong to a frog.

That is what we tried here. The voices are not AI and not recordings. They are a sketch of nature: breath, folds, tongue, lips. The pictures and the code were made by an AI, asked for an impression of an animal instead of a convincing one.

Now the half that isn't serious. Being insulted doesn't make you Monet. Plenty of things called rubbish were rubbish, and most slop is made by nobody, for nobody. Art needs someone to want something from it. So type something you mean, or something very stupid that you mean, and let the frog have it.

## Thank you, CHIMERA

Slopsing exists because of **[CHIMERA](https://github.com/jamesondh/chimera-vocal-synth)** by **Jameson Hodge**, a model of the human voice with lungs, vocal folds, tongue and lips. Every sung note, spoken word, beatbox hit, meow and trumpet here comes from that engine. The lyric fitting and three of the tunes (Joyful, Somber and Playful) are adapted from it too.

Thank you, Jameson, for building it and for sharing it under the MIT licence. If you like the voices, go and star the original.

## What you can do

- **Hear what they can do:** press an example for a choir, a beatbox trio, a grumpy talker or a cat. Each one says what it shows off and takes you to the tool behind it.
- **Sing:** type words, pick a tune, press Sing these words. Original words brings back the tune's own lyrics.
- **Watch the sky:** the music grows a painting. Every note plants a form that spreads while it is held: roses for Ada Ada, sunflowers for Sunflower Tot, rivers for Handy Theo, and so on. High notes sit high, bass grows in the water, and the tune writes itself across the picture. Notes in a phrase are joined by stems, voices in harmony hang garlands between them, and clashing ones shatter. Every combination grows its own picture, and each time round adds to it.
- **Hum a tune:** wait for four clicks, hum along, and the choir sings it back. It keeps your key, your sharps and your timing. Your notes land on the grid, where you can fix any it misheard. You can record the live keys the same way. Nothing you hum leaves your device.
- **Drop in a MIDI file:** it guesses which part is the melody and where the chorus is, and you can change both. The choir sings it at the song's own speed, over its own chords, with its words if the file has them. The file never leaves your device.
- **Talk:** press Just say it. Open Advanced to choose who talks, their mood, pitch and pace.
- **Share:** copy a link that holds the whole song. Whoever opens it can play it and change their own copy.
- **Advanced:** change the singers, build up the choir one voice at a time, write a tune on a grid or play a creature live like a piano.
- **Vocal percussion:** try the Beatbox trio example. Tap each creature to hear how the kick, snare and hi-hats fit together.
- **Keep it:** save songs in your browser, or download an MP3, a video or the painting.

### Give the choir a beat

Open **Advanced → Singers and beatbox**. Set a creature's part to **Beatbox** or add a beatboxer below the singers. Each beatboxer has a pattern menu. Try **Half time** for a slower feel without changing the tempo, or put **Kick only**, **Snare only** and **Hi-hats only** on three different creatures. Use Solo to hear one part and the volume sliders to balance them.

Patterns follow the tune's meter. Saving or sharing keeps each creature's choice.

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

If you host your own copy, change `SITE` near the bottom of index.html to your address. Share links made from a double-clicked copy point there.

## Build more in code

Almost everything you would want to add is a line or two in [js/data.js](js/data.js).

**An example song:** make a song on the page, press Copy link to this song, then add `{name: 'Its name', link: 'the link you copied'}` to `EXAMPLES`. Add `about` to say what it shows off. Good ones are welcome as pull requests.

**A tune:** add an entry to `TUNES`. This is a complete one:

    hill: {name: 'Up the Hill', bpm: 100, bar: 4, pickup: 0,
      words: 'Up the hill we go\nDown again too slow',
      phrases: [[[60,1],[62,1],[64,1],[65,1],[67,4]],
                [[67,1],[65,1],[64,1],[62,1],[60,4]]],
      chords: [[0,'M',4],[0,'M',4],[7,'M',4],[0,'M',4]]},

Notes are `[MIDI pitch, beats]`, where 60 is middle C. Chords are `[root, 'M' or 'm', beats]`, where the root runs from 0 for C to 11 for B. The chord beats must add up to the same total as the note beats. `pickup` is how many beats come before the first full bar.

**A singer:** copy an entry in `SINGERS` under a new key and change the numbers. `length` is the size of the throat, `mid` the middle of the singing range, `say` the talking pitch in Hz, and `tension`, `air`, `rough` and `bright` go from 0 to 1. Then add a painting under the same key in `LOOKS` in [js/creatures.js](js/creatures.js). Copying another creature and changing its colours is a good start. To give it a way of moving, add it to `MOVES` in [js/moves.js](js/moves.js), and choose what it grows in the sky in `HANDS` in [js/sky.js](js/sky.js).

**A talking mood:** add an entry to `MOODS`.

Then check your work with [Node.js](https://nodejs.org):

    node tests/check.js
    node tests/browser.js

The first checks that the beats add up and every singer has a painting, then sings every tune through the real engine. The second clicks through the page in Chrome or Chromium. GitHub runs both on every push and pull request.

## What is where

| File | What it does |
| --- | --- |
| index.html | The page, its styles and the manifesto |
| js/data.js | Tunes, singers' voices, parts, beats, moods and the home-made tune builder |
| js/creatures.js | The paintings: each creature, the lagoon and the lily pads |
| js/moves.js | How each creature idles and moves when it sings |
| js/sky.js | The living sky: what each creature's notes grow into, and what happens when voices meet |
| js/hum.js | Hears the pitch in a hum and turns it into grid notes |
| js/midi.js | Reads MIDI files and picks out the melody, chorus and chords |
| js/worker.js | Turns words into parts and renders each singer with the engine, in Web Workers |
| js/app.js | Playback, mixing, controls, animation, sharing, the shelf and downloads |
| chimera.wasm | The CHIMERA voice engine, compiled for the browser |
| words.txt | The CMU Pronouncing Dictionary |
| images/hero.jpg | The painting at the top of this page, also used for link previews |
| licenses.txt | Notices for the two files above. Keep this if you share the project |
| js/offline.js | The engine and dictionary packed up for double-clicking index.html. Online visitors never download it |
| tests/pack-offline.js | Remakes js/offline.js after the engine or dictionary changes |
| tests/check.js, tests/browser.js | The checks described above |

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
- Hero painting: generated with OpenAI Codex, using a screenshot of the app as its guide.
- Pronunciations: the CMU Pronouncing Dictionary, Carnegie Mellon University.

The full notices are in [licenses.txt](licenses.txt).
