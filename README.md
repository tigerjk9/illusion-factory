<div align="center">

# Illusion Factory

**A skill that lets Claude build real-world illusions, then prove they work before you print them.**

[English](README.md) | [한국어](README.ko.md)

<a href="https://tigerjk9.github.io/illusion-factory/"><img src="docs/shadow.gif" width="760" alt="White coral-like sculptures turn in the corner of a room. Their shadows are a mess until they stop: then one wall shows a heart and the other a cat, then a rocket and a dinosaur, then the words NO and YES"></a>

**[Make one in your browser](https://tigerjk9.github.io/illusion-factory/)** (nothing to install)

</div>

Those are single objects. Each one casts two different shadows. You ask for the shadows, Claude draws the silhouettes and works out the solid.

```bash
npx skills add tigerjk9/illusion-factory
```

Then say what you want:

> A sculpture that throws a bicycle on one wall and "MIA" on the other. My lamp is 50 cm away.

First time? The [step-by-step guide](skills/illusion-factory/README.md) (in Korean) covers what to prepare, the order of work, and how to print and set it up.

## Three illusions

| | | |
|:-:|:-:|:-:|
| <img src="docs/shadow.gif" width="270" alt="A sculpture with two shadows"> | <img src="docs/mirror.gif" width="270" alt="A mirror cylinder is lowered onto a smeared print and shows a cat"> | <img src="docs/stripes.gif" width="270" alt="A striped film slides over a still print and a person walks"> |
| **One lump, two shadows** | **Only the mirror can read it** | **A still print that walks** |
| STL for a 3D printer | A4, A3 or letter PDF for a drink can wrapped in mirror film | Two-page PDF: paper and clear film |

Every order also comes with `look.html`, a single offline page to turn the piece, lower the mirror or slide the film.

## What it made of two plain requests

<img src="docs/bicycle.png" width="760" alt="A white sculpture that is a bicycle from the front. One wall shows a bicycle, the other the word MIA with a small heart on the I">

> Our kid Mia loves her bicycle. Make me something for the 3d printer that throws a bicycle on one wall and MIA on the other. my lamp is 50 cm away

Claude drew the bicycle itself. The first version clipped the top of the M at that lamp distance. It saw that in the proof, shortened the letters and set a heart on the I. Final check: 97.9% and 99.5%.

<img src="docs/cat.gif" width="480" alt="A cat jumps beside a birthday cake behind a striped film">

> Make me a birthday card where a cat jumps when I pull the film. My printer does 600 dpi. (asked in Korean)

## It checks its own work

Making something that looks like an illusion is easy. Making one that works is not, so the skill reads each finished file back from disk and tests it with separate code: it shines lamps through the STL, traces rays off the mirror onto the printed page, and slides the film over the picture dot by dot.

| Order | Result of the check |
|---|---|
| Cat and heart, solid or coral, lamp at 60 cm | all shadows 99% or better |
| LOVE and HATE as four letter blocks | 99.7% and 99.6% |
| 착시 and 공장, two Korean words | 98.4% and 97.5% |
| A word in the mirror of a 66 mm can | 97% alike |
| Six-frame walker, 0.5 mm slits | each frame 90% or better |

Shadows are overlap of wanted and measured area. If a loose part needs a post, or a lamp is too close for a word, it tells you so instead of hiding it. The check covers the file, not your printer. If you print one, please open an issue with a photo.

## Things to ask for

- A night light with our two names, one on each wall.
- Hide this photo so that it only shows up in an 80 mm steel tumbler.
- A birthday card where a cat jumps when you pull the film.
- Ten shadow puzzles for my class: guess what both shadows are.
- A desk sculpture that says YES to me and NO to my visitor.

## Install as a Claude Code plugin

```text
/plugin marketplace add tigerjk9/illusion-factory
/plugin install illusion-factory@illusion-factory
```

## Or without Claude

Node 18 or newer. No packages to install.

```bash
git clone https://github.com/tigerjk9/illusion-factory && cd illusion-factory/skills/illusion-factory
node scripts/illusion.mjs shadow --front cat --side heart --airy 0.7
node scripts/illusion.mjs mirror --picture photo.png --cylinder 66
node scripts/illusion.mjs stripes --motion bird
```

`node scripts/illusion.mjs --help` lists the rest. The engine in `skills/illusion-factory/engine` is plain JavaScript without dependencies and runs the same in Node and in the browser. The demo page imports it directly.

## How a lump gets two shadows

Each lamp and its silhouette make a cone of darkness. The sculpture is what both cones have in common, so nothing sticks out of either shadow. Coral goes further: it removes every bit of stone that some other bit already covers for both lamps, without letting the piece fall apart.

## License

[MIT](LICENSE). The bundled typeface, [Black Han Sans](https://github.com/zesstype/Black-Han-Sans), is under the [SIL Open Font License](skills/illusion-factory/assets/BlackHanSans-OFL.txt).

Made by [Dot_Connector](https://tigerjk9.github.io/), an elementary school teacher in Korea.
