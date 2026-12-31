# A still print that moves

Page 1 is the picture, page 2 is the striped film. Slide the film sideways, across the stripes. One stripe period is one loop.

## Numbers

- With n frames, each slit lets 1/n of the light through. Six frames are smooth and lose five sixths of the light. Four are brighter and jerkier. Use backlight (a window, a phone screen) for eight or more.
- The slit is rounded to a whole number of printer dots. 0.5 mm at 300 dpi becomes 6 dots, 0.508 mm. Finer slits look better up close but need better alignment: do not go under 0.3 mm on a home printer.
- `--dpi` must be the resolution the page is really printed at. If the printer scales the page, the stripes drift into moiré.

## The film

Inkjet film for inkjet printers, laser film for laser printers: ordinary plastic melts in a laser printer. Print both pages on the same printer, both at 100%, and check both 50 mm rulers. If they differ, the printer stretches film and paper differently: print the picture on film too and lay it on white paper.

Lay the printed side of the film against the paper. A gap of even 1 mm mixes the frames when you look from an angle.

## A greeting

`--title "Happy birthday"` prints a line under the picture, outside the film. Words inside the picture must be part of every frame, otherwise the film chops them up.

## The motion

Solid black shapes, large movement, the last frame leading back to the first. Built in: walk, bird, fish, gear, heart, pinwheel. For anything else write a module (see `making-shapes.md`) or pass a folder of PNG frames.

## Weak result

| Seen | Do |
|---|---|
| Frames under 0.75 | Thin parts. Thicken them to at least three slits |
| "Neighbouring frames are almost the same" | Bigger movement, or fewer frames |
| "touches the edge" | Part of the drawing is cut off. Scale it down until it clears the box in every frame |
| Works on screen, blurry on paper | The page was scaled, or the film is upside down |
