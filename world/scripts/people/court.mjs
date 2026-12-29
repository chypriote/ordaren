// What happens around a seat besides births and deaths: secrets, a murder, a false heir, an old ruler, and people who leave a seat or look for one.
// The kinds come from the family "Rulers and heirs" in events.md. The rules are in world/rust/people. Here are their numbers.
import './seats.mjs';
import { OP, play, tune } from './rust.mjs';

// Some children of a ruling family have another father, and only the mother knows it.
const ANOTHER_FATHER = 0.05;
// Rule: people 17.
const COMES_OUT = 0.02;
// Somebody who wants the seat and cannot wait. The world blames an old enemy, and only the DM knows the truth.
// Rule: people 18.
const MURDER = 0.045, AN_ENEMY = 3;
// Nobody saw the body of an heir who fled. Years later, somebody comes and has the name.
// Rule: people 19.
const APPEARS = 0.06, LOST_YEARS = 40, OLDEST = 80, IS_TRUE = 0.25, HELPS_FROM = 4;
// An old ruler who cannot think clearly. Somebody of the court decides, and nobody says it aloud.
// Rule: people 20.
const OLD = 62, CANNOT_THINK = 0.08, FOUND_OUT = 0.15;
const COURT = ['the cook', 'the clerk', 'the healer', 'the keeper of the keys'];
// A good ruler without a child gives the seat to the town. Some towns that live without a lord want one again.
// Rule: people 21.
const GIVES_AWAY = 0.03, LOYAL = 7, NO_CHILD_COMES = 40, WANTS_A_LORD = 0.03;
// Younger children get no land. When there are enough of them, they go together and take some, far from home.
// Rule: people 22.
const TOGETHER = 4, YOUNG = 35, GO = 0.0014, NEAR_THE_NEW_LAND = 'Timpoz';
const FIGHTS_WELL = 6;
// Two towns under one ruler do not always stay together when the ruler dies.
// Rule: people 14.
const FARTHEST_NEWS = 1500, BREAKS = 0.4;

tune('court', {
  numbers: (word) => [
    ANOTHER_FATHER, COMES_OUT, MURDER, AN_ENEMY, APPEARS, LOST_YEARS, OLDEST, IS_TRUE, HELPS_FROM, OLD, CANNOT_THINK, FOUND_OUT, GIVES_AWAY, LOYAL, NO_CHILD_COMES, WANTS_A_LORD,
    TOGETHER, YOUNG, GO, FIGHTS_WELL, FARTHEST_NEWS, BREAKS, word(NEAR_THE_NEW_LAND), ...COURT.map(word),
  ],
  near: NEAR_THE_NEW_LAND,
});

export function anotherFather(folk, child, luck) {
  play(OP.anotherFather, folk, { luck, others: [child], args: (put, word, [place]) => put(place) });
}

// A secret that somebody says aloud now.
export function comesOut(folk, secret, luck, tell) {
  folk.secrets = folk.secrets.filter((other) => other !== secret);
  if (secret.what === 'letters') return;
  play(OP.comesOut, folk, { luck, tell, args: (put, word, places, writeSecret) => writeSecret(secret) });
}

export function withoutALord(folk, seat, luck) {
  play(OP.withoutALord, folk, { luck, args: (put) => put(folk.seats.indexOf(seat)) });
}

export function realmsBreak(folk, luck, tell) {
  play(OP.realmsBreak, folk, { luck, tell });
}

export function court(folk, luck, tell, { mood, quarrel }) {
  play(OP.court, folk, { luck, tell, mood, quarrel });
}
