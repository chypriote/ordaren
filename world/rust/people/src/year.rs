//! One year of the people: people/generations.mjs.

use crate::events::{Event, Kind};
use crate::folk::{Folk, Luck, field, AMBITION, CLEVERNESS, STRENGTH};
use crate::folk::GROVE;
use crate::js;
use crate::math::{less, round};
use crate::people::New;
use crate::words::*;

impl Folk {
    fn deaths(&mut self, all: &Luck) {
        let old = self.rules.generations.old;
        for i in self.order.clone() {
            let mut luck = all.at_word(self.all[i].id);
            if !self.all[i].alive() {
                continue;
            }
            let age = self.age(i);
            let spared = if self.all[i].hero { self.rules.generations.hero_danger } else { 1.0 };
            if !luck.happens(spared * self.rules.danger[(age.max(0.0) as usize).min(self.rules.danger.len() - 1)]) {
                continue;
            }
            self.dies(i, if age > old { OLD_AGE_DEATH } else { A_SICKNESS });
            let (home, group) = (self.all[i].home, self.all[i].group);
            if self.all[i].is == CABAL {
                let years = round(luck.near(28.0, 45.0));
                let mut stats = [None; 5];
                stats[AMBITION] = Some(round(luck.near(6.0, 10.0)));
                self.new_person(&mut luck, New { home, group, is: CABAL, years, stats, ..New::default() });
            }
            if self.all[i].is == APPRENTICE {
                let people = self.all[i].people;
                let years = round(luck.near(18.0, 26.0));
                self.new_person(&mut luck, New { home, group, people, is: APPRENTICE, years, ..New::default() });
            }
        }
    }

    /// The sword of a dead bearer goes to another knight of the order, who gets a name on this day.
    fn pass_swords(&mut self, luck: &mut Luck) {
        let dead: Vec<usize> = self.order.iter().copied().filter(|&i| !self.all[i].alive() && truthy(self.all[i].sword)).collect();
        for i in dead {
            let (home, order, sword) = (self.all[i].home, self.all[i].order, self.all[i].sword);
            if let Some(hero) = self.hero_for_a_sword(i, luck) {
                self.set_order(hero, order);
                self.set_sword(hero, sword);
                self.set_is(hero, BEARER);
                self.set_sword(i, EMPTY);
                continue;
            }
            let years = round(luck.near(22.0, 38.0));
            let mut stats = [None; 5];
            stats[STRENGTH] = Some(round(luck.near(4.0, 9.0)));
            self.new_person(luck, New { home, group: order, order, is: BEARER, sword, years, stats, ..New::default() });
            self.set_sword(i, EMPTY);
        }
    }

    /// A young hero without a seat takes the sword of a dead bearer more often than somebody new, most of all from a near order.
    fn hero_for_a_sword(&mut self, dead: usize, luck: &mut Luck) -> Option<usize> {
        let rules = self.rules.generations;
        for i in self.order.clone() {
            let one = &self.all[i];
            if !one.hero || !one.alive() || one.fled() || truthy(one.sword) || truthy(one.is) || self.age(i) < rules.first_marriage || self.age(i) > rules.hero_sword_until {
                continue;
            }
            let id = one.id;
            if !self.seats.iter().any(|seat| seat.holder == id) && luck.happens(rules.hero_sword * less(self.homes_apart(i, dead), rules.far_for_a_wedding, 8.0)) {
                return Some(i);
            }
        }
        None
    }

    /// Somebody follows on each seat whose holder is dead or has fled.
    pub fn fill_seats(&mut self, luck: &mut Luck, quiet: bool) {
        let mut seat = 0;
        while seat < self.seats.len() {
            if truthy(self.seats[seat].regent) {
                self.end_of_regent(seat, luck, quiet);
            }
            let holder = self.find(self.seats[seat].holder);
            if !holder.is_some_and(|i| self.all[i].alive() && !self.all[i].fled()) {
                let mood = self.mood(self.seats[seat].land);
                self.follow(seat, luck, quiet, mood);
            }
            seat += 1;
        }
    }

    /// Who belongs to a family with a seat, and may marry.
    fn single(&self, i: usize) -> bool {
        let one = &self.all[i];
        one.alive() && !truthy(one.spouse) && !truthy(one.sword) && !truthy(one.is) && !one.fled() && self.age(i) >= self.rules.generations.first_marriage
    }

    fn marriages(&mut self, all: &Luck) {
        let rules = self.rules.generations;
        let free: Vec<usize> = self.order.iter().copied().filter(|&i| self.single(i)).collect();
        let mut first = std::collections::HashSet::new();
        for s in 0..self.seats.len() {
            if [FIRST_CHILD, FIRST_DAUGHTER, THE_OLDEST].contains(&self.seats[s].how) {
                first.insert(self.seats[s].holder);
                if let Some(&heir) = self.heirs(s).first() {
                    first.insert(self.all[heir].id);
                }
            }
        }
        for &one in &free {
            if truthy(self.all[one].spouse) || !self.all[one].alive() {
                continue;
            }
            let mut luck = all.at_word(self.all[one].id);
            let promised = self.all[one].promised;
            let other = promised.and_then(|promised| self.find(promised.to));
            if let (Some(promised), Some(other)) = (promised, other.filter(|&other| self.single(other))) {
                // Both wait for each other.
                let keeps = match promised.why {
                    LOVE => rules.keeps_love,
                    DEAL => rules.keeps_deal,
                    PEACE => rules.keeps_peace,
                    _ => f64::NAN,
                };
                if !luck.happens(keeps) {
                    continue;
                }
                self.unpromise(one);
                self.unpromise(other);
                let (from, to) = (self.all[one].group, self.all[other].group);
                let calm = self.peace(one, other).max(2.0);
                self.marry(one, other);
                let hate = self.quarrel(from, to);
                let numbers = [f64::from(from), f64::from(to), f64::from(self.all[one].id), f64::from(self.all[other].id), f64::from(promised.why), hate, calm];
                Event::new(Kind::APromisedMarriage, numbers).tell();
                continue;
            }
            // The other one is still a child.
            if promised.is_some_and(|promised| promised.why == PEACE) {
                continue;
            }
            let wish = if self.all[one].widowed { rules.marries_again } else { rules.marries };
            if !luck.happens(wish * less(self.age(one), rules.too_old, 12.0)) {
                continue;
            }
            // A family with an old enemy sometimes gives a child for a peace.
            let mut fits = Vec::new();
            for &two in &free {
                let (mine, theirs) = (&self.all[one], &self.all[two]);
                if self.single(two)
                    && theirs.promised.is_none()
                    && theirs.woman != mine.woman
                    && theirs.people == mine.people
                    && !(first.contains(&mine.id) && first.contains(&theirs.id) && !luck.happens(0.15))
                    && !self.kin(one, two)
                {
                    fits.push(two);
                }
            }
            // The two families look for somebody who lives near and has nearly the same age.
            let fit = |folk: &Folk, two: usize| {
                less((folk.all[two].born - folk.all[one].born).abs(), rules.years_between, 8.0) * less(folk.homes_apart(one, two), rules.far_for_a_wedding, 8.0)
            };
            let best = (luck.happens(rules.with_a_family) && !fits.is_empty()).then(|| {
                let weights: Vec<f64> = fits
                    .iter()
                    .map(|&two| {
                        let near = fit(self, two);
                        let quarrel = self.quarrel(self.all[one].group, self.all[two].group);
                        near * (0.08 + 0.92 * less(quarrel, rules.enemies, 12.0)) / (100.0 + self.homes_apart(one, two))
                    })
                    .collect();
                fits[luck.pick(&weights)]
            });
            let two = best.filter(|&best| luck.happens(fit(self, best)));
            let Some(two) = two else {
                let (home, group, people, woman) = (self.all[one].home, self.all[one].group, self.all[one].people, !self.all[one].is_woman());
                let years = round(self.age(one) + luck.near(-6.0, 6.0)).max(rules.first_marriage);
                let partner = self.new_person(&mut luck, New { home, group, people, woman: Some(woman), years, ..New::default() });
                self.marry(one, partner);
                continue;
            };
            let (stays, comes) = if first.contains(&self.all[two].id) && !first.contains(&self.all[one].id) { (two, one) } else { (one, two) };
            let (from, calm) = (self.all[comes].group, self.peace(one, two));
            self.marry(stays, comes);
            let land = self.all[stays].group;
            if from != land {
                let both = first.contains(&self.all[one].id) && first.contains(&self.all[two].id);
                let hate = self.quarrel(land, from);
                let numbers = [f64::from(land), f64::from(from), f64::from(self.all[stays].id), f64::from(self.all[comes].id), f64::from(both), hate, calm];
                Event::new(Kind::AMarriage, numbers).tell();
            }
        }
    }

    fn births(&mut self, all: &Luck) {
        let rules = self.rules.generations;
        for mother in self.order.clone() {
            let mut luck = all.at_word(self.all[mother].id);
            let years = self.age(mother);
            let one = &self.all[mother];
            if !one.is_woman() || !one.alive() || !truthy(one.spouse) || years > rules.last_child || !luck.happens(rules.birth * (1.0 - (years - rules.first_marriage) / 40.0)) {
                continue;
            }
            let father = self.who(self.all[mother].spouse);
            if self.all[mother].fled() || self.all[father].fled() {
                continue;
            }
            let (home, group) = (self.all[mother].home, self.all[mother].group);
            let child = self.new_person(&mut luck, New { home, group, parents: vec![mother, father], ..New::default() });
            self.another_father(child, &mut luck);
            if luck.happens(rules.dies_at_birth) {
                self.dies(mother, BIRTH_OF_A_CHILD);
                self.set_widowed(father);
            }
        }
    }

    fn life_changes(&mut self) {
        let weak = self.rules.generations.weak;
        let old = self.rules.generations.old;
        let mut seat = 0;
        while seat < self.seats.len() {
            let (holder, since) = (self.seats[seat].holder, self.seats[seat].since);
            let years = self.year - since;
            if years == 10.0 || years == 20.0 {
                let one = self.who(holder);
                let why = js::years(years);
                if !self.all[one].life.contains(&why) {
                    self.change(one, CLEVERNESS, 1.0, why);
                }
            }
            seat += 1;
        }
        for i in self.order.clone() {
            let years = self.age(i);
            if !self.all[i].alive() {
                continue;
            }
            let training = self.training_of(i, years);
            if training.to_bits() != self.all[i].training.to_bits() {
                self.all[i].training = training;
                js::set(i, field::TRAINING, training);
            }
            if years < weak {
                continue;
            }
            if (years - weak) % 6.0 == 0.0 {
                self.change(i, STRENGTH, -1.0, OLD_AGE);
            }
            if years > old && years % 8.0 == 0.0 {
                self.change(i, CLEVERNESS, -1.0, FORGETS_THINGS);
            }
        }
    }

    fn yearly_choices(&mut self, luck: &mut Luck) {
        let mut seat = 0;
        while seat < self.seats.len() {
            if self.seats[seat].how == ELECTION && self.year % 5.0 == self.seats[seat].votes {
                let mood = self.mood(self.seats[seat].land);
                self.election(seat, luck, false, mood);
            }
            // Nobody wants the task, so most often the same person does it again.
            if self.seats[seat].how == EACH_YEAR && luck.happens(0.25) {
                self.follow(seat, luck, false, f64::NAN);
            }
            if self.seats[seat].how == BEST_FIGHTER && luck.happens(0.04) {
                self.dies(self.who(self.seats[seat].holder), A_DUEL);
                self.follow(seat, luck, false, f64::NAN);
            }
            let land = self.seats[seat].land;
            if self.seats[seat].has(GROVE) && !self.order.iter().any(|&i| self.all[i].alive() && self.all[i].is == APPRENTICE && self.all[i].group == land && self.age(i) < 38.0) {
                let home = self.all[self.who(self.seats[seat].holder)].home;
                let years = round(luck.near(18.0, 26.0));
                self.new_person(luck, New { home, group: land, people: OLMIRI, is: APPRENTICE, years, ..New::default() });
            }
            seat += 1;
        }
    }

    /// The world follows only the close family of a seat, and people with a sword or a secret. The others live on without a name.
    fn forget(&mut self) {
        let mut stays = vec![false; self.all.len()];
        let mut stay = |folk: &Folk, id: Word| {
            if let Some(i) = folk.find(id) {
                stays[i] = true;
            }
        };
        fn down(folk: &Folk, id: Word, deep: u32, stay: &mut impl FnMut(&Folk, Word)) {
            for child in folk.children_of(id) {
                let child = &folk.all[child];
                stay(folk, child.id);
                stay(folk, child.spouse);
                if deep > 0 {
                    down(folk, child.id, deep - 1, stay);
                }
            }
        }
        for claim in &self.claims {
            stay(self, claim.who);
        }
        for secret in &self.secrets {
            for id in [secret.who, secret.real, secret.with] {
                stay(self, id);
            }
        }
        for seat in &self.seats {
            let holder = &self.all[self.who(seat.holder)];
            for id in [seat.holder, seat.regent, seat.behind, holder.spouse].into_iter().chain(holder.parents.iter().copied()) {
                stay(self, id);
            }
            down(self, seat.holder, 2, &mut stay);
            for &parent in &holder.parents {
                down(self, parent, 2, &mut stay);
                // Where the oldest follows, the cousins count too.
                if seat.how == THE_OLDEST {
                    for grandparent in self.find(parent).into_iter().flat_map(|one| self.all[one].parents.clone()) {
                        stay(self, grandparent);
                        down(self, grandparent, 2, &mut stay);
                    }
                }
            }
        }
        for seat in &self.seats {
            if let Some(old) = self.find(seat.old) {
                stay(self, seat.old);
                down(self, seat.old, 2, &mut stay);
                for &parent in &self.all[old].parents {
                    stay(self, parent);
                    down(self, parent, 2, &mut stay);
                }
            }
        }
        for &i in &self.order {
            let one = &self.all[i];
            if one.alive() && (one.hero || truthy(one.sword) || truthy(one.is) || one.promised.is_some() || !one.grudges.is_empty()) {
                stay(self, one.id);
                for grudge in &one.grudges {
                    stay(self, grudge.who);
                }
            }
        }
        // Only the parents of those who stay until here, not of their parents.
        for i in (0..stays.len()).filter(|&i| stays[i]).collect::<Vec<_>>() {
            for &parent in &self.all[i].parents {
                if let Some(parent) = self.find(parent) {
                    stays[parent] = true;
                }
            }
        }
        for &i in &self.order {
            if !stays[i] {
                js::forget(i);
                self.by_id.remove(&self.all[i].id);
            }
        }
        self.order.retain(|&i| stays[i]);
        for i in self.order.clone() {
            if truthy(self.all[i].spouse) && self.find(self.all[i].spouse).is_none() {
                self.set_spouse(i, NULL);
            }
        }
    }

    /// JavaScript counts folk.year up after this.
    pub fn a_year(&mut self, luck: &Luck) {
        let year = crate::folk::year_text(self.year);
        let own = |part: &str| luck.at(&["people", &year, part]);
        self.deaths(&own("deaths"));
        self.fill_seats(&mut own("seats"), false);
        self.comes_back(&mut own("claims"), false);
        self.court(&own("court"));
        self.heart(&own("heart"));
        self.yearly_choices(&mut own("choices"));
        self.marriages(&own("marriages"));
        self.births(&own("births"));
        self.life_changes();
        self.pass_swords(&mut own("swords"));
        self.forget();
    }
}
