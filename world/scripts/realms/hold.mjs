// Decides, year by year, if a town that was taken still obeys. A far town is harder to rule: news, orders and help come late.
// It is not always lost.
import { rate } from '../shared/lists.mjs';

const NEWS = rate('News'), MARCH = rate('Army on the march');
// So many guards keep 100 people of the town quiet.
const GUARDS = 0.03;

// held: { km, people, guard, loyalty, years, byForce, wanted }. "years" is how long it obeys, "wanted" the quarrel of a neighbor about it, 0 to 10.
// Rules: realms 10, realms 11.
export function risk({ km, people, guard, loyalty, years, byForce, wanted }) {
  const far = 1 + km / NEWS / 10;
  const angry = (11 - loyalty) / 6 * (byForce ? 1 + 1.5 * 0.5 ** (years / 15) : 1) * (1 + wanted / 10);
  const watched = Math.min(3, Math.max(0.5, people * GUARDS / Math.max(guard, 1)));
  return Math.min(0.6, 0.005 * far * angry * watched);
}

export function year(held, luck) {
  // After some quiet years, people get used to the new ruler.
  const loyalty = held.loyalty < 6 && luck.happens(0.1 / (1 + held.km / 2000)) ? held.loyalty + 1 : held.loyalty;
  const next = { ...held, loyalty, years: held.years + 1 };
  if (!luck.happens(risk(held))) return { ...next, event: 'obeys' };
  // A town with few guards or a hated ruler rises. A town that is only far away stops to send grain and letters.
  const fights = held.guard < held.people * GUARDS || loyalty <= 4;
  // The message walks to the ruler, and then the army walks back.
  return { ...next, event: fights ? 'rises' : 'stops obeying', helpAfterDays: Math.round(held.km / NEWS + held.km / MARCH) };
}
