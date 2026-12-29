//! How well a person can fight: war/training.mjs, which has the same two functions.

use crate::folk::{Folk, Taught, Teacher, AMBITION, CLEVERNESS, LOYALTY, set};
use crate::words::{APPRENTICE, BEARER, BRIGAND, CABAL, COURT, ONDAVAN, SLAVE, WATCH, WIZARD, truthy};

impl Folk {
    /// Where a person trains at an age, in points of a year.
    fn practice(&self, i: usize, years: f64) -> f64 {
        let rules = &self.rules.training;
        let one = &self.all[i];
        let sword = truthy(one.sword);
        if truthy(one.people) && one.people != ONDAVAN && !sword {
            return 0.0;
        }
        if [WIZARD, CABAL, APPRENTICE, SLAVE].contains(&one.is) {
            return 0.0;
        }
        if one.is == BRIGAND || one.is == WATCH {
            return if years >= 16.0 { rules.guard } else { 0.0 };
        }
        let school = |later: f64| if years < rules.school_age { rules.home } else if years < rules.adult { rules.school } else { later };
        if sword || one.is == BEARER {
            return if years < rules.school_age { 0.0 } else if years < rules.adult { rules.school } else { rules.order };
        }
        if years < rules.first_sword {
            return 0.0;
        }
        if one.is == COURT {
            return school(rules.court);
        }
        if years < rules.rules { rules.home } else { 0.0 }
    }

    pub fn training_of(&self, i: usize, age: f64) -> f64 {
        let rules = &self.rules.training;
        let one = &self.all[i];
        let [cleverness, ambition] = [one.stats[CLEVERNESS], one.stats[AMBITION]];
        let teacher = match one.teacher {
            Taught::By(teacher) => Some(teacher),
            Taught::Nobody => None,
            Taught::Unset if truthy(one.sword) => None,
            Taught::Unset => Some(Teacher { training: rules.knight_training, cleverness: rules.knight_cleverness, loyalty: rules.knight_loyalty }),
        };
        // Only a sword bearer of an order has a teacher of the own.
        let knows = if matches!(one.teacher, Taught::By(_)) { 1.0 } else { rules.knows_no_living_sword };
        let learns = |now: f64, points: f64| now + points * (0.75 + 0.05 * cleverness) * (1.0 - now / 100.0);
        let (mut now, mut best) = (0.0_f64, 0.0_f64);
        let mut years = rules.first_sword;
        while years < age {
            let points = self.practice(i, years);
            let taught = match teacher {
                Some(teacher) if points != rules.school && years < rules.pupil => {
                    let help = ((teacher.training - now) / 40.0).max(0.0).min(1.0) * (cleverness + teacher.cleverness) / 20.0 * ambition.max(teacher.loyalty) / 10.0;
                    1.0 + knows * help
                }
                _ => 1.0,
            };
            if points != 0.0 {
                now = learns(now, points * taught * if years < 16.0 { rules.child } else { 1.0 });
            } else {
                now = (best * rules.stays).max(now - 1.0);
            }
            best = best.max(now);
            years += 1.0;
        }
        let mut duels = if set(one.duels) { one.duels } else { 0.0 };
        while duels > 0.0 {
            now = learns(now, rules.duel);
            duels -= 1.0;
        }
        now
    }

    /// The best older knight with a living sword teaches the young ones. The first one of the best counts.
    pub fn teacher_of(&self, i: usize, bearers: &[usize]) -> Taught {
        let mut best: Option<Teacher> = None;
        for &other in bearers {
            let older = &self.all[other];
            if other != i && self.all[i].born - older.born >= 10.0 && best.is_none_or(|best| older.training > best.training) {
                best = Some(Teacher { training: older.training, cleverness: older.stats[CLEVERNESS], loyalty: older.stats[LOYALTY] });
            }
        }
        best.map_or(Taught::Unset, Taught::By)
    }
}
