//! What happens around a seat besides births and deaths: people/court.mjs.

use crate::events::{Event, Kind};
use crate::folk::{Claim, Folk, Luck, Secret, seat_field, AMBITION, CLEVERNESS, COURAGE, LOYALTY};
use crate::folk::{RULES_TOWN, Seat, text};
use crate::js;
use crate::math::{less, more, round};
use crate::people::New;
use crate::seats::is_lord;
use crate::words::*;

impl Folk {
    /// The first seat of a ruling family in this town.
    fn by_town(&self, town: Word) -> Option<usize> {
        self.houses().into_iter().find(|&s| self.seats[s].land == town)
    }
    fn lord(&self, seat: usize) -> bool {
        is_lord(&text(self.seats[seat].title))
    }
    fn number(&self, i: usize) -> f64 {
        f64::from(self.all[i].id)
    }

    /// Some children of a ruling family have another father, and only the mother knows it.
    pub fn another_father(&mut self, child: usize, luck: &mut Luck) {
        let houses = self.houses();
        let ruling = self.all[child].parents.iter().any(|&id| houses.iter().any(|&s| self.seats[s].holder == id));
        if !ruling || !luck.happens(self.rules.court.another_father) {
            return;
        }
        let near: Vec<usize> = self
            .order
            .iter()
            .copied()
            .filter(|&i| {
                let (one, child) = (&self.all[i], &self.all[child]);
                self.adult(i) && !one.is_woman() && one.people == child.people && !child.parents.contains(&one.id) && houses.iter().any(|&s| self.seats[s].land == one.group)
            })
            .collect();
        let real = if !near.is_empty() && luck.happens(0.5) { self.all[luck.one(&near)].id } else { NULL };
        let who = self.all[child].id;
        self.secrets.push(Secret { what: BIRTH, who, real, with: UNDEFINED, of: UNDEFINED, land: UNDEFINED, since: f64::NAN, victim: UNDEFINED, blamed: UNDEFINED, truth: UNDEFINED, from: UNDEFINED });
        js::birth(who, real);
    }

    fn birth_comes_out(&mut self, secret: Secret, luck: &mut Luck) {
        let child = self.who(secret.who);
        let father = self.find(secret.real);
        let real = father.map_or(UNDEFINED, |i| self.all[i].id);
        let about = [self.all[child].id, real].map(f64::from);
        let from = father.and_then(|i| self.by_town(self.all[i].group));
        // The leader of a company learns whose child he is, and wants the seat of the family.
        let Some(own) = self.by_town(self.all[child].group) else {
            let Some(from) = from else { return };
            self.add_claim(Claim { who: self.all[child].id, seat: self.seats[from].id, since: self.year });
            let numbers = [about[0], about[1], f64::from(self.all[child].group), f64::from(self.seats[from].land)];
            return Event::new(Kind::ABirthWantsTheSeat, numbers).tell();
        };
        let land = self.seats[own].land;
        let other = from.map(|s| self.seats[s].land).filter(|&town| town != land).unwrap_or(NO_FIELD);
        let numbers = [about[0], about[1], f64::from(land), f64::from(other)];
        if self.seats[own].holder == self.all[child].id {
            self.weaken(own);
            return Event::new(Kind::ABirthRulesOn, numbers).tell();
        }
        let ruler = self.who(self.seats[own].holder);
        let is_own = self.all[ruler].is_woman() && self.all[child].parents.contains(&self.all[ruler].id);
        let mut end = if is_own {
            0
        } else {
            let stats = &self.all[ruler].stats;
            luck.pick(&[stats[LOYALTY], 11.0 - stats[LOYALTY], stats[AMBITION] / 2.0])
        };
        if end == 1 && self.age(child) >= 10.0 {
            self.flees(child, own);
        }
        if end == 1 && !self.all[child].fled() {
            end = 0;
        }
        let holds = self.number(ruler);
        Event::new(Kind::ABirthComesOut, [numbers[0], numbers[1], numbers[2], numbers[3], holds, end as f64]).tell();
    }

    fn paid_comes_out(&mut self, secret: Secret) {
        let one = self.who(secret.who);
        if let Some(of) = self.find(secret.of) {
            self.wrongs(one, of, 1.0);
        }
        let numbers = [f64::from(self.all[one].id), f64::from(secret.land), f64::from(secret.from), f64::from(secret.victim), self.year - secret.since];
        Event::new(Kind::APaidMurderComesOut, numbers).tell();
    }

    fn murder_comes_out(&mut self, secret: Secret, luck: &mut Luck, quiet: bool) {
        let one = self.who(secret.who);
        let numbers = [self.all[one].id, secret.land, secret.blamed, secret.truth, secret.victim].map(f64::from);
        let years = self.year - secret.since;
        let tell = |kind: Kind, more: &[f64]| {
            let mut all = numbers.to_vec();
            all.push(years);
            all.extend_from_slice(more);
            if !quiet {
                Event::new(kind, all).tell();
            }
        };
        if truthy(secret.truth) {
            // Since the murder, the mayor can have taken a crown. Then there is no election.
            let seat = (0..self.seats.len()).find(|&s| self.seats[s].has(RULES_TOWN) && self.seats[s].land == secret.land).unwrap();
            let holder = self.find(self.seats[seat].holder);
            let falls = self.seats[seat].how == ELECTION && holder.is_some_and(|i| self.all[i].alive() && self.all[i].family == self.all[one].family);
            if falls {
                self.flees(holder.unwrap(), seat);
                self.election(seat, luck, true, 5.0);
            }
            return tell(Kind::ATrueMurderComesOut, &[f64::from(falls), f64::from(self.seats[seat].holder)]);
        }
        if let Some(of) = self.find(secret.of) {
            self.wrongs(one, of, 1.0);
        }
        let seat = self.by_town(secret.land);
        let falls = seat.is_some_and(|s| self.seats[s].holder == self.all[one].id) && luck.happens(0.6);
        tell(Kind::AMurderComesOut, &[f64::from(falls)]);
        if falls {
            let seat = seat.unwrap();
            self.flees(one, seat);
            self.follow(seat, luck, quiet, f64::NAN);
        }
    }

    /// A secret that somebody says aloud now. It is not in folk.secrets any more.
    pub fn reveal(&mut self, secret: Secret, luck: &mut Luck, quiet: bool) {
        match secret.what {
            BIRTH => self.birth_comes_out(secret, luck),
            PAID => self.paid_comes_out(secret),
            MURDER => self.murder_comes_out(secret, luck, quiet),
            _ => panic!("nobody knows this secret"),
        }
    }

    fn secrets(&mut self, luck: &mut Luck) {
        let mut kept = Vec::new();
        for place in 0..self.secrets.len() {
            if self.secret_stays(self.secrets[place], luck) {
                kept.push(place);
            }
        }
        self.keep(2, &kept);
    }

    fn secret_stays(&mut self, secret: Secret, luck: &mut Luck) -> bool {
        let Some(one) = self.find(secret.who).filter(|&i| self.all[i].alive() && !self.all[i].fled()) else { return false };
        if secret.what == LETTERS {
            let Some(other) = self.find(secret.with).filter(|&i| self.all[i].alive()) else { return false };
            let (seat, wants) = (self.by_town(COFLENS), self.by_town(NARMAY));
            let Some(seat) = seat.filter(|&s| self.seats[s].holder == self.all[one].id) else { return true };
            let wants = wants.unwrap();
            let numbers = [self.seats[seat].land, self.seats[wants].land, self.all[one].id, self.all[other].id].map(f64::from);
            Event::new(Kind::LettersBecomeAPeace, numbers).tell();
            return false;
        }
        if !luck.happens(self.rules.court.comes_out) {
            return true;
        }
        self.reveal(secret, luck, false);
        false
    }

    /// Somebody who wants the seat and cannot wait. The world blames an old enemy, and only the DM knows the truth.
    fn murders(&mut self, luck: &mut Luck) {
        let rules = self.rules.court;
        for seat in self.houses() {
            let holder = self.who(self.seats[seat].holder);
            if !self.adult(holder) {
                continue;
            }
            let first = self.heirs(seat).first().copied();
            let next = match first {
                Some(first) if !self.adult(first) => self.find(self.all[holder].spouse),
                first => first,
            };
            let Some(one) = next.filter(|&one| self.all[one].alive() && self.adult(one)) else { continue };
            if !luck.happens(rules.murder * self.wants_more(one) * self.is_false(one)) {
                continue;
            }
            let land = self.seats[seat].land;
            let mut lands: Vec<Word> = Vec::new();
            for s in self.houses() {
                if !lands.contains(&self.seats[s].land) {
                    lands.push(self.seats[s].land);
                }
            }
            let mut enemy: Option<(Word, f64)> = None;
            for other in lands.into_iter().filter(|&other| other != land) {
                let hate = self.quarrel(land, other);
                if enemy.is_none_or(|(_, most)| hate > most) {
                    enemy = Some((other, hate));
                }
            }
            let blamed = match enemy {
                Some((other, hate)) if luck.happens(more(hate, rules.an_enemy, 8.0)) => other,
                Some(_) => NULL,
                None => UNDEFINED,
            };
            self.dies(holder, MURDER);
            self.change(one, LOYALTY, -1.0, KILLED_FOR_THE_SEAT);
            let (who, of, victim) = (self.all[one].id, self.all[holder].id, self.all[holder].name);
            self.secrets.push(Secret { what: MURDER, who, real: UNDEFINED, with: UNDEFINED, of, land, since: self.year, victim, blamed, truth: UNDEFINED, from: UNDEFINED });
            js::murdered(who, land, self.year, victim, of, blamed);
            Event::new(Kind::AMurder, [land, self.seats[seat].title, of, who, blamed].map(f64::from)).tell();
            self.follow(seat, luck, false, f64::NAN);
        }
    }

    /// Nobody saw the body of an heir who fled. Years later, somebody comes and has the name.
    fn lost_heirs(&mut self, luck: &mut Luck) {
        let mut kept = Vec::new();
        for place in 0..self.lost.len() {
            if self.lost_stays(place, luck) {
                kept.push(place);
            }
        }
        self.keep(1, &kept);
    }

    fn lost_stays(&mut self, place: usize, luck: &mut Luck) -> bool {
        let rules = self.rules.court;
        let lost = self.lost[place];
        let Some(seat) = self.by_town(lost.land).filter(|_| !(self.year - lost.born > rules.oldest)) else { return false };
        let town = self.seats[seat].land;
        let hopes = |mood: f64| less(mood, 5.5, 4.0);
        // People need a hope most when they do not love their ruler.
        if self.year - lost.since < 3.0 {
            return true;
        }
        let mood = self.mood(town);
        if !luck.happens(rules.appears * hopes(mood) * less(self.year - lost.since, rules.lost_years, 8.0)) {
            return true;
        }
        let is_real = luck.happens(rules.is_true);
        let years = (self.year - lost.born).max(18.0).min(60.0);
        let mut stats = [None; 5];
        stats[AMBITION] = Some(round(luck.near(5.0, 10.0)));
        let woman = (lost.woman >= 0).then_some(lost.woman == 1);
        let home = self.seats[seat].place;
        let one = self.new_person(luck, New { home, group: town, family: lost.family, woman, years, name: lost.name, stats, ..New::default() });
        let holds = self.who(self.seats[seat].holder);
        let mut enemy = None;
        for other in self.houses() {
            let land = self.seats[other].land;
            if land != town && luck.happens(more(self.quarrel(town, land), rules.helps_from, 8.0)) && enemy.is_none() {
                enemy = Some(other);
            }
        }
        let mut weights = vec![5.0 * hopes(mood), 5.0];
        if enemy.is_some() {
            weights.push(3.0);
        }
        let end = luck.pick(&weights);
        let numbers = [f64::from(town), f64::from(self.seats[seat].title), self.number(one), self.number(holds), f64::from(is_real), end as f64, self.year - lost.since];
        let mut other = UNDEFINED;
        if end == 0 {
            self.flees(holds, seat);
            self.household(one, luck);
            self.sit(seat, one);
            self.weaken(seat);
        } else if end == 1 {
            self.dies(one, AN_EXECUTION);
        } else {
            let enemy = enemy.unwrap();
            other = self.seats[enemy].land;
            self.set_fled(one, self.year);
            self.set_home(one, self.seats[enemy].place);
            self.set_group(one, other);
            self.add_claim(Claim { who: self.all[one].id, seat: self.seats[seat].id, since: self.year });
        }
        let mut numbers = numbers.to_vec();
        numbers.push(f64::from(other));
        Event::new(Kind::ALostHeir, numbers).tell();
        false
    }

    /// An old ruler who cannot think clearly. Somebody of the court decides, and nobody says it aloud.
    fn old_rulers(&mut self, luck: &mut Luck) {
        let rules = self.rules.court;
        for seat in self.houses() {
            let holder = self.who(self.seats[seat].holder);
            let [land, title] = [self.seats[seat].land, self.seats[seat].title];
            if truthy(self.seats[seat].behind) {
                let next = self.heirs(seat).into_iter().find(|&i| self.adult(i));
                let Some(next) = next.filter(|_| luck.happens(rules.found_out)) else { continue };
                let behind = self.who(self.seats[seat].behind);
                self.sit(seat, next);
                let numbers = [land, title, self.all[holder].id, self.all[behind].id, self.all[behind].job, self.all[next].id].map(f64::from);
                let well = f64::from(self.all[behind].stats[CLEVERNESS] >= 6.0);
                Event::new(Kind::TheCourtFindsOut, [numbers[0], numbers[1], numbers[2], numbers[3], numbers[4], numbers[5], well]).tell();
            } else if luck.happens(rules.cannot_think * more(self.age(holder), rules.old, 20.0)) {
                let years = round(luck.near(25.0, 55.0));
                let job = luck.one(&self.rules.jobs);
                let home = self.seats[seat].place;
                let one = self.new_person(luck, New { home, group: land, years, job, ..New::default() });
                self.seats[seat].behind = self.all[one].id;
                self.set_seat_word(seat, seat_field::BEHIND, self.all[one].id);
                Event::new(Kind::AnOldRuler, [land, title, self.all[holder].id, self.all[one].id, job].map(f64::from)).tell();
            }
        }
    }

    /// A good ruler without a child gives the seat to the town. Some towns that live without a lord want one again.
    fn gifts_of_a_seat(&mut self, luck: &mut Luck) {
        let rules = self.rules.court;
        let mut seat = 0;
        while seat < self.seats.len() {
            let holder = self.who(self.seats[seat].holder);
            let was = self.seats[seat].was_lord;
            if truthy(was) && self.year > self.seats[seat].free && luck.happens(rules.wants_a_lord) {
                self.seats[seat].title = was;
                self.set_seat_word(seat, seat_field::TITLE, was);
                self.seats[seat].how = FIRST_CHILD;
                self.set_seat_word(seat, seat_field::HOW, FIRST_CHILD);
                self.seats[seat].was_lord = NULL;
                self.set_seat_word(seat, seat_field::WAS_LORD, NULL);
                let numbers = [f64::from(self.seats[seat].land), f64::from(was), self.number(holder), self.year - self.seats[seat].free];
                Event::new(Kind::ALordAgain, numbers).tell();
            } else if self.seats[seat].how == FIRST_CHILD && self.lord(seat)
                && !truthy(self.seats[seat].regent)
                && !self.children_of(self.all[holder].id).into_iter().any(|i| self.all[i].alive())
                && luck.happens(rules.gives_away * more(self.all[holder].stats[LOYALTY], rules.loyal, 8.0) * more(self.age(holder), rules.no_child_comes, 12.0))
            {
                let before = self.all[holder].id;
                self.without_a_lord(seat, luck);
                Event::new(Kind::ASeatIsGivenAway, [self.seats[seat].land, self.seats[seat].was_lord, before, self.seats[seat].holder].map(f64::from)).tell();
            }
            seat += 1;
        }
    }

    pub fn without_a_lord(&mut self, seat: usize, luck: &mut Luck) {
        self.without_a_lord_seat(seat);
        self.follow(seat, luck, true, f64::NAN);
    }

    /// Younger children get no land. When there are enough of them, they go together and take some, far from home.
    fn younger_children(&mut self, luck: &mut Luck) {
        let rules = self.rules.court;
        let first: Vec<usize> = self.houses().into_iter().filter_map(|s| self.heirs(s).first().copied()).collect();
        let mut none = Vec::new();
        for s in self.houses() {
            if !self.lord(s) {
                continue;
            }
            let (holder, land) = (self.seats[s].holder, self.seats[s].land);
            for id in std::iter::once(holder).chain(self.all[self.who(holder)].parents.iter().copied()) {
                none.extend(self.children_of(id).into_iter().filter(|&i| self.all[i].id != holder && self.all[i].group == land));
            }
        }
        none.retain(|&i| {
            let one = &self.all[i];
            self.adult(i) && !first.contains(&i) && self.seats_of(one.id).next().is_none() && !one.fled() && !truthy(one.sword) && !truthy(one.is)
        });
        none.retain(|&i| luck.happens(less(self.age(i), rules.young, 12.0) * more(self.all[i].stats[AMBITION], rules.fights_well, 8.0)));
        let many = none.len() as f64;
        if none.len() < 2 || !luck.happens(rules.go * many * more(many, rules.together, 8.0)) {
            return;
        }
        let mut group = none;
        group.sort_by(|&one, &two| {
            let (one, two) = (&self.all[one].stats, &self.all[two].stats);
            (two[COURAGE] + two[AMBITION] - one[COURAGE] - one[AMBITION]).total_cmp(&0.0)
        });
        group.truncate(6);
        let leader = group[0];
        let mut towns: Vec<Word> = Vec::new();
        for &one in &group {
            if !towns.contains(&self.all[one].group) {
                towns.push(self.all[one].group);
            }
        }
        // A house that is not a town starts where its lord lives.
        let armies: Vec<f64> = towns.iter().flat_map(|&town| [town, self.seats.iter().find(|seat| seat.land == town).unwrap().place]).map(f64::from).collect();
        let about = [f64::from(self.all[leader].group), self.number(leader), group.len() as f64];
        let tell = |won: bool, name: Word| {
            let mut numbers = about.to_vec();
            numbers.extend([f64::from(won), f64::from(name)]);
            numbers.extend_from_slice(&armies);
            Event::new(Kind::YoungerChildrenTakeLand, numbers).tell();
        };
        if !luck.happens(0.05 * (self.all[leader].stats[COURAGE] + self.all[leader].stats[CLEVERNESS])) {
            for &one in &group {
                if luck.happens(0.7) {
                    self.dies(one, A_BATTLE);
                }
            }
            return tell(false, UNDEFINED);
        }
        let near = rules.near_the_new_land as Word;
        let name = js::town_name(near, luck.roll.0);
        luck.roll.0 = js::state();
        let (id, title, holder, since) = (js::join(4, name), js::join(5, name), self.all[leader].id, self.year);
        self.seats.push(Seat {
            id, title, land: name, place: near, how: FIRST_CHILD, holder, since, weak: 0.0, regent: UNDEFINED, behind: UNDEFINED, with: UNDEFINED, was_lord: UNDEFINED,
            free: f64::NAN, votes: f64::NAN, out_of_reach: f64::NAN, houses: f64::NAN, old: UNDEFINED, flags: RULES_TOWN,
        });
        js::new_seat(id, title, name, near, holder, since);
        for &one in &group {
            self.set_home(one, near);
            self.set_group(one, name);
        }
        tell(true, name);
    }

    /// Two towns under one ruler do not always stay together when the ruler dies.
    pub fn realms_break(&mut self, luck: &mut Luck, quiet: bool) {
        let rules = self.rules.court;
        for seat in self.houses() {
            let with = self.seats[seat].with;
            let Some(other) = self.seats.iter().position(|other| other.id == with) else { continue };
            if self.seats[other].holder != self.seats[seat].holder || self.seats[seat].since != self.year || self.seats[other].since != self.year {
                continue;
            }
            for one in [seat, other] {
                self.seats[one].with = UNDEFINED;
                js::unset_seat(one, seat_field::WITH);
            }
            // The farther away the second town is, the easier it goes its own way.
            let km = js::way(self.seats[seat].place, self.seats[other].place);
            let far = (0.5 + if km.is_nan() { rules.farthest_news } else { km } / rules.farthest_news).min(1.5);
            if !luck.happens(rules.breaks * far) {
                let (first, second) = (self.seats[other].id, self.seats[seat].id);
                self.set_with(seat, first);
                self.set_with(other, second);
                continue;
            }
            let holder = self.who(self.seats[seat].holder);
            let next = self.heirs(other).into_iter().find(|&i| self.adult(i) && self.seats_of(self.all[i].id).next().is_none()).unwrap_or_else(|| {
                let (home, group) = (self.seats[other].place, self.seats[other].land);
                self.new_person(luck, New { home, group, years: 32.0, ..New::default() })
            });
            self.sit(other, next);
            self.weaken(other);
            if !quiet {
                Event::new(Kind::ARealmBreaks, [self.seats[seat].land, self.seats[other].land, self.all[holder].id, self.all[next].id].map(f64::from)).tell();
            }
        }
    }

    pub fn court(&mut self, luck: &Luck) {
        let year = crate::folk::year_text(self.year);
        let own = |part: &str| luck.at(&[&year, part]);
        self.realms_break(&mut own("divided lands"), false);
        self.secrets(&mut own("secrets"));
        self.murders(&mut own("murders"));
        self.lost_heirs(&mut own("lost heirs"));
        self.old_rulers(&mut own("old rulers"));
        self.gifts_of_a_seat(&mut own("gifts"));
        self.younger_children(&mut own("younger children"));
    }
}
