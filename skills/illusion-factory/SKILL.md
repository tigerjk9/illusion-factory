---
name: illusion-factory
description: "Makes physical optical illusions as print-ready files and proves that each one works. Use it for a sculpture that casts two different shadows (shadow art, ambigram block, name light, STL for 3D printing), a picture that only makes sense in a cylinder mirror, can or tumbler (anamorphosis), or a still print that moves when a striped film slides over it (scanimation, kinegram, barrier-grid card). Also for vaguer wishes such as a gift that hides a name in its shadow, a secret picture, a moving card without a screen, or an optical trick for a classroom, stage or window. 그림자 조각, 두 이름이 비치는 조각, 원통 거울 그림, 왜상, 움직이는 줄무늬 카드, 착시 만들기에도 쓴다."
---

# Illusion Factory

Everything runs through one command. Node 18 or newer, nothing to install.

```bash
node <this skill>/scripts/illusion.mjs shadow  --front cat --side text:MIA --out mia
node <this skill>/scripts/illusion.mjs mirror  --picture photo.jpg --cylinder 80 --out tumbler
node <this skill>/scripts/illusion.mjs stripes --motion walk --out walker
```

`--help` lists every option. `shapes` lists the built-in shapes.

## Pick the illusion

| They want | Use | They need |
|---|---|---|
| Two names, two pictures, a gift, a lamp | `shadow` | A 3D printer and two lamps, or one lamp and turning the piece |
| To hide a photo, drawing or message | `mirror` | A printer and a mirror cylinder, or a can wrapped in mirror film |
| Something that moves on paper | `stripes` | A printer and clear film |

If they did not say which, choose from what they own and what they want to show. Ask only about a size that you cannot guess and that changes the result: the cylinder's diameter, or the lamp distance when it is fixed.

## Draw what they asked for

The built-in shapes are a fallback. When someone asks for a bicycle, a dog or a school crest, draw that thing yourself as SVG path data and pass it as the value (`--front "M10 90 L…Z"`), or use a picture they gave you. Read `references/making-shapes.md` first: a silhouette that is clear on screen can be useless as a shadow, and it shows how to write a motion of your own.

## Read the proof before you answer

The command reads the finished file back, sends light through it and compares the result with what was asked for. Exit code 0 means the proof is good, 2 means the file exists but the illusion is weak.

1. Open `proof.png`. For `shadow` it shows wanted and measured for each lamp: orange is shadow that should not be there, blue is shadow that is missing. For `mirror`: wanted, seen in the mirror, printed page. For `stripes`: what shows through the film at each step.
2. Read the notes. A post in the shadow, or a shrunken end letter, is something the person will see, so either fix it or tell them.
3. If the shape itself looks wrong or dull, redraw it and run again. A perfect score only says that the machine copied your drawing.

Then give them the files, the numbers in one line, and how to set it up. Say that the check is a simulation of the finished file, not of their printer.

## What comes out

- `sculpture.stl`, or `print.pdf` at real size with a 50 mm ruler on it
- `look.html`, one offline page in which they can turn the piece, lower the mirror or slide the film
- `proof.png` and `report.json`

Before giving advice on lamps, printing, supports, mirror film or slit width, read the page for that illusion: `references/shadow.md`, `references/mirror.md`, `references/stripes.md`. They also say what to change when a result is weak.
