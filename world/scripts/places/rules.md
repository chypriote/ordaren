# Rules: new and destroyed towns

How people who walk found a town, and how a town is destroyed (event B16). The free spots are in [spots.json](spots.json), and [town_spots.py](../../../globe/town_spots.py) makes them.

- **places 1. People who walk can found a town.** They find no gate that keeps them, are sent away or driven out, or are younger children without land. A large group with a brave leader does it more often.
- **places 2. The spot makes sense.** It is a free spot with a good city score: water, safe ground, fields and fish. A near spot is taken more often than a far one.
- **places 3. A new town is weak.** It has villages, more with more people. It has no walls, no store and no lord. Its head is the one who led the walk. A very bad harvest can end it.
- **places 4. The lords near it call it theft.** A very near lord hates it much more. A lord with this hate can take the town or destroy it.
- **places 5. A new town gets a path** to the nearest road, so that people and guards can reach it.
- **places 6. A ruler can destroy a town, never a city or a great city.** More often with a great hate, much ambition and little loyalty, and most often a new town. Its people walk, and the near rulers hate the destroyer.
- **places 7. People destroy their own town.** A lord comes to a town on the water, and the people cannot hold it. With a great hate, they break it while the guards are inside.
- **places 8. A destroyed town is a ruin.** People can settle it again, more often than an empty spot, because its fields are clear. It keeps its name.
