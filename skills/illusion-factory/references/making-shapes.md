# Making shapes that work

A silhouette has no inside lines, no colour and no shading. All that is left is the outline, so the outline has to do everything.

- Draw the side or angle that people know. A bicycle, a horse or a car from the side. A rabbit from behind with both ears up. A face in profile.
- Exaggerate the one part that names the thing: the trunk, the ears, the handlebars. Leave everything else simple.
- Show holes. The gap between the legs, the inside of a wheel, the handle of a cup make a shape readable.
- One connected piece that stands on the bottom edge. Nothing thinner than 3% of the height.
- Both shapes of a sculpture get the same height. A very long one next to a slim one gives a long thin piece.

## Path data

Any size, y pointing down, one string. All SVG commands work, including arcs. Overlapping parts join when they turn the same way, and a part that turns the other way cuts a hole.

```text
M10 90 L10 40 L50 8 L90 40 L90 90 Z   M40 90 L60 90 L60 60 L40 60 Z
```

Here the house turns clockwise and the door turns the other way, so the door is a hole. If a hole fills up, reverse its points.

Look at your shape before you build with it: run it, open `proof.png`, and ask what someone would call it who has not read the request. If the answer is not the thing, redraw it. Two or three rounds are normal.

## Pictures

Transparent PNG: what is opaque becomes the shape. Otherwise dark on light becomes the shape, and `--invert` turns it round. A photo rarely gives a good silhouette by itself. Trace the subject as a path instead.

## Words

`text:LOVE` uses Black Han Sans, which has Latin letters, digits and Korean. For other scripts pass a TrueType file with `--font`. Heavy fonts work, thin ones break.

## A motion of your own

```js
// jump.mjs: phase runs from 0 up to, not including, 1. Return path data in a 150 x 110 box.
export default (phase) => {
  const up = 60 * Math.abs(Math.sin(phase * Math.PI)), squash = up < 8 ? 0.75 : 1, r = 16, y = 100 - up - r * squash;
  return `M${75 - r} ${y} A${r} ${r * squash} 0 1 1 ${75 + r} ${y} A${r} ${r * squash} 0 1 1 ${75 - r} ${y} Z M20 102 H130 V107 H20 Z`;
};
```

```bash
node scripts/illusion.mjs stripes --module jump.mjs --count 6
```

Keep something still in the picture, such as the ground. It makes the rest look as if it moves more.
