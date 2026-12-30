# Suggested features for the living world

These ideas are grounded in the current `world/` and `globe/` code. They do not change the rules of the world and do not repeat what [issue 18](https://github.com/chypriote/ordaren/issues/18) already decides.

Every entry is a `(proposal)` until Nico accepts it. The ratings are planning estimates, not decisions about the world.

## Reading the history

1. **Causal Threads — a story-chain explorer**  
   Build a view that follows the stored `event.cause` links forward and backward across years and places: bad harvest → hunger → rising → new custom, with branches and convergences. Clicking a node moves the timeline, map and chronicle to that event.  
   Uses `world/scripts/shared/causes.mjs` and the cause links already enforced by tests. Issue 18 has filters and event cards, but no way to see a whole causal chain.

2. **Person biographies and family trees**  
   A full page for each named person: life events, family tree, marriages and children, seats held, friends and enemies, stat changes with their stated reasons, known secrets and sword history. Relatives are clickable.  
   Built from `people/generations.mjs`, `seats.mjs`, `heart.mjs`, `court.mjs` and `deeds.mjs`. The person card and Follow button in issue 177 are a summary, not a biography.

3. **Belief vs. truth lens with a knowledge ledger**  
   Show “what people believe” and “what the rules know” side by side for events, people, places and secrets: the blamed family beside the real murderer, the false lost heir, the real cause of a broken bridge. Also show who knows, suspects or was told a secret.  
   The century texts already branch on fields such as `blamed`, `isReal`, `truth` and `caught`; saved events would need a small `knownBy` tag. Issue 18 lets the DM see true causes, but does not compare belief with truth.

4. **“Why this happened” — rule and roll trace**  
   On an event card, a tab listing the contributing pressures, scaled weights, the actual seed roll, the rule numbers involved and links to their text and tests.  
   This is feasible because `shared/chance.mjs` makes rolls deterministic per subject, year and town, while `shared/scales.mjs` contains the probability scaling. The nightly run can save a compact trace; the browser only displays it. Not in issue 18.

5. **World Pulse — historical charts with event pins**  
   Charts aligned with the timeline: bread price, population by region, hungry towns, active wars, crowns and realms, order strength, bandits and beast activity. Brush or zoom the timeline and click a spike to jump to the event behind it.  
   The century runner already computes and prints aggregates such as `food.bread`, `food.lands`, `food.orders` and `food.bandits`; store one yearly row per indicator. The issue 18 timeline is narrative, not quantitative.

## Exploring the map

6. **Then / Now atlas comparison**  
   Pin two dates, or the moments before and after an event, and compare the map: ownership, realm borders, towns and ruins, roads and active beasts. Use a split, swipe or blink view, with a list of what changed.  
   Reuses the globe’s `held` layer, road and place geometry, plus reconstructed state snapshots. Issue 18 lets you look back at one date, not compare two directly.

7. **Journey planner on the globe**  
   Pick two places and a traveller type — walker, messenger, army, caravan, boat — and get the fastest, shortest or safest route with stages, elapsed long days, rests, tide and lava waits, tolls, guards and bandit danger. It can also apply the same calculation to a saved journey.  
   The road graph is in `base/land/roads.json`; routing and timing already exist in `shared/roads.mjs` and `days/days.mjs` (`arrival`, `FOOT`, `ARMY`, `NEWS`, `RAFT`, `WALK`, `LAVA`, `HIGH_WATER`), with tolls and danger in `orders/tolls.mjs`. Today a globe road card only describes that one road.

8. **Travel-time reach lens**  
   Select a place, travel mode and time budget, and shade the roads and paths reachable in one, three or seven long days, including island tide waits, lava, and Dry Sea travel away from paths.  
   This is the map-layer counterpart to the planner: it shows why distance and relief limit realms and where help or an army can arrive in time. Not in issue 18.

9. **Grain, tolls and shortages lens**  
   A time-scrubbed economic overlay: grain price per market, stores, hungry towns, caravans and their cargo, tolls and danger by road. Hover a town for its stock and price; click a road for its toll and guards.  
   Uses the food, trade and order outputs and the journeys from `days.mjs`. Issue 18 has a caravans switch for movement, but no view of the market state behind it.

## DM workflow and robustness

10. **Portable history archive**  
    Export any date range, or the whole timeline, as a self-contained archive: static HTML viewer, JSON data and a Markdown or PDF chronicle, with seed, preset, followed people and event IDs included.  
    This fits the no-server daily-run design and gives Nico an offline backup and table handout. Not in issue 18 or issue 177.

11. **Canon review pack**  
    At a chosen date, generate a read-only report of changes from 1,041 that would matter to the canon: people dead, married or seated; changed rulers and owners; new towns, ruins or roads; ended orders, faiths or customs; exposed secrets. Group it by candidate wiki page and link each item to its driving events.  
    Unlike issue 28, which covers wiki → world updates, this supports the opposite decision: whether any part of the alternate timeline should ever become true. It never edits the wiki.

12. **Accessibility and text-first mode**  
    Keyboard-complete timeline and chronicle, screen-reader summaries of the map and close view, captions for voices and audio cues, patterns or labels alongside owner colours, reduced-motion choices for the timeline and scenes, and scalable text.  
    `globe.js` already supports arrow and plus/minus map keys and a `prefers-reduced-motion` path for flights; this extends the same baseline to the new page and 3D scenes. Not in issue 18.

13. **Century health report**  
    A QA dashboard over one or many centuries: count of great stories, repeated or missing story kinds, realm-size extremes, deaths by hunger, war and sickness, price shocks, empty seats and order extinctions, with links to events, rules, seeds and tests. Compare before and after a rule or rate change.  
    It runs off the output of `century.mjs` and the test harness, and would make the waiting rules and balance work measurable rather than anecdotal.

14. **State inspector — a time machine for one place**  
    Select a town, order, realm or person and see its state at every saved half-year: ruler, owner, population, food, price, faith, protection, roads, current pressures and the events that changed each value. Show a compact change log beside the current card.  
    The saved event already contains the exact time, place, participants and causes, while the century runner already saves state after each year. This would give every other view a reliable drill-down instead of making each page reconstruct history independently.

15. **Relationship and obligation map**  
    Draw the living links between people, houses, towns, rulers, orders and clans: family, marriage, protection, fealty, friendship, hate, promises, debts, trade and war. Let the user filter one kind of link and follow it through time.  
    It uses the people, seats, court, deeds, orders and realm state already held by the scripts. This is broader than a family tree: it explains why a decision can pull several places into the same story.

16. **Geography and history provenance lens**  
    Click a river, road, town, village or empty area to see why it is there: land cause, water, slope, food, work, danger, nearby markets and the historical events that changed it. For a road, show the stages and the places that made it necessary.  
    The globe already has the terrain layers, road geometry, place data and empty-land causes. The missing part is a shared explanation format that joins geography with the living-world history.

17. **Season, tide and danger calendar**  
    Show one year as a calendar of harvest windows, high and low water, dark noon, lava waits, beast movements, sickness, fairs, wars and dangerous roads. Select a town or route to see only the conditions that affect it.  
    `days.mjs` already models long days, tides, lava and travel, while the event data provides dates and places. This would turn hidden timing rules into something a DM can use when planning a journey or scene.

18. **Counterfactual branch lab**  
    Copy a saved date into an isolated branch and change one rule, rate, seed, ruler choice or event outcome. Run a short history and compare the branch with the real timeline. Mark every result as a simulation, never canon.  
    The deterministic seed and century runner make repeatable branches possible. The hard parts are separating branch data from saved history, limiting run time and making the difference clear enough that a branch cannot be mistaken for Ordaren’s history.

19. **Story seed and encounter desk**  
    At a chosen place and date, suggest a small set of grounded scenes: a caravan delayed by water, a hungry village choosing whom to trust, a knight asking for help, a secret becoming dangerous, or two people meeting on a road. Each suggestion links to its current pressures and possible consequences.  
    It can use the current event kinds, local state, nearby roads and active relationships without changing the simulation. The first version should be a transparent filter and template system, not an untraceable text generator.

20. **Followed-world alerts**  
    Let the DM follow a person, town, order, road, realm or secret and receive a compact notice when it changes: a ruler dies, a border moves, a road closes, a price shock starts, a person marries or a secret comes out. Group notices into a weekly or yearly digest.  
    Issue 177 already points toward following people, and saved events already provide the change stream. The main work is choosing useful filters and preventing a busy simulation from producing noise.

21. **Consistency and orphan audit**  
    Scan a saved history for broken references and suspicious states: an event whose cause is missing, a dead person holding a seat, a road ending at nowhere, a town with no reachable food or water, an owner with no realm, or a secret known by nobody after it was revealed.  
    This complements the century health report. It checks structural truth and explainability, while the health report checks balance and story shape. It can reuse the existing tests and link every warning to the event or rule that caused it.

22. **History search with saved queries**  
    Search events and states by person, place, event kind, cause, rule, year, road, order or consequence, then save a query such as “all hunger events that changed a border” or “every time a named person met a beast.”  
    The event records already contain most of these fields, but a searchable index and stable entity IDs would make the archive useful beyond the fixed timeline and map views.

23. **Simulation run comparison**  
    Compare two seeds, two rule versions or two start states as aligned timelines: events that appear only in one run, changed rulers, different borders, price paths, deaths, and the first point where the histories diverge.  
    The test harness already runs several seeds and keeps cached centuries. A run manifest and event matching by stable subjects and causes would turn that existing work into a powerful design and debugging tool.

## Ratings

Scale: **difficulty** 1 = a small change using existing data, 5 = major new storage, simulation or interface work; **usefulness** 1 = niche, 5 = useful across many DM tasks; **recommended** 1 = do not prioritize, 5 = build early. These scores measure the feature work, not the importance of the world facts.

| # | Suggestion | Difficulty /5 | Usefulness /5 | Recommended /5 |
| --- | --- | ---: | ---: | ---: |
| 1 | Causal Threads | 3/5 | 5/5 | 5/5 |
| 2 | Person biographies and family trees | 4/5 | 5/5 | 4/5 |
| 3 | Belief vs. truth lens | 4/5 | 5/5 | 4/5 |
| 4 | “Why this happened” trace | 3/5 | 4/5 | 4/5 |
| 5 | World Pulse | 3/5 | 4/5 | 5/5 |
| 6 | Then / Now atlas comparison | 5/5 | 4/5 | 3/5 |
| 7 | Journey planner | 4/5 | 5/5 | 5/5 |
| 8 | Travel-time reach lens | 4/5 | 4/5 | 4/5 |
| 9 | Grain, tolls and shortages lens | 4/5 | 5/5 | 4/5 |
| 10 | Portable history archive | 3/5 | 4/5 | 4/5 |
| 11 | Canon review pack | 4/5 | 5/5 | 4/5 |
| 12 | Accessibility and text-first mode | 3/5 | 5/5 | 5/5 |
| 13 | Century health report | 3/5 | 4/5 | 5/5 |
| 14 | State inspector | 4/5 | 5/5 | 5/5 |
| 15 | Relationship and obligation map | 5/5 | 4/5 | 3/5 |
| 16 | Geography and history provenance lens | 4/5 | 4/5 | 4/5 |
| 17 | Season, tide and danger calendar | 4/5 | 4/5 | 3/5 |
| 18 | Counterfactual branch lab | 5/5 | 3/5 | 2/5 |
| 19 | Story seed and encounter desk | 3/5 | 3/5 | 2/5 |
| 20 | Followed-world alerts | 3/5 | 4/5 | 4/5 |
| 21 | Consistency and orphan audit | 3/5 | 5/5 | 5/5 |
| 22 | History search with saved queries | 3/5 | 4/5 | 4/5 |
| 23 | Simulation run comparison | 4/5 | 4/5 | 3/5 |

## Suggested order

Start with **Accessibility and text-first mode**, **Consistency and orphan audit**, **State inspector**, **Causal Threads**, **World Pulse**, **Century health report** and **Journey planner**. They improve the baseline or reuse data and event records that later views need.

Next come **History search**, **“Why this happened”**, **Person biographies**, **Belief vs. truth**, **Grain, tolls and shortages**, **Portable history archive** and **Canon review pack**. The larger **Then / Now atlas**, **Relationship and obligation map**, **Counterfactual branch lab** and **Simulation run comparison** should wait until the shared state and event indexes are stable. Keep **Story seed and encounter desk** transparent and template-based; it must never create canon.
