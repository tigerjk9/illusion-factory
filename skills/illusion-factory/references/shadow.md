# One solid, two shadows

`--front` is the shadow on the back wall. `--side` is the shadow on the left wall. Both read the right way round when you look into the corner.

## Lamps

- Two lamps at right angles, both as far away as `--lamp` says (600 mm unless you change it), level with the plinth. A phone lying on its side is about right. One lamp also works: turn the piece a quarter turn.
- One small bright point gives a sharp edge. A wide bulb, a ring light or a frosted shade blurs it.
- Every shadow is exact at one lamp distance only. `--lamp 600` means 600 mm from the lamp to the middle of the piece. At another distance the picture is slightly stretched, not lost.
- The wall can be anywhere. A wall further away only makes the shadow bigger and softer.
- `--lamp sun` is for sunlight or lamps several metres away.

## Styles

- Solid (`--airy 0`): strongest, heaviest, and it gives away the least when the two shapes are words.
- Coral (`--airy 0.6` to `0.8`): removes stone that neither shadow needs. Looks like it cannot possibly cast those shadows, uses about half the plastic, needs supports in a filament printer. `--seed` gives another pattern.
- Letter blocks (`--letters`): two words with the same number of letters. Each block is one letter from the front and another from the side, so the piece itself can be read. It needs far lamps: a block cannot be the right height for two near lamps at once.

## What cannot work

Wherever the two silhouettes have to share a height, both must have something at that height. A silhouette with a gap right across it (the dot of an i, 오, a question mark) has no solid there, so the tool adds a thin post and says so. To avoid the post, join the parts in the drawing.

Two silhouettes are fine. A third one from above almost always conflicts, which is why there is no option for it.

## Weak result

| Seen | Do |
|---|---|
| `match` under 0.95 with letter blocks | `--lamp sun`, or drop `--letters` |
| Top corners missing (blue) with a near lamp | A tall shape cannot be tall enough for both lamps at its far corners. Move the lamp away, make the piece smaller, or let the outer parts of one shape be a little shorter |
| Many posts | Join loose parts in the drawing, or use a heavier font with `--font` |
| Thin limbs missing | Thicken them to 3% of the height or more, or raise `--height` |
| "too wide for this much detail" | Shorter word, or `--detail 60` |

## Printing

STL units are millimetres and the plinth lies flat. Solid pieces with overhangs, and all coral pieces, need supports. Tree supports that touch only the build plate leave the fewest marks. Resin prints fine detail better. The weight in the report is for solid PLA; normal infill weighs much less. Plain matt filament makes the calmest object; the colour does not change the shadow unless it is see-through.
