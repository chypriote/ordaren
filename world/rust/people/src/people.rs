//! The short functions of people/people.mjs, seats.mjs and heart.mjs, which are there too, and the rules of a new person.

use crate::folk::{Folk, From, Grudge, Luck, Person, Promised, Taught, field, seat_field, AMBITION, LOYALTY};
use crate::folk::{NOBLE, OFFICE, RULES_TOWN};
use crate::events::{Event, Kind};
use crate::folk::Claim;
use crate::js;
use crate::math::{less, more, round};
use crate::words::*;

/// What is given for a new person. A word that is UNDEFINED, or a `None`, is not given.
pub struct New {
    pub home: Word,
    pub years: f64,
    pub parents: Vec<usize>,
    pub people: Word,
    pub woman: Option<bool>,
    pub group: Word,
    pub family: Word,
    pub faith: Word,
    pub name: Word,
    pub stats: [Option<f64>; 5],
    pub order: Word,
    pub is: Word,
    pub sword: Word,
    pub job: Word,
    pub fled: f64,
}

impl Default for New {
    fn default() -> Self {
        New {
            home: UNDEFINED, years: 0.0, parents: Vec::new(), people: UNDEFINED, woman: None, group: UNDEFINED, family: UNDEFINED, faith: UNDEFINED, name: UNDEFINED,
            stats: [None; 5], order: NO_FIELD, is: NO_FIELD, sword: NO_FIELD, job: NO_FIELD, fled: f64::NAN,
        }
    }
}

fn limit(number: f64) -> f64 {
    number.max(1.0).min(10.0)
}

impl Folk {
    pub fn wants_more(&self, i: usize) -> f64 {
        more(self.all[i].stats[AMBITION], self.rules.people.wants_more, self.rules.people.wants_more_steep)
    }
    pub fn is_false(&self, i: usize) -> f64 {
        less(self.all[i].stats[LOYALTY], self.rules.people.is_false, self.rules.people.is_false_steep)
    }

    pub fn set_stat(&mut self, i: usize, stat: usize, value: f64) {
        self.all[i].stats[stat] = value;
        js::set(i, field::FIRST_STAT + stat as u32, value);
    }
    pub fn set_home(&mut self, i: usize, home: Word) {
        self.all[i].home = home;
        js::set_word(i, field::HOME, home);
    }
    pub fn set_group(&mut self, i: usize, group: Word) {
        self.all[i].group = group;
        js::set_word(i, field::GROUP, group);
    }
    pub fn set_spouse(&mut self, i: usize, spouse: Word) {
        self.all[i].spouse = spouse;
        js::set_word(i, field::SPOUSE, spouse);
    }
    pub fn set_sword(&mut self, i: usize, sword: Word) {
        self.all[i].sword = sword;
        js::set_word(i, field::SWORD, sword);
    }
    pub fn set_is(&mut self, i: usize, is: Word) {
        self.all[i].is = is;
        js::set_word(i, field::IS, is);
    }
    pub fn set_order(&mut self, i: usize, order: Word) {
        self.all[i].order = order;
        js::set_word(i, field::ORDER, order);
    }
    pub fn set_fled(&mut self, i: usize, year: f64) {
        self.all[i].fled = year;
        js::set(i, field::FLED, year);
    }
    pub fn unfled(&mut self, i: usize) {
        self.all[i].fled = f64::NAN;
        js::unset(i, field::FLED);
    }
    pub fn set_widowed(&mut self, i: usize) {
        self.all[i].widowed = true;
        js::set_flag(i, field::WIDOWED, true);
    }
    pub fn unpromise(&mut self, i: usize) {
        self.all[i].promised = None;
        js::unpromise(i);
    }
    pub fn promise(&mut self, i: usize, to: Word, by: Word) {
        let since = self.year;
        self.all[i].promised = Some(Promised { to, why: PEACE, since });
        js::promise(i, to, by, since);
    }

    /// Life changes a person, and each change has a reason.
    pub fn change(&mut self, i: usize, stat: usize, by: f64, why: Word) {
        if !truthy(self.all[i].id) || !self.all[i].alive() {
            return;
        }
        let before = self.all[i].stats[stat];
        let now = limit(before + by);
        if now != before {
            self.all[i].life.push(why);
            js::lived(i, self.year, stat, by, why);
        }
        self.set_stat(i, stat, now);
    }

    fn has_name(&self, name: Word, group: Word) -> bool {
        self.order.iter().any(|&i| self.all[i].name == name && self.all[i].group == group && self.all[i].alive())
    }

    pub fn new_person(&mut self, luck: &mut Luck, new: New) -> usize {
        let parent = new.parents.first().map(|&i| (self.all[i].people, self.all[i].family, self.all[i].faith));
        let or = |given: Word, from_parent: Option<Word>, else_: Word| if given != UNDEFINED { given } else { from_parent.filter(|&word| word != UNDEFINED && word != NULL).unwrap_or(else_) };
        let home = new.home;
        let people = or(new.people, parent.map(|one| one.0), ONDAVAN);
        let woman = new.woman.unwrap_or_else(|| luck.happens(0.5));
        let group = if new.group != UNDEFINED { new.group } else { home };
        let family = or(new.family, parent.map(|one| one.1), EMPTY);
        let mut name = new.name;
        if !truthy(name) {
            loop {
                name = js::person_name(home, people, woman, luck.roll.0);
                luck.roll.0 = js::state();
                if !(self.has_name(name, group) && luck.happens(0.95)) {
                    break;
                }
            }
        }
        let id = js::number(self.next);
        let share = self.rules.people.from_the_parents;
        let mut stats = [0.0; 5];
        for (stat, value) in stats.iter_mut().enumerate() {
            let own = luck.near(1.5, 8.5);
            let theirs = if new.parents.is_empty() { own } else { new.parents.iter().fold(0.0, |all, &one| all + self.all[one].stats[stat]) / new.parents.len() as f64 };
            *value = limit(round(own * (1.0 - share) + theirs * share));
        }
        for &one in &new.parents {
            self.all[one].children.push(id);
        }
        let neighbor = self.order.iter().map(|&i| &self.all[i]).find(|one| one.home == home && truthy(one.faith)).map(|one| one.faith);
        let faith = if new.faith != UNDEFINED && new.faith != NULL {
            new.faith
        } else {
            parent.map(|one| one.2).filter(|&word| word != UNDEFINED && word != NULL).or(neighbor).unwrap_or(NONE)
        };
        for (value, given) in stats.iter_mut().zip(new.stats) {
            *value = given.unwrap_or(*value);
        }
        let parents: Vec<Word> = new.parents.iter().map(|&i| self.all[i].id).collect();
        let kept = |word: Word| if word == NO_FIELD { UNDEFINED } else { word };
        let one = Person {
            id, name, family, woman: i32::from(woman), born: self.year - new.years, people, faith, home, group, spouse: NULL,
            sword: if new.sword == NO_FIELD { EMPTY } else { new.sword },
            order: kept(new.order), is: kept(new.is), job: kept(new.job), stats,
            training: f64::NAN, dead: f64::NAN, fled: new.fled, duels: f64::NAN, widowed: false, hero: false, teacher: Taught::Unset, from: None, promised: None,
            parents, children: Vec::new(), life: Vec::new(), grudges: Vec::new(), friends: Vec::new(),
        };
        // The new one is not in folk.all yet, so it does not teach itself.
        let place = self.all.len();
        self.all.push(one);
        let mut teacher = None;
        if truthy(self.all[place].sword) {
            let order = self.all[place].order;
            let teachers: Vec<usize> = self.order.iter().copied().filter(|&i| self.all[i].alive() && truthy(self.all[i].sword) && self.all[i].order == order).collect();
            self.all[place].teacher = self.teacher_of(place, &teachers);
            teacher = Some(self.all[place].teacher);
        }
        self.all[place].training = self.training_of(place, new.years);
        let one = self.all.pop().unwrap();

        let mut told = [one.id, one.name, one.family, one.woman].map(f64::from).to_vec();
        told.push(one.born);
        told.extend([one.people, one.faith, one.home, one.group].map(f64::from));
        told.push(new.parents.len() as f64);
        told.extend(new.parents.iter().map(|&i| i as f64));
        told.extend(one.stats);
        told.extend([new.order, new.is, new.sword, new.job].map(f64::from));
        told.push(new.fled);
        match teacher {
            None => told.push(1.0),
            Some(Taught::By(teacher)) => told.extend([2.0, teacher.training, teacher.cleverness, teacher.loyalty]),
            Some(_) => told.push(0.0),
        }
        told.push(one.training);
        unsafe { js::born(told.as_ptr(), told.len()) };
        self.next += 1.0;
        self.add(one)
    }

    /// folk.all[id].children, without those who are forgotten. The oldest one first.
    pub fn children_of(&self, id: Word) -> Vec<usize> {
        self.find(id).map_or_else(Vec::new, |i| self.all[i].children.iter().filter_map(|&child| self.find(child)).collect())
    }
    pub fn seats_of(&self, id: Word) -> impl Iterator<Item = usize> + '_ {
        (0..self.seats.len()).filter(move |&s| self.seats[s].holder == id)
    }

    /// Also when only a mother knows it: she does not let two children of one father marry.
    pub fn kin(&self, one: usize, two: usize) -> bool {
        let parents = |i: usize| {
            let one = &self.all[i];
            let real = self.secrets.iter().filter(|secret| secret.what == BIRTH && secret.who == one.id && truthy(secret.real)).map(|secret| secret.real);
            one.parents.iter().copied().chain(real).collect::<Vec<Word>>()
        };
        let (first, second) = (parents(one), parents(two));
        first.iter().any(|id| second.contains(id)) || second.contains(&self.all[one].id) || first.contains(&self.all[two].id)
    }

    pub fn marry(&mut self, one: usize, two: usize) {
        let (group, home, family) = (self.all[two].group, self.all[two].home, self.all[two].family);
        self.all[two].from = Some(From { group, home, family, since: self.year });
        js::set_from(two, group, home, family, self.year);
        // Who has a seat, or gets one, stays at home. The other one comes, and takes the name of the family.
        let (home, group, family) = (self.all[one].home, self.all[one].group, if truthy(self.all[one].family) { self.all[one].family } else { family });
        self.set_home(two, home);
        self.set_group(two, group);
        self.all[two].family = family;
        js::set_word(two, field::FAMILY, family);
        let (first, second) = (self.all[two].id, self.all[one].id);
        self.set_spouse(one, first);
        self.set_spouse(two, second);
    }

    /// A new ruler of 35 already has a family.
    pub fn household(&mut self, one: usize, luck: &mut Luck) {
        let years = self.age(one);
        if truthy(self.all[one].spouse) || years < self.rules.people.adult + 2.0 || !luck.happens(0.85) {
            return;
        }
        let (home, group, people, woman) = (self.all[one].home, self.all[one].group, self.all[one].people, !self.all[one].is_woman());
        let partner_years = self.rules.people.adult.max(round(years + luck.near(-5.0, 5.0)));
        let partner = self.new_person(luck, New { home, group, people, woman: Some(woman), years: partner_years, ..New::default() });
        self.marry(one, partner);
        // Of the children who were born, these are still alive.
        let mut child = years - 20.0;
        while child > 0.0 {
            let (home, group) = (self.all[one].home, self.all[one].group);
            let other = self.who(self.all[one].spouse);
            self.new_person(luck, New { home, group, parents: vec![one, other], years: child, ..New::default() });
            child -= round(luck.near(3.0, 10.0));
        }
    }

    pub fn dies(&mut self, i: usize, why: Word) {
        self.all[i].dead = self.year;
        js::set(i, field::DEAD, self.year);
        js::set_word(i, field::WHY, why);
        if let Some(partner) = self.find(self.all[i].spouse) {
            self.set_spouse(partner, NULL);
        }
    }

    pub fn flees(&mut self, i: usize, seat: usize) {
        self.set_fled(i, self.year);
        self.set_home(i, MIROVA);
        self.set_group(i, MIROVA);
        let lost = js::join(0, self.seats[seat].title);
        self.change(i, LOYALTY, -1.0, lost);
        self.change(i, AMBITION, 1.0, WANTS_THE_SEAT_BACK);
        self.add_claim(Claim { who: self.all[i].id, seat: self.seats[seat].id, since: self.year });
    }

    pub fn add_claim(&mut self, claim: Claim) {
        self.claims.push(claim);
        js::claim(claim.who, claim.seat, claim.since);
    }

    /// All who can follow, the first one first: the children with their own children, then brothers and sisters with theirs.
    pub fn heirs(&self, seat: usize) -> Vec<usize> {
        let seat = &self.seats[seat];
        let mut found = Vec::new();
        self.down(seat.holder, seat.how == FIRST_DAUGHTER, seat.holder, &mut found);
        for &parent in &self.all[self.who(seat.holder)].parents {
            self.down(parent, seat.how == FIRST_DAUGHTER, seat.holder, &mut found);
        }
        // The oldest of the whole family follows, so uncles, aunts and cousins count too.
        if seat.how == THE_OLDEST {
            for &parent in &self.all[self.who(seat.holder)].parents {
                for &grandparent in self.find(parent).map_or(&[][..], |one| &self.all[one].parents) {
                    self.down(grandparent, false, seat.holder, &mut found);
                }
            }
            found.sort_by(|&one, &two| self.all[one].born.total_cmp(&self.all[two].born));
        }
        found
    }
    fn down(&self, id: Word, daughters: bool, holder: Word, found: &mut Vec<usize>) {
        for child in self.children_of(id) {
            let one = &self.all[child];
            if one.alive() && !one.fled() && !truthy(one.sword) && one.is != PRIEST && one.id != holder && (!daughters || one.is_woman()) && !found.contains(&child) {
                found.push(child);
            }
            if !daughters || one.is_woman() {
                self.down(one.id, daughters, holder, found);
            }
        }
    }

    pub fn set_seat(&mut self, seat: usize, field: u32, value: f64) {
        js::set_seat(seat, field, value);
    }
    pub fn set_seat_word(&mut self, seat: usize, field: u32, value: Word) {
        js::set_seat_word(seat, field, value);
    }
    pub fn set_holder(&mut self, seat: usize, holder: Word) {
        self.seats[seat].holder = holder;
        self.set_seat_word(seat, seat_field::HOLDER, holder);
    }
    pub fn set_regent(&mut self, seat: usize, regent: Word) {
        self.seats[seat].regent = regent;
        self.set_seat_word(seat, seat_field::REGENT, regent);
    }
    /// The neighbors see a weak time for some years.
    pub fn weaken(&mut self, seat: usize) {
        let until = self.year + self.rules.seats.weak_years;
        self.seats[seat].weak = until;
        self.set_seat(seat, seat_field::WEAK, until);
    }
    pub fn set_with(&mut self, seat: usize, with: Word) {
        self.seats[seat].with = with;
        self.set_seat_word(seat, seat_field::WITH, with);
    }

    /// Gives the news when one ruler gets two seats.
    pub fn sit(&mut self, seat: usize, one: usize) -> Option<Event> {
        let id = self.all[one].id;
        let land = self.seats[seat].land;
        let other = self.seats_of(id).find(|&s| {
            let other = &self.seats[s];
            other.has(RULES_TOWN) && other.how == FIRST_CHILD && other.land != land
        });
        self.set_holder(seat, id);
        self.set_regent(seat, NULL);
        self.seats[seat].behind = NULL;
        self.set_seat_word(seat, seat_field::BEHIND, NULL);
        self.seats[seat].since = self.year;
        self.set_seat(seat, seat_field::SINCE, self.year);
        // Who already rules another town stays there, and rules both. It is news only when the two seats come together.
        if let Some(other) = other {
            if self.seats[seat].has(RULES_TOWN) && self.seats[seat].how == FIRST_CHILD {
                let together = self.seats[seat].with == self.seats[other].id;
                let (first, second) = (self.seats[other].id, self.seats[seat].id);
                self.set_with(seat, first);
                self.set_with(other, second);
                let numbers = [land, self.seats[seat].title, self.seats[other].land, id].map(f64::from);
                return (!together).then(|| Event::new(Kind::OneRulerForTwo, numbers));
            }
        } else {
            let partner = self.find(self.all[one].spouse);
            for lives in std::iter::once(one).chain(partner) {
                self.set_home(lives, self.seats[seat].place);
                self.set_group(lives, land);
            }
        }
        None
    }

    /// A marriage between two ruling families makes a quarrel smaller.
    pub fn peace(&self, one: usize, two: usize) -> f64 {
        let rank = |who: usize| {
            let who = &self.all[who];
            std::iter::once(who.id).chain(who.parents.iter().copied()).flat_map(|id| self.seats_of(id)).fold(0.0_f64, |most, s| {
                let seat = &self.seats[s];
                most.max(if seat.has(RULES_TOWN) { 3.0 } else if seat.has(OFFICE) { 1.0 } else { 0.0 })
            })
        };
        rank(one).min(rank(two))
    }

    pub fn is_noble(&self, one: usize, city: Word) -> bool {
        self.seats.iter().any(|seat| seat.has(NOBLE) && seat.land == city && self.all[self.who(seat.holder)].family == self.all[one].family)
    }

    pub fn friends_of(&self, one: usize) -> Vec<usize> {
        self.all[one].friends.iter().filter_map(|&id| self.find(id)).filter(|&i| self.all[i].alive()).collect()
    }

    /// Somebody killed a person with a name. The children and the friends do not forget who it was.
    pub fn wrongs(&mut self, by: usize, victim: usize, deaths: f64) {
        let (killer, dead) = (self.all[by].id, &self.all[victim]);
        if !truthy(killer) || !truthy(dead.id) {
            return;
        }
        let of = dead.name;
        let hates: Vec<usize> = self
            .children_of(dead.id)
            .into_iter()
            .chain(self.friends_of(victim))
            .filter(|&i| self.all[i].alive() && self.all[i].id != killer && !self.all[i].grudges.iter().any(|grudge| grudge.who == killer))
            .collect();
        for one in hates {
            self.all[one].grudges.push(Grudge { who: killer, of, since: self.year, deaths, house: true, soft: false });
            js::hate(one, killer, of, self.year, deaths);
        }
    }

    pub fn learn(&mut self, people: [usize; 2]) {
        for i in people {
            let duels = if self.all[i].duels.is_nan() { 0.0 } else { self.all[i].duels } + 1.0;
            self.all[i].duels = duels;
            js::set(i, field::DUELS, duels);
        }
    }
}
