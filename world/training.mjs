// How well a person can fight, from 0 to 100: where they trained, for how many years, with which teacher, and how many duels they lived through.
// A master is above 90, a knight of an order is near 40 at the age of 20, and nobody reaches 100.
import { rate } from './lists.mjs';

const [HOME, SCHOOL, ORDER, COURT, GUARD] = ['at home with a wooden sword', 'at a school', 'in an order of knights', 'as a court knight', 'as a guard or a brigand'].map((where) => rate(`Training ${where}`));
const DUEL = rate('Training by one duel');
const CHILD = 1 + rate('More training for children under 16') / 100, STAYS = rate('Skill that stays without training') / 100;
const FIRST_SWORD = 7, SCHOOL_AGE = 10, ADULT = 18, PUPIL = 26;
// Who has a seat or waits for one stops to train at this age.
const RULES = 30;

// Where a person trains at an age, in points of a year.
function practice(one, years) {
  if (one.people && one.people !== 'Ondavan' && !one.sword) return 0;
  if (['wizard', 'cabal', 'apprentice', 'slave'].includes(one.is)) return 0;
  if (one.is === 'brigand' || one.is === 'watch') return years >= 16 ? GUARD : 0;
  if (one.sword || one.is === 'bearer') return years < SCHOOL_AGE ? 0 : years < ADULT ? SCHOOL : ORDER;
  if (years < FIRST_SWORD) return 0;
  if (years < ADULT) return HOME;
  return one.is === 'court' ? COURT : years < RULES ? HOME : 0;
}

// A teacher helps when both are clever, and when the pupil wants it or the teacher is loyal. Who is nearly as good learns little from the teacher.
const help = (one, teacher, now) => Math.min(1, Math.max(0, (teacher.training - now) / 40)) * (one.cleverness + teacher.cleverness) / 20 * Math.max(one.ambition, teacher.loyalty) / 10;

export function trainingOf(one, age) {
  const { cleverness } = one;
  const learns = (now, points) => now + points * (0.75 + 0.05 * cleverness) * (1 - now / 100);
  let now = 0, best = 0;
  for (let years = FIRST_SWORD; years < age; years++) {
    const points = practice(one, years);
    const taught = one.teacher && years >= ADULT && years < PUPIL ? 1 + help(one, one.teacher, now) : 1;
    if (points) now = learns(now, points * taught * (years < 16 ? CHILD : 1));
    else now = Math.max(best * STAYS, now - 1);
    best = Math.max(best, now);
  }
  for (let duels = one.duels ?? 0; duels > 0; duels--) now = learns(now, DUEL);
  return now;
}

// In an order, the best older knight with a living sword teaches the young ones.
export function teacherOf(one, bearers) {
  const older = bearers.filter((other) => other !== one && one.born - other.born >= 10).map((other) => ({ training: other.training, cleverness: other.cleverness, loyalty: other.loyalty }));
  return older.sort((first, second) => second.training - first.training)[0];
}

// Both learn from a duel, when they live.
export const learn = (...people) => people.forEach((one) => { one.duels = (one.duels ?? 0) + 1; });
