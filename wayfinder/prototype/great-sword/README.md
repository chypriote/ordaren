# Prototype: the great sword of wood (throwaway)

It answers one question of [issue 199](https://github.com/chypriote/ordaren/issues/199): how does a great sword look as a finished 3D model? Never merge it to `main`.

Start it with `python3 -m http.server` in this folder and open the page.

- `sword.js`: the three blades, the three hilts and the stone, with the numbers of `drawings/parts.py`.
- `main.js`: materials, light, views and buttons.

The sizes are those of the approved drawings (1.6 to 1.7 m long). Each design still needs the checks of the knights, so that no blade goes through the armor.

## 2D drawings first

Nico asked for 2D drawings before more modeling. `drawings/draw.py` draws three designs for each of the five schools and writes `drawings/index.html`.

`drawings/parts.py` draws the default swords as parts: three engraved blades and three hilts for each school, in `drawings/parts.html`.
