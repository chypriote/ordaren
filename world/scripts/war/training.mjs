// How well a person can fight, from 0 to 100: where they trained, for how many years, with which teacher, and how many duels they lived through.
// A master is above 90, a knight of an order is near 40 at the age of 20, and nobody reaches 100.
import { tune } from '../people/rust.mjs';

// Points in a year, from 0 to 100, for a beginner; who knows more learns less. At home with a wooden sword, at a school (from about 10,
// each day with one aim), in an order of knights, as a court knight, and as a guard or a brigand.
const [HOME, SCHOOL, ORDER, COURT, GUARD] = [1.5, 3.5, 4, 2.5, 1];
// Points by one duel.
const DUEL = 1;
// Children under 16 learn more. Of the best years, this part of the skill stays without training.
const CHILD = 1 + 50 / 100, STAYS = 60 / 100;
// A teacher who knows no living sword gives this part of the help of a teacher of an order with the same skill.
const KNOWS_NO_LIVING_SWORD = 60 / 100;
const FIRST_SWORD = 7, SCHOOL_AGE = 10, ADULT = 18, PUPIL = 26;
// Who has a seat or waits for one stops to train at this age.
const RULES = 30;

// Where a person trains at an age, in points of a year.
// Rule: war 17.
function practice(one, years) {
  if (one.people && one.people !== 'Ondavan' && !one.sword) return 0;
  if (['wizard', 'cabal', 'apprentice', 'slave'].includes(one.is)) return 0;
  if (one.is === 'brigand' || one.is === 'watch') return years >= 16 ? GUARD : 0;
  if (one.sword || one.is === 'bearer') return years < SCHOOL_AGE ? 0 : years < ADULT ? SCHOOL : ORDER;
  if (years < FIRST_SWORD) return 0;
  if (one.is === 'court') return years < SCHOOL_AGE ? HOME : years < ADULT ? SCHOOL : COURT;
  return years < RULES ? HOME : 0;
}

// A teacher helps when both are clever, and when the pupil wants it or the teacher is loyal. Who is nearly as good learns little from the teacher.
// Rule: war 19.
const help = (one, teacher, now) => Math.min(1, Math.max(0, (teacher.training - now) / 40)) * (one.cleverness + teacher.cleverness) / 20 * Math.max(one.ambition, teacher.loyalty) / 10;

// Rules: war 18, war 20.
export function trainingOf(one, age) {
  const { cleverness } = one;
  // Each land has teachers, but only the orders fight with living swords and against them. A school has its teachers in its points.
  const teacher = one.teacher !== undefined ? one.teacher : one.sword ? null : OLD_KNIGHT;
  // Only a sword bearer of an order has a teacher of the own (people.mjs).
  const knows = one.teacher ? 1 : KNOWS_NO_LIVING_SWORD;
  const learns = (now, points) => now + points * (0.75 + 0.05 * cleverness) * (1 - now / 100);
  let now = 0, best = 0;
  for (let years = FIRST_SWORD; years < age; years++) {
    const points = practice(one, years);
    const taught = teacher && points !== SCHOOL && years < PUPIL ? 1 + knows * help(one, teacher, now) : 1;
    if (points) now = learns(now, points * taught * (years < 16 ? CHILD : 1));
    else now = Math.max(best * STAYS, now - 1);
    best = Math.max(best, now);
  }
  for (let duels = one.duels ?? 0; duels > 0; duels--) now = learns(now, DUEL);
  return now;
}

// The teacher in a land without an order: an old knight of a court.
const OLD_KNIGHT = { cleverness: 5, ambition: 5, loyalty: 6, is: 'court', teacher: null };
OLD_KNIGHT.training = trainingOf(OLD_KNIGHT, 50);

// world/rust/people has practice(), trainingOf() and teacherOf() too. A change goes to both.
tune('training', { numbers: () => [HOME, SCHOOL, ORDER, COURT, GUARD, DUEL, CHILD, STAYS, KNOWS_NO_LIVING_SWORD, FIRST_SWORD, SCHOOL_AGE, ADULT, PUPIL, RULES, OLD_KNIGHT.training, OLD_KNIGHT.cleverness, OLD_KNIGHT.loyalty] });

// In an order, the best older knight with a living sword teaches the young ones.
// Rule: war 19.
export function teacherOf(one, bearers) {
  const older = bearers.filter((other) => other !== one && one.born - other.born >= 10).map((other) => ({ training: other.training, cleverness: other.cleverness, loyalty: other.loyalty }));
  return older.sort((first, second) => second.training - first.training)[0];
}

// Both learn from a duel, when they live.
export const learn = (...people) => people.forEach((one) => { one.duels = (one.duels ?? 0) + 1; });
