//! What people do for love, friendship and hate: people/heart.mjs.

use crate::events::{Event, Kind};
use crate::folk::{Folk, Luck, field, AMBITION, CLEVERNESS, COURAGE, LOYALTY, STRENGTH};
use crate::folk::{From, RULES_TOWN};
use crate::js;
use crate::math::{less, more};
use crate::words::*;

impl Folk {
    /// The seats of the ruling families.
    pub fn houses(&self) -> Vec<usize> {
        (0..self.seats.len()).filter(|&s| self.seats[s].has(RULES_TOWN) && [FIRST_CHILD, THE_OLDEST, HEADS_CHOOSE, RISING_LEADER].contains(&self.seats[s].how)).collect()
    }
    pub fn homes_apart(&self, one: usize, two: usize) -> f64 {
        let (one, two) = (self.all[one].home, self.all[two].home);
        if one == two { 0.0 } else { js::km(one, two) }
    }
    fn is_free(&self, i: usize) -> bool {
        let one = &self.all[i];
        one.alive() && !truthy(one.spouse) && !truthy(one.sword) && !truthy(one.is) && !one.fled() && one.promised.is_none()
    }
    fn leaves(&mut self, i: usize) {
        self.set_fled(i, self.year);
        self.set_home(i, self.rules.heart.new_life as Word);
        self.set_group(i, self.rules.heart.new_life as Word);
    }
    fn id(&self, i: usize) -> f64 {
        f64::from(self.all[i].id)
    }

    fn love(&mut self, luck: &Luck) {
        let rules = self.rules.heart;
        for seat in self.houses() {
            let ruler = self.who(self.seats[seat].holder);
            for one in self.children_of(self.all[ruler].id) {
                let mut own = luck.at_word(self.all[one].id);
                if !self.is_free(one) || !self.adult(one) || self.all[one].group != self.seats[seat].land || !own.happens(rules.loves * less(self.age(one), rules.young, 8.0)) {
                    continue;
                }
                // The two must meet: at a market, a wedding or a talk about a peace. The family says no because of the old quarrel.
                let houses = self.houses();
                let possible: Vec<usize> = self
                    .order
                    .iter()
                    .copied()
                    .filter(|&two| {
                        let (first, second) = (&self.all[one], &self.all[two]);
                        self.is_free(two) && self.adult(two) && second.woman != first.woman && second.people == first.people && second.group != first.group
                            && houses.iter().any(|&s| self.seats[s].land == second.group) && !self.kin(one, two)
                    })
                    .collect();
                let mut enemies = Vec::new();
                for two in possible {
                    let quarrel = self.quarrel(self.all[one].group, self.all[two].group);
                    let part = more(quarrel, rules.an_enemy, 6.0) * less(self.homes_apart(one, two), rules.near, 4.0) * less((self.all[two].born - self.all[one].born).abs(), 10.0, 6.0);
                    if own.happens(part) {
                        enemies.push(two);
                    }
                }
                if enemies.is_empty() {
                    continue;
                }
                let two = own.one(&enemies);
                let end = own.pick(&[self.all[ruler].stats[LOYALTY], self.all[one].stats[COURAGE], self.all[ruler].stats[AMBITION]]);
                let numbers = [f64::from(self.all[one].group), f64::from(self.all[two].group), self.id(one), self.id(two), self.id(ruler), end as f64];
                if end == 2 {
                    for lover in [one, two] {
                        self.change(lover, LOYALTY, -1.0, TOOK_THE_ONE_THEY_LOVED);
                    }
                } else {
                    self.marry(one, two);
                }
                if end == 1 {
                    self.leaves(one);
                    self.leaves(two);
                }
                Event::new(Kind::LoveAgainstTheFamily, numbers).tell();
            }
        }
    }

    fn marriages_end(&mut self, luck: &Luck) {
        let rules = self.rules.heart;
        for seat in self.houses() {
            let one = self.who(self.seats[seat].holder);
            let partner = self.find(self.all[one].spouse);
            let mut own = luck.at_word(self.all[one].id);
            let Some(two) = partner else { continue };
            let Some(From { group, home, family, since }) = self.all[two].from else { continue };
            if group == self.all[one].group {
                continue;
            }
            let hate = self.quarrel(self.all[one].group, group);
            let is_empty = !self.children_of(self.all[one].id).into_iter().any(|i| self.all[i].alive());
            let quarrel = own.happens(rules.war_in_the_house * more(hate, rules.a_large_quarrel, 8.0));
            let no_child = !quarrel
                && is_empty
                && own.happens(rules.sends_home * self.wants_more(one) * more(self.year - since, rules.no_child, 6.0) * less(self.age(one), rules.too_old, 12.0));
            if !quarrel && !no_child {
                continue;
            }
            self.set_spouse(one, NULL);
            self.set_spouse(two, NULL);
            self.set_widowed(one);
            self.set_home(two, home);
            self.set_group(two, group);
            self.all[two].family = family;
            js::set_word(two, field::FAMILY, family);
            self.all[two].from = None;
            js::set_word(two, field::FROM, NULL);
            Event::new(Kind::AMarriageEnds, [f64::from(self.all[one].group), f64::from(group), self.id(two), self.id(one), f64::from(no_child)]).tell();
        }
    }

    fn friends(&mut self, luck: &Luck) {
        let rules = self.rules.heart;
        let free: Vec<(usize, Word)> = self
            .houses()
            .into_iter()
            .map(|s| (self.who(self.seats[s].holder), &self.seats[s]))
            .filter(|&(holder, seat)| self.adult(holder) && !truthy(seat.regent))
            .map(|(holder, seat)| (holder, seat.land))
            .collect();
        for &(one, land) in &free {
            let mut own = luck.at_word(self.all[one].id);
            // Who has a friend looks less for the next one.
            let part = rules.friends * more(self.all[one].stats[LOYALTY], rules.loyal, 5.0) * less(self.friends_of(one).len() as f64, rules.many_friends, 3.0);
            if !own.happens(part) {
                continue;
            }
            let fits: Vec<(usize, Word)> = free
                .iter()
                .copied()
                .filter(|&(two, _)| two != one && !self.all[one].friends.contains(&self.all[two].id) && self.homes_apart(one, two) < f64::INFINITY)
                .collect();
            let mut near = Vec::new();
            for (two, other) in fits {
                let quarrel = self.quarrel(land, other);
                let part = more(self.all[two].stats[LOYALTY], rules.loyal, 5.0)
                    * less(self.homes_apart(one, two), rules.neighbors, 6.0)
                    * less((self.all[one].born - self.all[two].born).abs(), rules.same_age, 5.0)
                    * less(quarrel, rules.no_quarrel, 6.0);
                if own.happens(part) {
                    near.push((two, other));
                }
            }
            if near.is_empty() {
                continue;
            }
            let (two, other) = own.one(&near);
            for (who, friend) in [(one, self.all[two].id), (two, self.all[one].id)] {
                self.all[who].friends.push(friend);
                js::befriend(who, friend);
            }
            Event::new(Kind::Friends, [f64::from(land), f64::from(other), self.id(one), self.id(two)]).tell();
        }
    }

    fn youngest(&self, houses: &[usize], land: Word) -> Vec<usize> {
        let rules = &self.rules.heart;
        let holder = self.seats[*houses.iter().find(|&&s| self.seats[s].land == land).unwrap()].holder;
        self.children_of(holder).into_iter().filter(|&i| self.is_free(i) && self.age(i) >= rules.child_from && self.age(i) <= rules.child_to).collect()
    }

    fn promises(&mut self, luck: &Luck) {
        let rules = self.rules.heart;
        let houses = self.houses();
        for &mine in &houses {
            let (land, holder) = (self.seats[mine].land, self.seats[mine].holder);
            let mut own = luck.at(&["promise", &crate::folk::text(holder)]);
            let one = self.who(holder);
            if !own.happens(rules.promises * more(self.all[one].stats[CLEVERNESS], rules.loyal, 4.0)) {
                continue;
            }
            // A family gives a child for a peace only to an enemy who lives near. A quarrel in blood is too large for it.
            let mut with = Vec::new();
            for &seat in &houses {
                if self.seats[seat].land == land {
                    continue;
                }
                let other = self.who(self.seats[seat].holder);
                if self.all[other].people != self.all[one].people {
                    continue;
                }
                let quarrel = self.quarrel(land, self.seats[seat].land);
                if own.happens(more(quarrel, rules.an_enemy, 6.0) * less(self.homes_apart(one, other), rules.near, 4.0)) {
                    with.push(seat);
                }
            }
            let mut pairs = Vec::new();
            for seat in with {
                for child in self.youngest(&houses, land) {
                    for two in self.youngest(&houses, self.seats[seat].land) {
                        if self.all[two].woman != self.all[child].woman && !self.kin(child, two) {
                            pairs.push((child, two, seat));
                        }
                    }
                }
            }
            if pairs.is_empty() {
                continue;
            }
            let (child, two, seat) = own.one(&pairs);
            let (first, second) = (self.all[child].id, self.all[two].id);
            self.promise(child, second, holder);
            self.promise(two, first, self.seats[seat].holder);
            Event::new(Kind::APromise, [land, self.seats[seat].land, first, second].map(f64::from)).tell();
        }
        for i in self.order.clone() {
            let Some(promised) = self.all[i].promised.filter(|promised| promised.why == PEACE) else { continue };
            let other = self.find(promised.to);
            let mut own = luck.at(&["breaks", &crate::folk::text(self.all[i].id)]);
            let ready = |who: usize| self.all[who].alive() && !self.all[who].fled();
            let Some(two) = other.filter(|&two| ready(i) && ready(two)) else {
                self.unpromise(i);
                if let Some(two) = other {
                    self.unpromise(two);
                }
                continue;
            };
            let seat = houses.iter().copied().find(|&s| self.seats[s].land == self.all[i].group);
            let Some(ruler) = seat.map(|s| self.who(self.seats[s].holder)) else { continue };
            // A better offer comes when the child is nearly grown up.
            if self.age(i) < rules.child_to || !own.happens(rules.breaks * self.wants_more(ruler) * self.is_false(ruler)) {
                continue;
            }
            self.unpromise(i);
            self.unpromise(two);
            Event::new(Kind::APromiseIsBroken, [f64::from(self.all[i].group), f64::from(self.all[two].group), self.id(ruler), self.id(i), self.id(two), self.year - promised.since]).tell();
        }
    }

    /// A child whose father or mother was killed: the killer can take it into the own house, or sends it away.
    fn orphans(&mut self, luck: &Luck) {
        let rules = self.rules.heart;
        for i in self.order.clone() {
            let since = self.year - 1.0;
            let Some(place) = self.all[i].grudges.iter().position(|hate| hate.house && hate.since >= since) else { continue };
            let hate = self.all[i].grudges[place];
            let Some(by) = self.find(hate.who) else { continue };
            if !self.all[i].alive() || !self.all[by].alive() || self.adult(i) || self.all[i].fled() || self.all[i].group != self.all[by].group {
                continue;
            }
            self.all[i].grudges[place].house = false;
            js::soften(i, place, false);
            let mut own = luck.at_word(self.all[i].id);
            let Some(seat) = self.houses().into_iter().find(|&s| self.seats[s].holder == self.all[by].id) else { continue };
            if self.all[i].id == self.seats[seat].holder {
                continue;
            }
            let stays = own.happens(more(self.all[by].stats[LOYALTY], rules.loyal, 3.0));
            if stays {
                self.all[i].grudges[place].soft = true;
                js::soften(i, place, true);
            } else {
                self.flees(i, seat);
            }
            Event::new(Kind::AChildOfTheDead, [f64::from(self.seats[seat].land), self.id(i), self.id(by), f64::from(hate.of), f64::from(stays)]).tell();
        }
    }

    fn drop_grudges(&mut self, i: usize, keep: impl Fn(usize) -> bool) {
        let places: Vec<usize> = (0..self.all[i].grudges.len()).filter(|&place| keep(place)).collect();
        self.all[i].grudges = places.iter().map(|&place| self.all[i].grudges[place]).collect();
        let places: Vec<f64> = places.iter().map(|&place| place as f64).collect();
        unsafe { js::keep_grudges(i, places.as_ptr(), places.len()) };
    }

    fn revenge(&mut self, luck: &Luck) {
        let rules = self.rules.heart;
        for i in self.order.clone() {
            if self.all[i].grudges.is_empty() {
                continue;
            }
            let alive: Vec<bool> = self.all[i].grudges.iter().map(|hate| self.find(hate.who).is_some_and(|by| self.all[by].alive())).collect();
            self.drop_grudges(i, |place| alive[place]);
            if !self.adult(i) {
                continue;
            }
            for hate in self.all[i].grudges.clone() {
                let mut own = luck.at(&[&crate::folk::text(self.all[i].id), &crate::folk::text(hate.who)]);
                let Some(by) = self.find(hate.who) else { continue };
                if !self.all[i].alive() || !self.all[by].alive() {
                    continue;
                }
                let grown = self.year - hate.since.max(self.all[i].born + 18.0);
                let (mine, theirs) = (self.all[i].group, self.all[by].group);
                let about = [self.id(i), self.id(by), f64::from(hate.of), f64::from(theirs), f64::from(mine), self.year - hate.since];
                let apart = mine != theirs;
                let is_ruler = |folk: &Folk, who: usize| folk.decides(folk.all[who].group).is_some_and(|ruler| folk.all[ruler].id == folk.all[who].id);
                let rulers = apart && is_ruler(self, i) && is_ruler(self, by);
                let mut numbers = about.to_vec();
                // Takes this hate away.
                let done = |folk: &mut Folk| {
                    let place = folk.all[i].grudges.iter().position(|other| other.who == hate.who && other.since.to_bits() == hate.since.to_bits() && other.of == hate.of);
                    folk.drop_grudges(i, |other| Some(other) != place);
                };
                if own.happens(rules.forgives * if hate.soft { 3.0 } else { 1.0 } * more(self.all[i].stats[LOYALTY], rules.good, 5.0)) {
                    done(self);
                    numbers.extend([f64::from(hate.soft), f64::from(apart), f64::from(mine), f64::from(theirs)]);
                    Event::new(Kind::SomebodyForgives, numbers).tell();
                    continue;
                }
                let part = rules.revenge
                    * if rulers { rules.others_fight } else if hate.soft { 0.4 } else { 1.0 }
                    * more(self.all[i].stats[COURAGE], rules.brave, 4.0)
                    * less(grown, rules.forgets, 4.0);
                if !own.happens(part) {
                    continue;
                }
                done(self);
                // A ruler does not come at night. This ruler has fighters.
                if rulers {
                    numbers.extend([mine, theirs].map(f64::from));
                    Event::new(Kind::ARulerWantsRevenge, numbers).tell();
                    continue;
                }
                let open = own.happens(0.05 * self.all[i].stats[COURAGE]);
                let guards = if is_ruler(self, by) { rules.has_guards } else { 1.0 };
                let strong = |who: usize| self.all[who].stats[COURAGE] + self.all[who].stats[CLEVERNESS] + self.all[who].stats[STRENGTH];
                let wins = own.happens(strong(i) / (strong(i) + guards * strong(by)));
                let (dead, lives) = if wins { (by, i) } else { (i, by) };
                let caught = !wins && !open && own.happens(0.4);
                let deaths = if hate.deaths.is_nan() { 1.0 } else { hate.deaths } + 1.0;
                if !caught {
                    self.dies(dead, if open { A_DUEL } else { REVENGE });
                    self.wrongs(lives, dead, deaths);
                } else {
                    self.leaves(i);
                }
                // Who killed a ruler cannot stay.
                if wins && !open && !truthy(self.all[i].sword) && !self.houses().into_iter().any(|s| self.seats[s].holder == self.all[i].id) {
                    self.leaves(i);
                }
                let end = if caught { 0.0 } else if wins { 1.0 } else { 2.0 };
                numbers.extend([f64::from(open), end, deaths, f64::from(apart), f64::from(self.all[i].group), f64::from(self.all[by].group)]);
                Event::new(Kind::Revenge, numbers).tell();
            }
        }
    }

    pub fn heart(&mut self, luck: &Luck) {
        self.love(&luck.at(&["love"]));
        self.marriages_end(&luck.at(&["marriages end"]));
        self.friends(&luck.at(&["friends"]));
        self.promises(&luck.at(&["promises"]));
        self.orphans(&luck.at(&["orphans"]));
        self.revenge(&luck.at(&["revenge"]));
    }
}
