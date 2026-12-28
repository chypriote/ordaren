# Prototype: the great swords in 3D (throwaway)

It answers one question of [issue 199](https://github.com/chypriote/ordaren/issues/199): how do the great swords look as finished 3D models? Never merge it to `main`.

Start it with `python3 -m http.server` in this folder and open the page.

- `data.js`: the shapes of the approved drawings. `drawings/export3d.py` writes it from `drawings/parts.py`.
- `sword.js`: the blades, the hilts and the stone. The wood hilts, the metal hilts and three water hilts are built by hand.
- `main.js`: materials, light, views and buttons.

The sizes are those of the approved drawings (1.6 to 1.7 m long). Each design still needs the checks of the knights, so that no blade goes through the armor.

## 2D drawings first

Nico asked for 2D drawings before more modeling. `drawings/draw.py` draws three designs for each of the five schools and writes `drawings/index.html`.

`drawings/parts.py` draws the default swords as parts: three engraved blades and three hilts for each school, in `drawings/parts.html`.
