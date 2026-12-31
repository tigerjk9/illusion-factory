# A picture only a cylinder mirror can read

## The mirror

- Measure the outside diameter and pass it as `--cylinder` in mm. A 330 ml drink can is about 66. A wrong diameter bends the picture, so measure instead of guessing.
- Self-adhesive mirror film around a smooth can or tube works. So does a polished steel tumbler with straight sides. A cone-shaped cup does not. Glass mirrors reflect twice.
- Smooth the film from the middle outwards. A bubble shows up as a dent in the picture.

## The eye

`--eye 400,400` means 400 mm away on the table and 400 mm above it, which is a person sitting at a desk. The picture is exact there and still readable from a hand's width around it. For a camera on a tripod, pass its real position. Look with one eye, or through a phone, for the strongest effect.

## The picture

- Wide pictures work best, up to about 2:1. The mirror is narrow, so a tall picture comes out small. The tool finds the largest size that fits the paper, and `--paper a3` allows a bigger one.
- Strong shapes, few colours and dark outlines survive. Faces should fill the frame. Crop before you run it.
- Clear or white background, otherwise the frame of the photo is printed as a big curved block.
- The part near the top of the picture lands far from the can and is stretched the most. Use a sharp original, at least 1000 pixels wide, for photos.

## Printing

`print.pdf` must be printed at 100% ("actual size"), not "fit to page". The printed ruler must measure 50 mm. Matt paper avoids a second reflection. The ring shows where the cylinder stands.

## Weak result

A score under 0.75 usually means fine texture that the page cannot hold: simplify the picture, enlarge the paper, or use `--dpi 300`. A high score with an unclear picture means the original was unclear at that size. Look at the middle panel of `proof.png`.
