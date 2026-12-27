# PROTOTYPE, throwaway: how do Issurit and Ur fight?

A test for the ticket [How do the seven huge beasts fight?](https://github.com/chypriote/ordaren/issues/140). It never goes to `main`.

Run it: `python3 -m http.server 8137` in this folder, then open <http://localhost:8137/>.

- `fight.js`: the page, and the fight of each beast as a list of steps with a time. The people react to the beast.
- `fbeasts.js`: the two beasts with a calm walk, lost legs, rays of light and a belly full of sound. They build on `beasts.js` from the test of how the beasts look (commit 5485acd).
- `fighters.js`: small people with moving legs and arms.
- **Placeholders, not facts:** the villages, the camp, the number of people, their clothes, and the length of the fight.

`three.min.js` is Three.js (MIT). `small.js` and `models.js` use helpers from Mossmere (MIT, see `MOSSMERE-LICENSE.txt`).
