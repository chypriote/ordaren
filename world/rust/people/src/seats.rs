//! Who takes a seat when it is empty: the larger rules of people/seats.mjs.

use crate::events::{Event, Kind};
use crate::folk::{Claim, Folk, Lost, Luck, seat_field, AMBITION, CLEVERNESS, COURAGE, LOYALTY, STRENGTH};
use crate::folk::{GROVE, NOBLE, RULES_TOWN, Seat, text};
use crate::js;
use crate::math::{less, more, round};
use crate::people::New;
use crate::words::*;

/// The first one of those with the most points. Each one gets the points before the first is chosen.
fn pick_best(list: &[usize], mut points: impl FnMut(usize) -> f64) -> Option<usize> {
    list.iter().map(|&one| (one, points(one))).fold(None, |best: Option<(usize, f64)>, next| match best {
        Some(best) if next.1 <= best.1 => Some(best),
        _ => Some(next),
    })
    .map(|(one, _)| one)
}

struct Fought {
    winner: usize,
    loser: usize,
    dies: bool,
    by_duel: bool,
}

#[derive(Clone, Copy, PartialEq)]
enum Wants {
    Person(usize),
    Trader(usize),
}

impl Folk {
    /// Two people fight for a seat. The one who sits there has the guards.
    fn fight(&mut self, seat: usize, holds: usize, wants: usize, luck: &mut Luck) -> Fought {
        let by_duel = luck.happens(0.4);
        let (winner, dies) = if by_duel {
            let end = js::duel(holds, wants, luck.next());
            self.learn([holds, wants]);
            (if end & 1 != 0 { holds } else { wants }, end & 2 != 0)
        } else {
            let strong = |i: usize| self.all[i].stats[COURAGE] + self.all[i].stats[CLEVERNESS] + self.all[i].stats[AMBITION];
            let winner = if luck.happens(1.3 * strong(holds) / (1.3 * strong(holds) + strong(wants))) { holds } else { wants };
            (winner, luck.happens(0.5))
        };
        let loser = if winner == holds { wants } else { holds };
        if dies {
            self.dies(loser, if by_duel { A_DUEL } else { MURDER });
            self.wrongs(winner, loser, 1.0);
        } else {
            self.flees(loser, seat);
        }
        let won = js::join(1, self.seats[seat].title);
        self.change(winner, COURAGE, 1.0, won);
        Fought { winner, loser, dies, by_duel }
    }

    fn wants_it(&self, i: usize) -> f64 {
        1.7 * self.wants_more(i) * self.is_false(i)
    }

    /// An heir takes the seat. A child gets a regent, and an ambitious relative can fight for the seat.
    fn heir_takes(&mut self, seat: usize, list: &[usize], luck: &mut Luck, quiet: bool) {
        let (heir, others) = (list[0], &list[1..]);
        let before = self.all[self.who(self.seats[seat].holder)].id;
        let [land, title, before] = [self.seats[seat].land, self.seats[seat].title, before].map(f64::from);
        let tell = |event: Option<Event>| {
            if !quiet {
                Event::or_nothing(event).tell();
            }
        };
        if !self.adult(heir) {
            let parent = self.all[heir].parents.iter().filter_map(|&id| self.find(id)).find(|&one| self.adult(one) && !self.all[one].fled());
            let other = others.iter().copied().find(|&one| self.adult(one));
            let regent = match parent.or(other) {
                Some(regent) => regent,
                None => {
                    let (home, group, people) = (self.all[heir].home, self.seats[seat].land, self.all[heir].people);
                    self.new_person(luck, New { home, group, years: 40.0, people, ..New::default() })
                }
            };
            let both = self.sit(seat, heir);
            self.set_regent(seat, self.all[regent].id);
            self.weaken(seat);
            let kin = if parent.is_some() { 0.0 } else if others.contains(&regent) { 1.0 } else { 2.0 };
            tell(Some(Event::new(Kind::AChildFollows, [land, title, before, f64::from(self.all[heir].id), f64::from(self.all[regent].id), kin])));
            return tell(both);
        }
        let rival = others.iter().copied().find(|&one| self.adult(one) && luck.happens(self.wants_it(one)));
        let Some(rival) = rival else {
            let both = self.sit(seat, heir);
            tell(Some(Event::new(Kind::TheHeirFollows, [land, title, before, f64::from(self.all[heir].id)])));
            return tell(both);
        };
        let Fought { winner, loser, dies, by_duel } = self.fight(seat, heir, rival, luck);
        let both = self.sit(seat, winner);
        self.weaken(seat);
        let id = |i: usize| f64::from(self.all[i].id);
        tell(Some(Event::new(Kind::HeirsFight, [land, title, before, id(winner), id(loser), id(heir), f64::from(dies), f64::from(by_duel)])));
        tell(both);
    }

    /// Nobody of the family is left.
    fn new_family(&mut self, seat: usize, luck: &mut Luck, quiet: bool) {
        let old = self.who(self.seats[seat].holder);
        let title = text(self.seats[seat].title);
        let is_lord = is_lord(&title);
        let land = self.seats[seat].land;
        let out_of_reach = self.seats[seat].out_of_reach;
        if is_lord && luck.happens(if out_of_reach.is_nan() { self.rules.seats.without_a_lord } else { out_of_reach }) {
            let was = self.seats[seat].title;
            self.without_a_lord_seat(seat);
            self.choose(seat, luck, true);
            if !quiet {
                Event::new(Kind::ATownWithoutALord, [land, was, self.all[old].id, self.seats[seat].holder].map(f64::from)).tell();
            }
            return;
        }
        let years = round(luck.near(25.0, 45.0));
        let daughters = self.seats[seat].how == FIRST_DAUGHTER;
        let place = self.seats[seat].place;
        let family = if truthy(self.all[old].family) { js::join(2, place) } else { EMPTY };
        let people = self.all[old].people;
        let one = self.new_person(luck, New { home: place, group: land, years, people, woman: daughters.then_some(true), family, ..New::default() });
        self.household(one, luck);
        self.sit(seat, one);
        self.weaken(seat);
        if !quiet {
            let by = if is_lord { 0.0 } else if daughters { 1.0 } else { 2.0 };
            let id = |i: usize| f64::from(self.all[i].id);
            Event::new(Kind::TheFamilyEnds, [f64::from(land), f64::from(self.seats[seat].title), id(old), id(one), by]).tell();
        }
    }

    /// A town that lives without a lord has a speaker, whom the town chooses.
    pub fn without_a_lord_seat(&mut self, seat: usize) {
        let was = self.seats[seat].title;
        let speaker = js::join(3, self.seats[seat].land);
        self.seats[seat].was_lord = was;
        self.set_seat_word(seat, seat_field::WAS_LORD, was);
        self.seats[seat].title = speaker;
        self.set_seat_word(seat, seat_field::TITLE, speaker);
        self.seats[seat].how = TOWN_CHOOSES;
        self.set_seat_word(seat, seat_field::HOW, TOWN_CHOOSES);
        self.seats[seat].free = self.year;
        self.set_seat(seat, seat_field::FREE, self.year);
    }

    /// The best sword bearers of an order duel until all others give up. Sometimes one dies.
    fn bearers_duel(&mut self, seat: usize, luck: &mut Luck, quiet: bool) {
        let land = self.seats[seat].land;
        let bearers: Vec<usize> = self.order.iter().copied().filter(|&i| self.all[i].alive() && truthy(self.all[i].sword) && self.all[i].order == land).collect();
        let mut points: Vec<(usize, f64)> =
            bearers.iter().map(|&i| (i, self.all[i].stats[AMBITION] + self.all[i].stats[COURAGE] / 2.0 + luck.near(0.0, 5.0))).collect();
        points.sort_by(|one, two| two.1.total_cmp(&one.1));
        let mut want: Vec<usize> = points.iter().take(self.rules.seats.want_to_lead as usize).map(|&(i, _)| i).collect();
        let mut dead = Vec::new();
        // The last bearer is dead, so another knight takes the sword and the seat.
        if want.is_empty() {
            let old = self.who(self.seats[seat].holder);
            let (home, sword) = (self.seats[seat].place, self.all[old].sword);
            want.push(self.new_person(luck, New { home, group: land, order: land, is: BEARER, sword, years: 35.0, ..New::default() }));
            self.set_sword(old, EMPTY);
        }
        let mut winner = want[0];
        for &one in &want[1..] {
            let end = js::duel(winner, one, luck.next());
            self.learn([winner, one]);
            let (wins, loses) = if end & 1 != 0 { (winner, one) } else { (one, winner) };
            // The others stop the duel most of the time, because the order needs both.
            if end & 2 != 0 && luck.happens(0.4) {
                self.dies(loses, A_DUEL);
                dead.push(f64::from(self.all[loses].id));
            }
            winner = wins;
        }
        let before = self.seats[seat].holder;
        self.sit(seat, winner);
        if !quiet {
            let mut numbers = [land, self.seats[seat].title, before, self.all[winner].id].map(f64::from).to_vec();
            numbers.extend(dead);
            Event::new(Kind::TheBearersDuel, numbers).tell();
        }
    }

    /// The families bid for the votes. "mood" is how much the people love the mayor of today, from 1 to 10.
    pub fn election(&mut self, seat: usize, luck: &mut Luck, quiet: bool, mood: f64) {
        let land = self.seats[seat].land;
        let heads = self.heads_of(seat, luck);
        let nobles: Vec<usize> = self
            .seats
            .iter()
            .filter(|seat| seat.has(NOBLE) && seat.land == land)
            .flat_map(|seat| std::iter::once(self.who(seat.holder)).chain(self.children_of(seat.holder)))
            .collect();
        let now = self.who(self.seats[seat].holder);
        let traders: [[f64; 2]; 2] = std::array::from_fn(|_| [round(luck.near(4.0, 9.0)), round(luck.near(4.0, 9.0))]);
        let bourgeois: [Wants; 2] = std::array::from_fn(|k| self.find(js::rival(land, k as u32)).map_or(Wants::Trader(k), Wants::Person));
        let mut want: Vec<Wants> = Vec::new();
        let able = |i: usize| self.all[i].alive() && self.age(i) >= 25.0 && !self.all[i].fled();
        let sitting = (self.all[now].alive() && !self.all[now].fled()).then_some(now);
        for one in nobles.iter().copied().filter(|&i| able(i)).chain(sitting).map(Wants::Person).chain(bourgeois) {
            if !want.contains(&one) {
                want.push(one);
            }
        }
        let mut points: Vec<(Wants, f64)> = want
            .iter()
            .map(|&one| {
                let (ambition, cleverness) = match one {
                    Wants::Person(i) => (self.all[i].stats[AMBITION], self.all[i].stats[CLEVERNESS]),
                    Wants::Trader(i) => (traders[i][0], traders[i][1]),
                };
                (one, ambition + cleverness + if one == Wants::Person(now) { mood - 3.0 } else { 0.0 } + luck.near(0.0, 10.0))
            })
            .collect();
        // Each candidate pays for the votes, and a family pays only once. The largest bid adds the most.
        let mut paid: Vec<(Word, f64)> = Vec::new();
        // The bids have their own rolls, so they change nothing else.
        let mut rolls = luck.at(&["bids"]);
        let bids: Vec<f64> = want
            .iter()
            .map(|&one| {
                let (who, owner, ambition) = match one {
                    Wants::Person(i) => {
                        let family = self.all[i].family;
                        (self.all[i].id, if truthy(family) { family } else { self.all[i].id }, self.all[i].stats[AMBITION])
                    }
                    Wants::Trader(i) => (EMPTY, EMPTY, traders[i][0]),
                };
                if let Some(&(_, grams)) = paid.iter().find(|&&(paid, _)| owner != EMPTY && paid == owner) {
                    return grams;
                }
                let grams = js::bid(land, who, ambition, rolls.next());
                paid.push((owner, grams));
                grams
            })
            .collect();
        let most = bids.iter().copied().fold(0.0, f64::max);
        if most > 0.0 {
            for ((_, points), grams) in points.iter_mut().zip(bids) {
                *points += self.rules.seats.bids * grams / most;
            }
        }
        points.sort_by(|one, two| two.1.total_cmp(&one.1));
        let close = points[0].1 - points[1].1 < self.rules.seats.close;
        let winner = match points[0].0 {
            Wants::Person(i) => i,
            Wants::Trader(i) => {
                let years = round(luck.near(30.0, 50.0));
                let mut stats = [None; 5];
                [stats[AMBITION], stats[CLEVERNESS]] = traders[i].map(Some);
                self.new_person(luck, New { home: land, years, stats, ..New::default() })
            }
        };
        let before = self.seats[seat].holder;
        let again = self.all[winner].id == before;
        if !again {
            self.sit(seat, winner);
        }
        if !quiet {
            let noble = self.is_noble(winner, land);
            let numbers = [land, self.seats[seat].title, before, self.all[winner].id].map(f64::from);
            Event::new(Kind::AnElection, [numbers[0], numbers[1], numbers[2], numbers[3], f64::from(again), f64::from(noble), f64::from(close)]).tell();
        }
        self.a_head_fights(seat, &heads, luck, quiet);
    }

    fn choose(&mut self, seat: usize, luck: &mut Luck, quiet: bool) {
        let old = self.who(self.seats[seat].holder);
        let mut people: Vec<usize> = self.heirs(seat).into_iter().filter(|&i| self.adult(i)).collect();
        let (land, home, old_people) = (self.seats[seat].land, self.seats[seat].place, self.all[old].people);
        if self.seats[seat].has(GROVE) {
            let taught = self.order.iter().copied().find(|&i| self.all[i].alive() && self.all[i].is == APPRENTICE && self.all[i].group == land && self.age(i) >= 38.0);
            let chosen = match taught {
                Some(taught) => {
                    self.set_is(taught, EMPTY);
                    taught
                }
                None => {
                    let years = round(luck.near(45.0, 65.0));
                    let mut stats = [None; 5];
                    stats[CLEVERNESS] = Some(round(luck.near(5.0, 9.0)));
                    self.new_person(luck, New { home, group: land, people: old_people, years, stats, ..New::default() })
                }
            };
            people = vec![chosen];
        } else {
            for _ in 0..2 {
                let years = round(luck.near(25.0, 50.0));
                people.push(self.new_person(luck, New { home, group: land, people: old_people, years, ..New::default() }));
            }
        }
        let best = pick_best(&people, |i| self.all[i].stats[COURAGE] + self.all[i].stats[LOYALTY] + self.all[i].stats[CLEVERNESS] + luck.near(0.0, 5.0)).unwrap();
        let before = self.seats[seat].holder;
        self.sit(seat, best);
        if !quiet {
            let id = self.all[best].id;
            let kin = text(id).parse::<f64>().is_ok_and(|number| number < self.next - 2.0);
            let numbers = [land, self.seats[seat].title, before, id].map(f64::from);
            Event::new(Kind::TheyChoose, [numbers[0], numbers[1], numbers[2], numbers[3], f64::from(kin)]).tell();
        }
    }

    fn best_fighter(&mut self, seat: usize, luck: &mut Luck, quiet: bool) {
        let old = self.who(self.seats[seat].holder);
        let (land, home) = (self.seats[seat].land, self.seats[seat].place);
        let [one, two] = [0, 1].map(|_| {
            let years = round(luck.near(24.0, 40.0));
            let mut stats = [None; 5];
            stats[STRENGTH] = Some(round(luck.near(5.0, 9.0)));
            stats[COURAGE] = Some(round(luck.near(5.0, 9.0)));
            self.new_person(luck, New { home, group: land, years, stats, ..New::default() })
        });
        let end = js::duel(one, two, luck.next());
        self.learn([one, two]);
        let best = if end & 1 != 0 { one } else { two };
        if end & 2 != 0 {
            self.dies(if best == one { two } else { one }, A_DUEL);
        }
        self.sit(seat, best);
        if !quiet {
            Event::new(Kind::TheBestFighterLeads, [land, self.seats[seat].title, self.all[old].id, self.all[best].id].map(f64::from)).tell();
        }
    }

    fn leader_names(&mut self, seat: usize, luck: &mut Luck, quiet: bool) {
        let before = self.seats[seat].holder;
        let (land, home) = (self.seats[seat].land, self.seats[seat].place);
        let free: Vec<usize> = self
            .order
            .iter()
            .copied()
            .filter(|&i| self.all[i].alive() && truthy(self.all[i].sword) && self.all[i].order == land && self.seats_of(self.all[i].id).next().is_none())
            .collect();
        let best = pick_best(&free, |i| self.all[i].stats[LOYALTY] + if self.all[i].home == home { 3.0 } else { 0.0 } + luck.near(0.0, 3.0));
        let best = best.unwrap_or_else(|| self.new_person(luck, New { home, group: land, years: 35.0, ..New::default() }));
        self.sit(seat, best);
        if !quiet {
            Event::new(Kind::TheLeaderNames, [land, self.seats[seat].title, before, self.seats[seat].holder].map(f64::from)).tell();
        }
    }

    fn add_house(&mut self, seat: usize, holder: Word) {
        let (land, place) = (self.seats[seat].land, self.seats[seat].place);
        let (id, title, since) = (js::join(6, holder), js::join(7, land), self.year);
        self.seats.push(Seat {
            id, title, land, place, how: FIRST_CHILD, holder, since, weak: 0.0, regent: UNDEFINED, behind: UNDEFINED, with: UNDEFINED, was_lord: UNDEFINED,
            free: f64::NAN, votes: f64::NAN, out_of_reach: f64::NAN, houses: f64::NAN, old: UNDEFINED, flags: NOBLE,
        });
        js::new_house(id, title, land, place, holder, since);
    }

    /// The heads of the houses of the town. A town with too few houses gets them now, by its size. Where the heads choose,
    /// the family of the one on the seat is one of the houses.
    pub fn heads_of(&mut self, seat: usize, luck: &mut Luck) -> Vec<usize> {
        let (land, home, how) = (self.seats[seat].land, self.seats[seat].place, self.seats[seat].how);
        let of_town = |folk: &Folk| (0..folk.seats.len()).filter(|&s| folk.seats[s].has(NOBLE) && folk.seats[s].land == land).collect::<Vec<_>>();
        let mut many = of_town(self).len();
        let lord = self.who(self.seats[seat].holder);
        if how == HEADS_CHOOSE && many == 0 && self.seats[seat].houses >= 1.0 {
            self.add_house(seat, self.all[lord].id);
            many += 1;
        }
        while (many as f64) < self.seats[seat].houses {
            let years = round(luck.near(25.0, 50.0));
            let people = self.all[lord].people;
            let head = self.new_person(luck, New { home, group: land, people, years, ..New::default() });
            self.household(head, luck);
            self.add_house(seat, self.all[head].id);
            many += 1;
        }
        let mut heads = Vec::new();
        for house in of_town(self) {
            let holder = self.who(self.seats[house].holder);
            if !self.all[holder].alive() || self.all[holder].fled() {
                self.follow(house, luck, true, f64::NAN);
            }
            let head = self.who(self.seats[house].holder);
            if self.adult(head) && !self.all[head].fled() && !heads.contains(&head) {
                heads.push(head);
            }
        }
        heads
    }

    /// A head of a house who did not get the seat can fight for it.
    fn a_head_fights(&mut self, seat: usize, heads: &[usize], luck: &mut Luck, quiet: bool) {
        let holds = self.who(self.seats[seat].holder);
        let rival = heads.iter().copied().find(|&one| one != holds && self.adult(one) && !self.all[one].fled() && luck.happens(self.wants_it(one)));
        let Some(rival) = rival else { return };
        let Fought { winner, loser, dies, by_duel } = self.fight(seat, holds, rival, luck);
        if winner == rival {
            self.sit(seat, rival);
        }
        self.weaken(seat);
        if !quiet {
            let id = |i: usize| f64::from(self.all[i].id);
            let [land, title] = [self.seats[seat].land, self.seats[seat].title].map(f64::from);
            Event::new(Kind::AHeadFights, [land, title, id(winner), id(loser), f64::from(dies), f64::from(by_duel)]).tell();
        }
    }

    fn tell_they_choose(&self, seat: usize, before: Word, quiet: bool) {
        if !quiet {
            let numbers = [self.seats[seat].land, self.seats[seat].title, before, self.seats[seat].holder].map(f64::from);
            Event::new(Kind::TheyChoose, [numbers[0], numbers[1], numbers[2], numbers[3], 0.0]).tell();
        }
    }

    /// The heads of the houses choose one of themselves for life.
    fn heads_choose(&mut self, seat: usize, luck: &mut Luck, quiet: bool) {
        let before = self.seats[seat].holder;
        let heads = self.heads_of(seat, luck);
        let best = pick_best(&heads, |i| self.all[i].stats[COURAGE] + self.all[i].stats[LOYALTY] + self.all[i].stats[CLEVERNESS] + luck.near(0.0, 5.0));
        let best = best.unwrap_or_else(|| {
            let (home, group) = (self.seats[seat].place, self.seats[seat].land);
            self.new_person(luck, New { home, group, years: 35.0, ..New::default() })
        });
        self.sit(seat, best);
        self.tell_they_choose(seat, before, quiet);
        self.a_head_fights(seat, &heads, luck, quiet);
    }

    /// The heads rule together, and one of them speaks for the town.
    fn council_speaks(&mut self, seat: usize, luck: &mut Luck, quiet: bool) {
        let before = self.seats[seat].holder;
        let heads = self.heads_of(seat, luck);
        let best = pick_best(&heads, |i| self.all[i].stats[CLEVERNESS] + luck.near(0.0, 5.0));
        let best = best.unwrap_or_else(|| {
            let (home, group) = (self.seats[seat].place, self.seats[seat].land);
            self.new_person(luck, New { home, group, years: 35.0, ..New::default() })
        });
        self.sit(seat, best);
        self.tell_they_choose(seat, before, quiet);
    }

    /// The leader of a rising is dead. An ambitious one leaves the seat to the family, and a clever one to a council or to the
    /// heads of the houses. Else a grown person of the town with a name follows, or a new one.
    fn after_a_leader(&mut self, seat: usize, luck: &mut Luck, quiet: bool) {
        let old = self.who(self.seats[seat].holder);
        let (land, home) = (self.seats[seat].land, self.seats[seat].place);
        let rules = self.rules.seats;
        let how = if luck.happens(more(self.all[old].stats[AMBITION], rules.ambitious, rules.steep_ambition)) {
            Some(FIRST_CHILD)
        } else if luck.happens(more(self.all[old].stats[CLEVERNESS], rules.clever, rules.steep_clever)) {
            Some(if luck.happens(0.5) { COUNCIL } else { HEADS_CHOOSE })
        } else {
            None
        };
        if let Some(how) = how {
            self.seats[seat].how = how;
            self.set_seat_word(seat, seat_field::HOW, how);
            if how == COUNCIL {
                self.seats[seat].title = js::join(3, land);
                self.set_seat_word(seat, seat_field::TITLE, self.seats[seat].title);
            }
            if !quiet {
                Event::new(Kind::TheGovernmentChanges, [land, self.seats[seat].title, self.all[old].id, how].map(f64::from)).tell();
            }
            return self.follow(seat, luck, quiet, f64::NAN);
        }
        let named: Vec<usize> = self
            .order
            .iter()
            .copied()
            .filter(|&i| {
                let one = &self.all[i];
                one.group == land && self.adult(i) && !one.fled() && !truthy(one.sword) && !truthy(one.is) && self.seats_of(one.id).next().is_none()
            })
            .collect();
        let next = if named.is_empty() {
            let years = round(luck.near(22.0, 45.0));
            let one = self.new_person(luck, New { home, group: land, years, ..New::default() });
            self.household(one, luck);
            one
        } else {
            named[(luck.next() * named.len() as f64) as usize]
        };
        let before = self.seats[seat].holder;
        self.sit(seat, next);
        self.tell_they_choose(seat, before, quiet);
    }

    /// The lord who has the town names a new mayor.
    fn lord_names(&mut self, seat: usize, luck: &mut Luck, quiet: bool) {
        let before = self.seats[seat].holder;
        let (land, home) = (self.seats[seat].land, self.seats[seat].place);
        let years = round(luck.near(30.0, 50.0));
        let mut stats = [None; 5];
        stats[LOYALTY] = Some(round(luck.near(6.0, 10.0)));
        let one = self.new_person(luck, New { home, group: land, years, stats, ..New::default() });
        self.household(one, luck);
        self.sit(seat, one);
        if !quiet {
            Event::new(Kind::TheLeaderNames, [land, self.seats[seat].title, before, self.seats[seat].holder].map(f64::from)).tell();
        }
    }

    /// The one who sits on the seat is dead or has fled. The ways of each land decide who is next.
    pub fn follow(&mut self, seat: usize, luck: &mut Luck, quiet: bool, mood: f64) {
        match self.seats[seat].how {
            FIRST_CHILD | FIRST_DAUGHTER | THE_OLDEST => {
                let list = self.heirs(seat);
                if list.is_empty() { self.new_family(seat, luck, quiet) } else { self.heir_takes(seat, &list, luck, quiet) }
            }
            ELECTION => self.election(seat, luck, quiet, if mood.is_nan() { 5.0 } else { mood }),
            CLAN_CHOOSES | TOWN_CHOOSES | EACH_YEAR | TASSUR_CHOOSE => self.choose(seat, luck, quiet),
            BEST_FIGHTER => self.best_fighter(seat, luck, quiet),
            BEARERS_DUEL => self.bearers_duel(seat, luck, quiet),
            LEADER_NAMES => self.leader_names(seat, luck, quiet),
            HEADS_CHOOSE => self.heads_choose(seat, luck, quiet),
            COUNCIL => self.council_speaks(seat, luck, quiet),
            RISING_LEADER => self.after_a_leader(seat, luck, quiet),
            NAMED_BY_A_LORD => self.lord_names(seat, luck, quiet),
            _ => panic!("nobody knows how this seat goes on"),
        }
    }

    /// Who decides in a town. people/seats.mjs has this too.
    pub fn seat_of_town(&self, town: Word) -> Option<usize> {
        let born = |s: usize| self.all[self.who(self.seats[s].holder)].born;
        (0..self.seats.len())
            .filter(|&s| {
                let seat = &self.seats[s];
                seat.land == town && (seat.has(RULES_TOWN) || text(seat.title).starts_with("Keeps the grain"))
            })
            .reduce(|old, one| if born(one) < born(old) { one } else { old })
    }
    pub fn decides(&self, town: Word) -> Option<usize> {
        let seat = &self.seats[self.seat_of_town(town)?];
        let of = [seat.regent, seat.behind].into_iter().find(|&id| id != UNDEFINED && id != NULL).unwrap_or(seat.holder);
        self.find(of)
    }

    /// Hungry or angry people take the seat from the ruler.
    pub fn overthrow(&mut self, town: Word, luck: &mut Luck) {
        let seat = self.seat_of_town(town).expect("the town has a seat");
        let old = self.who(self.seats[seat].holder);
        let about = [town, self.seats[seat].title, self.all[old].id].map(f64::from);
        if luck.happens(0.5) {
            self.dies(old, A_RISING);
        } else {
            self.flees(old, seat);
        }
        let end = f64::from(!self.all[old].alive());
        let tell = |who: Word, by: f64| Event::new(Kind::ThePeopleTakeTheSeat, [about[0], about[1], about[2], end, f64::from(who), by]).tell();
        if self.seats[seat].how == ELECTION {
            self.election(seat, luck, true, 5.0);
            return tell(self.seats[seat].holder, 0.0);
        }
        // Where the heads choose, they choose again.
        if [HEADS_CHOOSE, COUNCIL].contains(&self.seats[seat].how) {
            self.follow(seat, luck, true, f64::NAN);
            return tell(self.seats[seat].holder, 0.0);
        }
        let heir = self.heirs(seat).into_iter().find(|&i| self.adult(i));
        // The people accept a child of the old ruler who promises to be different.
        if let Some(heir) = heir {
            if luck.happens(0.1 * self.all[heir].stats[LOYALTY]) {
                self.sit(seat, heir);
                self.change(heir, LOYALTY, 1.0, SAW_THE_PEOPLE);
                return tell(self.all[heir].id, 1.0);
            }
            self.flees(heir, seat);
        }
        let years = round(luck.near(22.0, 45.0));
        let mut stats = [None; 5];
        stats[COURAGE] = Some(round(luck.near(6.0, 10.0)));
        let daughters = self.seats[seat].how == FIRST_DAUGHTER;
        let family = if truthy(self.all[old].family) { js::join(2, town) } else { EMPTY };
        let leader = self.new_person(luck, New { home: town, years, stats, woman: daughters.then_some(true), family, ..New::default() });
        self.household(leader, luck);
        self.sit(seat, leader);
        self.weaken(seat);
        tell(self.all[leader].id, 2.0);
    }

    /// The regent of a child must give the seat back when the child is grown up.
    pub fn end_of_regent(&mut self, seat: usize, luck: &mut Luck, quiet: bool) {
        let child = self.who(self.seats[seat].holder);
        let regent = self.find(self.seats[seat].regent);
        let Some(regent) = regent.filter(|&i| self.all[i].alive() && !self.all[i].fled()) else {
            let next = self.heirs(seat).into_iter().find(|&i| self.adult(i)).unwrap_or_else(|| {
                let (home, group, people) = (self.seats[seat].place, self.seats[seat].land, self.all[child].people);
                self.new_person(luck, New { home, group, years: 40.0, people, ..New::default() })
            });
            let regent = if self.age(child) >= self.rules.people.adult { NULL } else { self.all[next].id };
            return self.set_regent(seat, regent);
        };
        if self.age(child) < self.rules.people.adult {
            return;
        }
        self.set_regent(seat, NULL);
        if self.seats[seat].how == FIRST_DAUGHTER {
            return;
        }
        let own = if self.all[child].parents.contains(&self.all[regent].id) { self.rules.seats.own_child } else { 1.0 };
        if !luck.happens((own * 1.8 * self.wants_it(regent)).min(0.8)) {
            return;
        }
        let Fought { winner, loser, dies, by_duel } = self.fight(seat, regent, child, luck);
        if winner == regent {
            self.sit(seat, regent);
        }
        self.weaken(seat);
        if !quiet {
            let id = |i: usize| f64::from(self.all[i].id);
            let [land, title] = [self.seats[seat].land, self.seats[seat].title].map(f64::from);
            Event::new(Kind::TheRegentDoesNotLeave, [land, title, id(winner), id(loser), id(child), id(regent), f64::from(dies), f64::from(by_duel)]).tell();
        }
    }

    /// Who was driven out comes back with foreign fighters. A child can grow up with the same wish.
    pub fn comes_back(&mut self, luck: &mut Luck, quiet: bool) {
        let mut kept = Vec::new();
        for place in 0..self.claims.len() {
            if self.claim_stays(place, luck, quiet) {
                kept.push(place);
            }
        }
        self.keep(0, &kept);
    }

    fn claim_stays(&mut self, place: usize, luck: &mut Luck, quiet: bool) -> bool {
        let Claim { who, seat, since } = self.claims[place];
        let one = self.who(who);
        let Some(seat) = self.seats.iter().position(|other| other.id == seat) else { return false };
        if self.seats[seat].holder == self.all[one].id || self.seats[seat].how == ELECTION {
            return false;
        }
        if !self.all[one].alive() {
            let years = (self.age(one) - 20.0).min(25.0);
            if self.all[one].dead != self.year || years < 0.0 || !luck.happens(0.5) {
                // Nobody at home sees the body.
                if self.seats[seat].how == FIRST_CHILD {
                    let dead = &self.all[one];
                    let lost = Lost { land: self.seats[seat].land, name: dead.name, family: dead.family, woman: dead.woman, born: dead.born, since: self.year };
                    self.lost.push(lost);
                    js::lose(lost.land, lost.name, lost.family, lost.woman, lost.born, lost.since);
                }
                return false;
            }
            let woman = (self.seats[seat].how == FIRST_DAUGHTER).then_some(true);
            let fled = self.rules.seats.flees_to as Word;
            let child = self.new_person(luck, New { home: fled, parents: vec![one], years, fled: self.year, group: fled, woman, ..New::default() });
            self.claims[place].who = self.all[child].id;
            js::claim_who(place, self.all[child].id);
            return true;
        }
        let [ambition, courage] = [self.all[one].stats[AMBITION], self.all[one].stats[COURAGE]];
        if self.age(one) < self.rules.people.adult + 2.0 || !luck.happens(0.0045 * (ambition + courage) * less(self.year - since, self.rules.seats.claim_years, 8.0)) {
            return true;
        }
        let holds = self.who(self.seats[seat].holder);
        let Fought { winner, loser, dies, .. } = self.fight(seat, holds, one, luck);
        if winner == one {
            self.unfled(one);
            let both = self.sit(seat, one);
            self.weaken(seat);
            if !quiet {
                Event::or_nothing(both).tell();
            }
        }
        if !quiet {
            let id = |i: usize| f64::from(self.all[i].id);
            let [land, title, to] = [self.seats[seat].land, self.seats[seat].title, self.seats[seat].place].map(f64::from);
            let won = f64::from(winner == one);
            Event::new(Kind::SomebodyComesBack, [place as f64, land, title, id(one), id(holds), to, won, f64::from(dies), self.year - since, id(loser)]).tell();
        }
        winner != one && !dies
    }

    /// folk.claims, folk.lost or folk.secrets keeps the ones at these places. What came in the meantime goes, as with `filter`.
    pub fn keep(&mut self, list: u32, places: &[usize]) {
        fn keep<T: Copy>(all: &mut Vec<T>, places: &[usize]) {
            *all = places.iter().map(|&place| all[place]).collect();
        }
        match list {
            0 => keep(&mut self.claims, places),
            1 => keep(&mut self.lost, places),
            _ => keep(&mut self.secrets, places),
        }
        let places: Vec<f64> = places.iter().map(|&place| place as f64).collect();
        unsafe { js::keep(list, places.as_ptr(), places.len()) };
    }
}

/// A title that starts with the word duke, count or lord.
pub fn is_lord(title: &str) -> bool {
    ["duke", "count", "lord"]
        .iter()
        .any(|rank| title.strip_prefix(rank).is_some_and(|rest| !rest.starts_with(|c: char| c.is_ascii_alphanumeric() || c == '_')))
}
