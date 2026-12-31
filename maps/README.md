# The parchment map

A drawing of the first day, as a cartographer of the world could have made it over time. It shows the provinces, the cities and strongholds, the great roads and the beasts. It does not keep true shapes, and the [globe](../globe/README.md) is right for every position.

`map.jpg` is the map: A3 at 300 dots in an inch, ready to print. `index.html` shows it in the browser, where you can move and zoom.

`draw.py` draws `map.jpg` from the land of today. Run it again when a city, a stronghold, a great road, a province or the ground changes:

    python maps/draw.py

It needs numpy and Pillow, and takes about half a minute. The pictures of the beasts come from the wiki.
