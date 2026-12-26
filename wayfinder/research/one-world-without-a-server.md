# How does one world stay the same for everybody, without a server?

Research for [issue 20](https://github.com/chypriote/ordaren/issues/20). All facts were checked on 26 December 2026.

Marks: **(measured)** is a test made for this page. **(computed)** is arithmetic from measured numbers. **(estimate)** and **(judgment)** are not proved. All other claims have a source. A star after a source (★) means that I read it only through a search tool, because this computer could not open the page. Check the exact words before you depend on them.

## Short answer

**Use a mix. Each browser computes the world from the last save. Once a day, a free GitHub run does the same work, writes a new save and writes the book of the years that are over.**

The run is only the memory of the world. If it stops, the world goes on in the browser, and the page opens more slowly.

Six rules make this work (judgment, from the facts below):

1. **The rules of the world use only `+ - * /`, `Math.sqrt`, whole numbers and our own random numbers.** Chrome and Node already gave different results for `exp`, `pow` and `sin` **(measured)**.
2. **One step of the world is one of our days, not one hour.** A place on the map can have rich rules. A village is a short row of numbers.
3. **One public random number a day, not one an hour.** If a number is missing, the page stops at the last sure day and waits.
4. **The past is written, not computed again.** Each year of Ordaren gets a book of events and a small picture of the state. These files never change.
5. **A new rule starts on a day that has not come yet.**
6. **A test runs the same 10 years in Chrome, Firefox, Safari's engine and Node, and compares them.** It runs before each change of the rules goes online.

**What can change this answer:** if Nico accepts that the world moves only once a day, the browser does not need to compute. The run writes the state and the page shows it. This is simpler, and rule 1 matters much less. But the world then stops each time the run stops.

## How Meanwhile Islands does it

All links go to the code of 26 December 2026.

**The idea.** The world is the result of a start number, the time, the public random numbers and a few pages of text. The page takes the last save and computes every hour since then ([README][mi-readme]).

**The clock.** The page asks its own web server for the time, so a wrong clock on a computer changes nothing. Without a network, it takes the clock of the computer ([time.js][mi-time]). 240 world days pass in one of our days.

**The random numbers.**

- They come from drand, one for each real hour. The hour decides which number counts, before anybody can know it ([dice.js][mi-dice]).
- Each browser reads the missing numbers by itself, six at a time, from four addresses ([dice.js][mi-dice]).
- The code checks the form of a number, but not its signature. The [client of drand](https://www.npmjs.com/package/drand-client) can check it.

**The saves.**

- A save is the whole state as JSON text. The random numbers and the pages are not in it ([save.js][mi-save]).
- There is one save for each 60 world days. Only the last 8 stay ([keep.mjs][mi-keep]).
- They live on a branch of their own, `world`. Each run writes that branch again as one single commit, so its history does not grow ([keep.mjs][mi-keep]).
- The newest save is 3.4 MB of text, or 0.75 MB compressed **(measured)**.
- If a save cannot be read, the page takes the one before it ([main.js][mi-main]).

**The forgetting.** After hour 24, the world drops old events, old ruins and people who died long ago. Only great events stay ([forget.js][mi-forget]). Without this, the saves grow without end.

**The workflow.** It runs for a push, for an island that somebody asks for, or by hand. It reads the random numbers, brings the world to now, writes the saves, tests the world and puts the page online ([world.yml][mi-yml]). It had a timer until 25 December. The old text says: "GitHub is often late and skips many of these, so it is asked four times" an hour ([the change][mi-timer]).

**Changes to the rules.** Each new rule waits for an hour in the future. A script compares the world before and after that hour with the old code ([CLAUDE.md][mi-claude], [past.mjs][mi-past]).

### What breaks when nobody opens the page for a month

Nothing is lost. The state depends on the time, not on a visitor. But this happens:

| Part | After a month without a visit and without a run |
| --- | --- |
| The time to open the page | About 3.5 minutes on this computer **(computed)**. One real day takes 6 to 8 seconds **(measured on 9 days, in Node)**. A phone needs longer (estimate). |
| The random numbers | The page must ask for about 720 numbers **(computed)**. |
| A number that does not answer | The page goes on without it. When the number comes, the page starts again ([app.js][mi-app]). Until then, two people can see two different worlds. |
| The saves | The old ones stay, because only a run removes them. |
| The diary | No new days. The next run writes all of them. |

The next run has the same work to do. A job may take 6 hours ([Actions limits][gh-limits] ★), so even a year without a run would fit **(computed: about 45 minutes)**.

### One weak point in the model

The README says that the rules use only `+ - * /` and `sqrt`. This is not fully true. The shape of each island also uses `Math.hypot`, in three lines ([shape.js][mi-shape]), and the links between peoples use `** 2` ([ties.js][mi-ties]). The language does not promise an exact result for these two (see below). The test of the project makes two worlds on **one** computer with **one** program ([same-world.mjs][mi-same]), so it cannot find a difference between browsers. The test passes here **(measured)**.

## Which calculations differ between browsers

| Safe | Not safe |
| --- | --- |
| `+ - * /`: the language asks for the exact rounded result of the IEEE 754 standard ([ECMAScript][es-types] ★) | `**` and `Math.pow`, also for a square: the result is an approximation ([ECMAScript][es-num] ★) |
| `Math.sqrt`: the 2026 text asks for the exact rounded root. The 2024 text still called it an approximation ([ECMAScript 2026][es-26] ★) | `Math.sin`, `cos`, `tan`, `atan2`, `exp`, `log`, `cbrt`, `hypot`: each browser can choose how to compute them ([ECMAScript][es-num] ★) |
| Whole numbers with `Math.imul`, `floor`, `round`, `min`, `max`, `abs` (judgment: the text defines them exactly) | `Math.random`, `Date.now`, the clock and the language of the computer |
| `sort`, if the compare function is correct. Equal things keep their order since 2019 ([MDN][mdn-sort] ★) | `sort` with a compare function that contradicts itself ([MDN][mdn-sort] ★) |

[MDN][mdn-math] ★ says the same in simple words: different browsers can give a different result, and the same browser on another system can too.

**I measured this.** The same 20,000 inputs, in Node 22 (V8 12.4) and Chrome 159:

| Function | Results that differ |
| --- | --- |
| `atan2` | 16.9% |
| `pow` | 10.0% |
| `exp` | 9.5% |
| `cbrt` | 8.5% |
| `tan`, `sin`, `log`, `cos` | 3.3% to 3.6% |
| `sqrt`, `hypot`, `x ** 2` | none |

Both programs are built on V8, so two versions of one engine are enough. The scheduled run uses Node, and the visitor uses a browser. This is exactly our case.

The difference is always in the last digit. A small world of 5,000 places with only `+ - * /` had the same fingerprint in both after 400 steps **(measured)**.

**How bad is one wrong last digit?** Not always bad. I changed the last digit of one number in the save of Meanwhile Islands. After 480 world days, the events were still the same **(measured, one try)**. But a rule such as "if the food is below 10, they leave" can fall on the other side, and then the two worlds part (judgment). It would be rare, and very hard to find.

For a curve or an angle, write a function with `+ - * /`, as the model does for the sine ([shape.js][mi-shape]), or use a table of numbers.

## The limits of GitHub

**Pages**

- The website may have 1 GB. The bandwidth has a soft limit of 100 GB a month. A deployment must end in 10 minutes ([Pages limits][gh-pages] ★).
- The soft limit of 10 builds an hour does not count for a website with its own workflow ([Pages limits][gh-pages] ★). [Ours](https://github.com/chypriote/ordaren/blob/main/.github/workflows/website.yml) has one.
- The folders that our website copies hold about 125 MB today **(measured)**.
- Pages only gives files. It cannot run a program ([What is Pages][gh-what] ★).

**Actions**

- The normal machines are free for a public repository ([Billing][gh-bill] ★). Ordaren is public. If it becomes private, the run uses the free amount of the account.
- One job may take 6 hours ([Actions limits][gh-limits] ★).
- A timer can run once every 5 minutes at most. A run can be late, and GitHub can drop it when there is much work, mostly at the start of an hour ([Events][gh-events] ★).
- **In a public repository, GitHub turns a timer off after 60 days without activity** ([Events][gh-events] ★). A person can turn it on again. I found no text that says if the commits of the run itself count as activity. So the plan must not depend on it.
- The terms do not allow Actions as part of a "serverless" application, or for work that is not about the project of the repository ([Terms][gh-terms] ★). One short run a day that publishes this project looks fine (judgment). A run every 5 minutes as the engine of the world is closer to the line.

**The repository**

- GitHub advises at most 10 GB for a repository, and blocks a file above 100 MB ([Repository limits][gh-repo] ★). Ordaren has about 112 MB today **(measured)**.
- A save of 0.5 MB each day as a normal commit adds about 180 MB a year **(computed)**. The single commit of the model avoids this.

**Two traps for Ordaren**

- A push that a run makes with its normal key starts no other workflow. Only `workflow_dispatch` and `repository_dispatch` do ([GITHUB_TOKEN][gh-token] ★). So the daily run must start `website.yml` with `workflow_dispatch`, which that file already allows.
- Pages takes the whole website as one package. So `site/build.py` must also copy the saves and the year books from the `world` branch. If it does not, the next change of the wiki removes them from the website.

## The public random numbers

- drand gives a new number every 3 seconds on its network "quicknet", which is live since 2023 ([drand][dr-quick] ★).
- An old number can be asked for by its place in the row ([drand API][dr-api] ★). Each number can be checked alone, without the ones before it ([drand][dr-quick] ★).
- I found no promise about how long the old numbers stay, and no text about a limit for visitors. **So the daily run must write each number into the save.** Then we need drand only for the days since the last run.
- An earlier drand network, "fastnet", was closed and replaced ([drand][dr-fast] ★). The address of the network must be easy to change from a future day.

**Do we need them?** Only if nobody may know the future. With a start number alone, the world is still the same for everybody, and it needs no outside service. But then a script can show the next hundred years.

## Size and time for Ordaren

**The state.** I made 5,000 places with 12 numbers each, about the 93 places and 4,658 villages **(measured, with random numbers)**:

| Form | Size | Compressed |
| --- | --- | --- |
| JSON, all digits. Needed to go on from a save. | 1,102 KB | 486 KB |
| JSON, whole numbers. Enough to look at an old year. | 259 KB | 40 KB |

Reading the large one takes 7 ms. The history is what grows. In the model, one event of the diary takes about 160 bytes, and the diary got 422 KB in 9 days **(measured)**.

**The time for one step:**

- *Light rules:* all 5,000 places, simple arithmetic, 4 neighbours each. 0.3 ms in Node and 0.6 ms in Chrome **(measured)**.
- *Rich rules:* the 93 places get rules as heavy as an island of the model, and the villages stay light. About 8 ms (estimate: the model needs 1.2 ms for one step of 16 islands).
- If each village gets rules as heavy as an island, one step takes about 0.4 seconds (estimate). This is too slow. **So the villages must stay simple.**

**The time to open the page.** One step is one of our days, so a year has 400 steps. The first number is for light rules, the second for rich rules **(computed)**:

| Speed | Steps in a real day | Save of yesterday | Save of a month ago | New Ordaren years in a real year |
| --- | --- | --- | --- | --- |
| Real time: 1 year in 400 days | 1 | 0 / 0 s | 0 / 0.2 s | 1 |
| 1 year in a month | 13 | 0 / 0.1 s | 0.2 / 3 s | 12 |
| 1 year in a week | 57 | 0 / 0.5 s | 1 / 14 s | 52 |
| 1 year in a day | 400 | 0.2 / 3 s | 7 / 96 s | 365 |

With steps of one hour, each time is 24 times longer. So the people who walk in the close view must not be part of the state. The model works out their steps from the clock at the moment of drawing, and saves nothing ([README][mi-readme]).

**The old years.** One year needs about 200 KB for its book and its picture of the state (estimate: 1,000 events and 40 KB). That is 2 MB a year of ours at "1 year in a month", 10 MB at "1 year in a week" and 73 MB at "1 year in a day" **(computed)**. All of them fit for many years.

## How old years stay readable

The model forgets the state after about 480 world days. The first 45 days can still be computed again. What stays of the rest is a [diary in Markdown][mi-history], one file for each of our days. For Ordaren, keep three things (judgment):

1. **The save**, with all digits. Only the last few. To go on from here.
2. **The year book**, one file for each year of Ordaren. What happened, where, the true cause and the random numbers. It never changes.
3. **The year picture**, whole numbers for each place. The moon view can show any old year from it, without the old rules.

The save also protects the past from the wiki. The start state is a copy of the wiki on the first day. When a page of the wiki changes later, the living world does not change by itself. This fits the decision to keep it as an alternate timeline.

## The ways to do it

| | Each browser computes from a save | A run writes the state | **A mix (recommended)** | A small server |
| --- | --- | --- | --- | --- |
| **How** | As Meanwhile Islands today. A save only when something is published. | A daily run computes in Node. The page only shows files. | The browser computes the days since the save. A daily run writes the save and the year book. | A program computes and answers all visitors. |
| **Money** | 0 | 0 in a public repository | 0 in a public repository | 0 to 5 dollars a month at [Cloudflare][cf-price] ★. The free plan allows 10 ms for each timed run, about one step with rich rules. |
| **Work to build** | Medium: exact rules, saves, tests in all browsers | Low: normal rules, one run | Medium to high: both parts | High: a program, a database, keys and backups |
| **The world moves** | All the time | Once for each run | All the time | All the time |
| **What breaks** | The page opens more slowly each day. One unsafe function gives two worlds. | The run is late, dropped or turned off after 60 days: the world stands still. The next run catches up. | One unsafe function: the browser and the run part, until the next save. If the run stops, the page only opens more slowly. | The company, the account or the bill stops: no world. Somebody must look after it. |
| **Random numbers** | Each browser asks drand | The run asks drand | The browser asks only for the days since the save | The server makes or asks for them |
| **Change of a rule** | Only from a future day | From the next run | Only from a future day | From the next step |
| **Old years** | Lost, if nobody writes them | Year books and pictures | Year books and pictures | In the database. A copy in the repository is extra work. |

**Why the mix:** the goal is a world that evolves by itself. The first way loses the old years. The second way stops when GitHub turns off the timer. The fourth way needs money or care. The mix has the good parts of the first two, and each part can fail without an end of the world (judgment).

**Build it in this order (judgment):** first the rules and the daily run, with safe calculations from the first day. The page shows the last save. Then let the browser compute the days since the save. So the simple second way is a step on the road, and no work is lost.

## What I could not check

- **The pages of GitHub, MDN, ECMAScript, drand and Cloudflare (★).** This computer may not open them. The words come from a search tool.
- **drand itself.** I could not ask it for a number, so its speed and its answer to an old number are not tested. I also could not open the live page of Meanwhile Islands.
- **Firefox, Safari and phones.** Only Node and Chrome on Linux were here.
- **The real weight of the rules of Ordaren.** They do not exist yet. Measure again with the first rules.

[mi-readme]: https://github.com/simonenuts/meanwhile-islands/blob/9a1352f1b84ac3b462fe0fa7f56e54f61947a695/README.md
[mi-claude]: https://github.com/simonenuts/meanwhile-islands/blob/9a1352f1b84ac3b462fe0fa7f56e54f61947a695/CLAUDE.md
[mi-time]: https://github.com/simonenuts/meanwhile-islands/blob/9a1352f1b84ac3b462fe0fa7f56e54f61947a695/src/time.js
[mi-dice]: https://github.com/simonenuts/meanwhile-islands/blob/9a1352f1b84ac3b462fe0fa7f56e54f61947a695/src/dice.js
[mi-save]: https://github.com/simonenuts/meanwhile-islands/blob/9a1352f1b84ac3b462fe0fa7f56e54f61947a695/src/save.js
[mi-main]: https://github.com/simonenuts/meanwhile-islands/blob/9a1352f1b84ac3b462fe0fa7f56e54f61947a695/src/main.js
[mi-app]: https://github.com/simonenuts/meanwhile-islands/blob/9a1352f1b84ac3b462fe0fa7f56e54f61947a695/src/app.js#L2513-L2520
[mi-forget]: https://github.com/simonenuts/meanwhile-islands/blob/9a1352f1b84ac3b462fe0fa7f56e54f61947a695/src/forget.js
[mi-shape]: https://github.com/simonenuts/meanwhile-islands/blob/9a1352f1b84ac3b462fe0fa7f56e54f61947a695/src/shape.js#L173-L179
[mi-ties]: https://github.com/simonenuts/meanwhile-islands/blob/9a1352f1b84ac3b462fe0fa7f56e54f61947a695/src/ties.js#L60
[mi-keep]: https://github.com/simonenuts/meanwhile-islands/blob/9a1352f1b84ac3b462fe0fa7f56e54f61947a695/scripts/keep.mjs
[mi-past]: https://github.com/simonenuts/meanwhile-islands/blob/9a1352f1b84ac3b462fe0fa7f56e54f61947a695/scripts/past.mjs
[mi-same]: https://github.com/simonenuts/meanwhile-islands/blob/9a1352f1b84ac3b462fe0fa7f56e54f61947a695/scripts/same-world.mjs
[mi-yml]: https://github.com/simonenuts/meanwhile-islands/blob/9a1352f1b84ac3b462fe0fa7f56e54f61947a695/.github/workflows/world.yml
[mi-timer]: https://github.com/simonenuts/meanwhile-islands/commit/9a9806c1c9826d49ed0cb7559d03984719cb096c
[mi-history]: https://github.com/simonenuts/meanwhile-islands/tree/9a1352f1b84ac3b462fe0fa7f56e54f61947a695/history
[gh-pages]: https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits
[gh-what]: https://docs.github.com/en/pages/getting-started-with-github-pages/what-is-github-pages
[gh-limits]: https://docs.github.com/en/actions/reference/limits
[gh-bill]: https://docs.github.com/en/billing/concepts/product-billing/github-actions
[gh-events]: https://docs.github.com/en/actions/reference/workflows-and-actions/events-that-trigger-workflows
[gh-token]: https://docs.github.com/en/actions/concepts/security/github_token
[gh-terms]: https://docs.github.com/en/site-policy/github-terms/github-terms-for-additional-products-and-features
[gh-repo]: https://docs.github.com/en/repositories/creating-and-managing-repositories/repository-limits
[es-types]: https://tc39.es/ecma262/multipage/ecmascript-data-types-and-values.html#sec-ecmascript-language-types-number-type
[es-num]: https://tc39.es/ecma262/multipage/numbers-and-dates.html
[es-26]: https://tc39.es/ecma262/2026/multipage/numbers-and-dates.html
[mdn-math]: https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Math
[mdn-sort]: https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Array/sort
[dr-quick]: https://docs.drand.love/blog/2023/10/16/quicknet-is-live/
[dr-fast]: https://docs.drand.love/blog/2023/07/03/fastnet-sunset-quicknet-new/
[dr-api]: https://docs.drand.love/developer/API-v2/drand-http-api/
[cf-price]: https://developers.cloudflare.com/workers/platform/pricing/
