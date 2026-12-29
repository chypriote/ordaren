# Technical Plan: Road, Village, Inn, and Path Rework for Ordaren

## Goals

Rework the pathfinding and settlement generation for the globe of Ordaren. The current system produces functional but unnatural paths (not following rivers, not connecting to the right targets). This plan describes a complete rework using A* search with a sophisticated cost model that reflects the world's terrain, travel speeds, and world-building rules.

The rework covers:
- **Roads**: Regenerate all roads between towns and cities using sequential A*
- **Villages**: Re-place all villages at locations that make sense
- **Inns**: Place inns at optimal locations with access to food and water
- **Footpaths**: Generate footpaths from villages to points of interest

---

## Phase 0: Backup

Save all existing data to files before making changes:
- All village positions (VILLAGES from data.js)
- All inn positions (kind 0 in VILLAGES)
- All road lines (ROADS from data.js)
- All path lines (PATHS from data.js)
- All place positions (PLACES from data.js)

---

## Phase 1: Clear

- Remove all villages (kinds 1-18 in VILLAGES)
- Remove all inns (kind 0 in VILLAGES)
- **Keep fixed**: All towns, cities, strongholds, and named places (PLACES)

---

## Phase 2: Record Road Topology

For each existing road in ROADS, record:
- Endpoints (town/city names)
- Kind (`r`, `w`, `m`, `c`, `o`, `b`, `f`, `p`, `s`)
- Order: by kind priority (cart road first, then wooden, small path, crevice path, etc.), then by traffic (most to least traveled)

Output: a list of road specifications, e.g.:
```
[Grancausse, Zommar, Vannot, r, 1]
[Brascalon, Picendre, Zommar, r, 2]
...
```

---

## Phase 3: Regenerate Roads

### 3a. Cost Map Initialization

Build a base cost map from:

| Factor | Cost | Rationale |
|--------|------|-----------|
| **Terrain** | `HARD[land_type]` multiplier | From check.py: open plain=1, sand desert=1.7, mud flats=6, lava=6, water=40 |
| **Water crossing** | +60 per water cell | Paths avoid crossing water |
| **River proximity** | -0.5 per km within 10 km of river | Reward walking near rivers (water, flat ground) |
| **Slope** | `\|Δh_up\| * 2.0 + \|Δh_down\| * 0.5` per km | Uphill penalized more than downhill; naturally routes along river valleys |
| **Great forest depth** | +0.5 per 10 km deep, capping at +3.0 | Edge walkable, deep forest slow |
| **Empty land** | +1.0 per cell with cause in `cause.npy` | Avoid land that is empty for a reason |
| **Road sharing** | -2.0 per cell near existing road | Encourage roads to share segments and meet at crossroads |
| **Path sharing** | -1.0 per cell near existing path | Encourage neighbours to share footpaths |

### 3b. Sequential Road Generation

For each road spec in order (from Phase 2):
1. Run A* from start town to end town on the cost map
2. Search radius: unlimited for roads
3. After placing the road:
   - Add its cells to the cost map with a **bonus of -2.0** (encourages sharing)
   - Mark cells as "road" for future pathfinding

This produces a coherent road network where later roads share segments with earlier ones and meet at crossroads.

### 3c. Road Kind Cost Multipliers

| Kind | Multiplier | Source |
|------|-----------|--------|
| `r` (cart road) | **1.0** | Basis: person on foot on a cart road (30 km/day) |
| `b` (water way) | **0.75** | From wiki: downstream 60 km/day (2x, cost 0.5), upstream 30 km/day (1x, cost 1.0), average 0.75 |
| `w` (wooden road) | **0.85** | Estimate: faster at high tide, same/slightly slower at low tide; average |
| `m` (small path) | **1.3** | Estimate: too steep for carts, narrower |
| `c` (crevice path) | **1.75** | Estimate: ropes, stairs, bridges; hunters; pay attention to steps |
| `o` (floating path) | **1.25** | Estimate: logs float, unstable, rise and fall with tide |
| `p` (shore path) | **1.0** | From wiki: same as walking path |
| `f` (path) | **1.0** | Normal walking |

**Note**: Water way multiplier of 0.75 is directly from the wiki (boats: 60 km/day downstream, 30 km/day upstream, average 45 km/day vs 30 km/day walking = 0.75x time). Other non-1.0 values are estimates based on wiki descriptions.

### 3d. Special Road Kinds

- **Sorenai paths** (`s`): Manual, separate network. Only connect to each other, not to Ondavan paths.
- **Wooden roads** (`w`): Use average tide value (0.85) or place manually after road generation.

---

## Phase 4: Re-place Villages

For each saved village position (from Phase 0 backup):
1. Find candidate locations within 50 km of the original position
2. Score each candidate by:
   - **Land value**: water, food, safety (from people.py logic)
   - **Road proximity bonus**: -1.0 per km from nearest road (closer is better)
   - **Empty land penalty**: +1.0 if on land with a cause
3. Pick the best-scoring candidate
4. Place the village there

Villages are re-placed individually, not at fixed distances from roads. Proximity to a road gives a bonus, but the primary factors are land value (water, food, safety).

---

## Phase 5: Place Inns

Along each regenerated road:
1. Find stretches > 150 km without an inn
2. Search within a radius around the stretch midpoint for a location with:
   - **Access to food**: good soil, forest, hills, or shore within walking distance
   - **Access to clean water**: river, lake, or well within walking distance
   - **Flat terrain**: not on a ridge or steep slope
3. Place the inn at the best-scoring location

Inns are placed at the closest sensible point within a radius, not at fixed intervals. They need access to food and clean water.

---

## Phase 6: Regenerate Footpaths

For each village:
1. Find nearest target in priority order (see below)
2. Run A* from village to target with:
   - **Search radius**: 300-400 km
   - **Cost map**: same as Phase 3a, plus bonus for cells near existing paths (-1.0)
3. Mark path cells as "path" for future pathfinding

### Target Priority

When multiple targets are at similar distance, prefer in this order:

| Priority | POI types |
|----------|-----------|
| 1 | Towns, cities, farm cities, shore towns, stilt towns |
| 2 | Forts, knight strongholds |
| 3 | Temples, abbeys, monasteries |
| 4 | Outposts, guard houses |
| 5 | Inns |
| 6 | Crossroads, bridges (stone, wooden) |
| 7 | Other villages (farm, shore, wood, hill, stilt) |
| 8 | Work places (mines, mining villages, melting places, wood landings, miner camps) |
| 9 | Any road |

Work places (mines, etc.) are less prioritized than ordinary villages because villages are where people live and need to go; work places are destinations for specific purposes.

---

## Phase 7: Sorenai Paths

- Keep existing Sorenai paths unchanged (manual)
- They connect only to each other, not to Ondavan paths
- The Sorenai hide their paths and settlements

---

## Summary of Cost Model

```
cost(cell) = HARD[land] * base_cost
           + water_crossing_penalty (if entering water: +60)
           - river_proximity_reward (within 10 km of river: -0.5/km)
           + slope_cost (uphill * 2.0 + downhill * 0.5 per km)
           + forest_depth_penalty (+0.5 per 10 km deep, cap +3.0)
           + empty_land_penalty (+1.0 if cause in cause.npy)
           - road_sharing_bonus (near existing road: -2.0)
           - path_sharing_bonus (near existing path: -1.0)
           * road_kind_multiplier
```

Where `road_kind_multiplier` is from the table in Phase 3c.

---

## Decision Log

This section records the reasoning behind key decisions in this plan.

### Why sequential A* for roads?

Independent A* searches between town pairs would not naturally connect at crossroads or share segments. Sequential A* with a shared cost map (where each placed road adds a bonus to its cells) encourages later roads to share segments with earlier ones, producing a coherent network.

### Why uphill penalty > downhill penalty?

Rivers flow downhill. If uphill costs more than downhill, paths naturally follow river valleys (which are downhill or flat) without explicitly coding "follow the river."

### Why reward river proximity?

Rivers provide water for travellers and are in valleys (flat, easy to walk). A negative cost for being near rivers encourages paths to follow them naturally.

### Why 300-400 km search radius for footpaths?

Villages are typically within 50-100 km of a road. The longest stretches without villages are in the crevices or empty lands (which have causes). A 300-400 km radius covers normal travel while excluding edge cases.

### Why these road kind multipliers?

- **Water way (0.75)**: Directly from the wiki. Boats go 60 km/day downstream (2x walking), 30 km/day upstream (same as walking). Average: 45 km/day vs 30 km/day walking = 0.75x time.
- **Cart road (1.0)**: Basis. "A traveller on foot makes about 30 km in 24 hours."
- **Shore path (1.0)**: Wiki says "same as a walking path."
- **Wooden road (0.85)**: Estimate. Faster at high tide (pulling rafts with ropes), same/slightly slower at low tide. Average of high and low tide.
- **Small path (1.3)**: Estimate. "Too steep for carts," narrower, more difficult.
- **Crevice path (1.75)**: Estimate. Ropes, stairs, bridges; hunters attack; pay attention to steps.
- **Floating path (1.25)**: Estimate. Logs float, unstable, rise and fall with tide.

### Why this footpath priority order?

- **Towns/cities first**: Major destinations where people go for trade, government, and social reasons.
- **Forts/knight strongholds second**: Military and administrative centers.
- **Temples/abbeys third**: Religious centers; above inns per user request.
- **Outposts/guard houses fourth**: Military positions.
- **Inns fifth**: Rest stops; below temples per user request.
- **Crossroads/bridges sixth**: Infrastructure points.
- **Other villages seventh**: Neighbouring settlements.
- **Work places eighth**: Mines, etc. — specific-purpose destinations, less frequently visited than villages.
- **Any road last**: Fallback when no POI is nearby.

### Why inns placed at closest sensible point, not fixed intervals?

Inns need access to food and clean water. Fixed intervals might place an inn in a location without these resources. Searching within a radius for the best location ensures inns are viable.

### Why gradual great forest penalty, not hard exclusion?

The Olmiri hold the great forest, but the edge is walkable. A gradual penalty (increasing with depth) allows travel near the edge while discouraging deep penetration.

### Why Sorenai paths stay manual?

The Sorenai hide their paths and settlements. Their network is separate from the Ondavan network and only connects to itself.

---

## Open Questions / Changes

Suggestions for changes to these directions are possible, but they should be checked with the user first. The user (Nico) has the final say on all world-building decisions.

Areas that may need adjustment:
- Road kind multipliers (especially the estimates: small path, crevice path, wooden road, floating path)
- Footpath priority order
- Search radius for footpaths
- Inn placement radius
- Village re-placement radius
