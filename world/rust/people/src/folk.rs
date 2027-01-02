//! The copy of folk for one call, as world/scripts/people/rust.mjs writes it. Each change goes back to JavaScript at once.

use std::cell::RefCell;
use std::collections::HashMap;

use crate::chance::{self, Chance};
use crate::js;
use crate::words::{NULL, UNDEFINED, Word};

/// The chance of one subject.
pub struct Luck {
    pub seed: u32,
    pub roll: Chance,
}

impl Luck {
    pub fn new(seed: u32) -> Self {
        Luck { seed, roll: Chance(seed) }
    }
    pub fn at(&self, names: &[&str]) -> Luck {
        Luck::new(chance::at(self.seed, names))
    }
    pub fn at_word(&self, word: Word) -> Luck {
        self.at(&[&text(word)])
    }
    pub fn next(&mut self) -> f64 {
        self.roll.next()
    }
    pub fn happens(&mut self, part: f64) -> bool {
        self.roll.happens(part)
    }
    pub fn near(&mut self, low: f64, high: f64) -> f64 {
        self.roll.near(low, high)
    }
    /// One of the weights, by its place. The ones with more weight come more often.
    pub fn pick(&mut self, weights: &[f64]) -> usize {
        self.roll.pick(weights)
    }
    /// One of the list, each with the same weight.
    pub fn one<T: Copy>(&mut self, list: &[T]) -> T {
        list[self.pick(&vec![1.0; list.len()])]
    }
}

thread_local! {
    /// The texts that Rust has read. They stay between the calls.
    static TEXTS: RefCell<HashMap<Word, std::rc::Rc<str>>> = RefCell::new(HashMap::new());
}

pub fn text(word: Word) -> std::rc::Rc<str> {
    if word == UNDEFINED {
        return "undefined".into();
    }
    if word == NULL {
        return "null".into();
    }
    TEXTS.with_borrow_mut(|texts| {
        texts
            .entry(word)
            .or_insert_with(|| {
                let mut bytes = [0u8; 512];
                let length = unsafe { js::text(word, bytes.as_mut_ptr(), bytes.len()) };
                String::from_utf8_lossy(&bytes[..length]).into()
            })
            .clone()
    })
}

/// A year as `String(year)` in JavaScript. A year is a whole number.
pub fn year_text(year: f64) -> String {
    format!("{year}")
}

/// The reader of the numbers from JavaScript.
pub struct Read<'a> {
    numbers: &'a [f64],
    at: usize,
}

impl<'a> Read<'a> {
    pub fn new(numbers: &'a [f64]) -> Self {
        Read { numbers, at: 0 }
    }
    pub fn number(&mut self) -> f64 {
        self.at += 1;
        self.numbers[self.at - 1]
    }
    pub fn word(&mut self) -> Word {
        self.number() as Word
    }
    pub fn count(&mut self) -> usize {
        self.number() as usize
    }
    fn words(&mut self) -> Vec<Word> {
        (0..self.count()).map(|_| self.word()).collect()
    }
}

#[derive(Clone, Copy)]
pub struct Teacher {
    pub training: f64,
    pub cleverness: f64,
    pub loyalty: f64,
}

#[derive(Clone, Copy)]
pub enum Taught {
    /// The field is not there, or it is undefined.
    Unset,
    Nobody,
    By(Teacher),
}

#[derive(Clone, Copy)]
pub struct From {
    pub group: Word,
    pub home: Word,
    pub family: Word,
    pub since: f64,
}

#[derive(Clone, Copy)]
pub struct Promised {
    pub to: Word,
    pub why: Word,
    pub since: f64,
}

#[derive(Clone, Copy)]
pub struct Grudge {
    pub who: Word,
    pub of: Word,
    pub since: f64,
    pub deaths: f64,
    pub house: bool,
    pub soft: bool,
}

pub const AMBITION: usize = 0;
pub const COURAGE: usize = 1;
pub const LOYALTY: usize = 2;
pub const CLEVERNESS: usize = 3;
pub const STRENGTH: usize = 4;

/// The fields of a person that Rust changes, in the order of FIELDS in rust.mjs. The stats follow after FIRST_STAT.
pub mod field {
    pub const FAMILY: u32 = 1;
    pub const SWORD: u32 = 2;
    pub const HOME: u32 = 3;
    pub const GROUP: u32 = 4;
    pub const SPOUSE: u32 = 5;
    pub const IS: u32 = 6;
    pub const WHY: u32 = 7;
    pub const DEAD: u32 = 8;
    pub const FLED: u32 = 9;
    pub const TRAINING: u32 = 10;
    pub const WIDOWED: u32 = 11;
    pub const DUELS: u32 = 12;
    pub const FROM: u32 = 13;
    pub const ORDER: u32 = 14;
    pub const FIRST_STAT: u32 = 15;
}

pub struct Person {
    pub id: Word,
    pub name: Word,
    pub family: Word,
    /// -1 when the field is not there.
    pub woman: i32,
    pub born: f64,
    pub people: Word,
    pub faith: Word,
    pub home: Word,
    pub group: Word,
    pub spouse: Word,
    pub sword: Word,
    pub order: Word,
    pub is: Word,
    pub job: Word,
    pub stats: [f64; 5],
    /// NaN in these four says that the field is not there.
    pub training: f64,
    pub dead: f64,
    pub fled: f64,
    pub duels: f64,
    pub widowed: bool,
    pub hero: bool,
    pub teacher: Taught,
    pub from: Option<From>,
    pub promised: Option<Promised>,
    pub parents: Vec<Word>,
    pub children: Vec<Word>,
    /// The reasons of the changes in this life.
    pub life: Vec<Word>,
    pub grudges: Vec<Grudge>,
    pub friends: Vec<Word>,
}

/// A number that JavaScript reads as true: there, and not 0.
pub fn set(number: f64) -> bool {
    !number.is_nan() && number != 0.0
}

impl Person {
    pub fn alive(&self) -> bool {
        !set(self.dead)
    }
    pub fn fled(&self) -> bool {
        set(self.fled)
    }
    pub fn is_woman(&self) -> bool {
        self.woman == 1
    }

    fn read(read: &mut Read) -> Person {
        let (id, name, family) = (read.word(), read.word(), read.word());
        let woman = read.number() as i32;
        let born = read.number();
        let [people, faith, home, group, spouse, sword, order, is, job] = std::array::from_fn(|_| read.word());
        let stats = std::array::from_fn(|_| read.number());
        let [training, dead, fled, widowed, duels, hero] = std::array::from_fn(|_| read.number());
        let teacher = match read.count() {
            0 => Taught::Unset,
            1 => Taught::Nobody,
            _ => Taught::By(Teacher { training: read.number(), cleverness: read.number(), loyalty: read.number() }),
        };
        let from = (read.count() == 1).then(|| From { group: read.word(), home: read.word(), family: read.word(), since: read.number() });
        let promised = (read.count() == 1).then(|| {
            let (to, why, _by) = (read.word(), read.word(), read.word());
            Promised { to, why, since: read.number() }
        });
        let parents = read.words();
        let children = read.words();
        let life = read.words();
        let grudges = (0..read.count())
            .map(|_| Grudge { who: read.word(), of: read.word(), since: read.number(), deaths: read.number(), house: read.number() != 0.0, soft: read.number() != 0.0 })
            .collect();
        let friends = read.words();
        Person {
            id, name, family, woman, born, people, faith, home, group, spouse, sword, order, is, job, stats, training, dead, fled, duels,
            widowed: widowed != 0.0, hero: hero != 0.0, teacher, from, promised, parents, children, life, grudges, friends,
        }
    }
}

pub const RULES_TOWN: u32 = 1;
pub const NOBLE: u32 = 2;
pub const OFFICE: u32 = 4;
pub const GROVE: u32 = 8;

/// The fields of a seat that Rust changes, in the order of SEAT_FIELDS in rust.mjs.
pub mod seat_field {
    pub const TITLE: u32 = 0;
    pub const HOW: u32 = 1;
    pub const HOLDER: u32 = 2;
    pub const SINCE: u32 = 3;
    pub const WEAK: u32 = 4;
    pub const REGENT: u32 = 5;
    pub const BEHIND: u32 = 6;
    pub const WITH: u32 = 7;
    pub const WAS_LORD: u32 = 8;
    pub const FREE: u32 = 9;
}

pub struct Seat {
    pub id: Word,
    pub title: Word,
    pub land: Word,
    pub place: Word,
    pub how: Word,
    pub holder: Word,
    pub since: f64,
    pub weak: f64,
    pub regent: Word,
    pub behind: Word,
    pub with: Word,
    pub was_lord: Word,
    pub free: f64,
    /// The year of five in which the town votes.
    pub votes: f64,
    /// NaN when the town is not named in OUT_OF_REACH.
    pub out_of_reach: f64,
    /// How many houses of heads the town has, by its size.
    pub houses: f64,
    /// The ruler before a lord named a mayor. The world keeps the family in mind.
    pub old: Word,
    pub flags: u32,
}

impl Seat {
    pub fn has(&self, flag: u32) -> bool {
        self.flags & flag != 0
    }
    fn read(read: &mut Read) -> Seat {
        let [id, title, land, place, how, holder] = std::array::from_fn(|_| read.word());
        let (since, weak) = (read.number(), read.number());
        let [regent, behind, with, was_lord] = std::array::from_fn(|_| read.word());
        let (free, votes, out_of_reach, houses, flags) = (read.number(), read.number(), read.number(), read.number(), read.number() as u32);
        let old = read.word();
        Seat { id, title, land, place, how, holder, since, weak, regent, behind, with, was_lord, free, votes, out_of_reach, houses, old, flags }
    }
}

#[derive(Clone, Copy)]
pub struct Claim {
    pub who: Word,
    pub seat: Word,
    pub since: f64,
}

#[derive(Clone, Copy)]
pub struct Lost {
    pub land: Word,
    pub name: Word,
    pub family: Word,
    pub woman: i32,
    pub born: f64,
    pub since: f64,
}

#[derive(Clone, Copy)]
pub struct Secret {
    pub what: Word,
    pub who: Word,
    pub real: Word,
    pub with: Word,
    pub of: Word,
    pub land: Word,
    pub since: f64,
    pub victim: Word,
    pub blamed: Word,
    pub truth: Word,
    pub from: Word,
}

impl Secret {
    pub fn read(read: &mut Read) -> Secret {
        let [what, who, real, with, of, land] = std::array::from_fn(|_| read.word());
        let since = read.number();
        let [victim, blamed, truth, from] = std::array::from_fn(|_| read.word());
        Secret { what, who, real, with, of, land, since, victim, blamed, truth, from }
    }
}

pub struct Folk {
    pub year: f64,
    pub next: f64,
    /// All people of this call. A person keeps the place.
    pub all: Vec<Person>,
    /// The places of the people in folk.all, in the order of Object.values(folk.all).
    pub order: Vec<usize>,
    /// The count of the people at the start of `order` whose id is a whole number.
    numbered: usize,
    pub by_id: HashMap<Word, usize>,
    pub seats: Vec<Seat>,
    pub claims: Vec<Claim>,
    pub lost: Vec<Lost>,
    pub secrets: Vec<Secret>,
    pub rules: crate::rules::Rules,
    moods: HashMap<Word, f64>,
    quarrels: HashMap<(Word, Word), f64>,
}

impl Folk {
    pub fn read(read: &mut Read) -> Folk {
        let (year, next) = (read.number(), read.number());
        let (listed, others, seats, claims, lost, secrets) = (read.count(), read.count(), read.count(), read.count(), read.count(), read.count());
        let all: Vec<Person> = (0..listed + others).map(|_| Person::read(read)).collect();
        let by_id = all[..listed].iter().enumerate().map(|(i, one)| (one.id, i)).collect();
        // Object.values gives the whole numbers first. No other id starts with a digit.
        let numbered = all[..listed].iter().take_while(|one| text(one.id).starts_with(|c: char| c.is_ascii_digit())).count();
        let seats = (0..seats).map(|_| Seat::read(read)).collect();
        let claims = (0..claims).map(|_| Claim { who: read.word(), seat: read.word(), since: read.number() }).collect();
        let lost = (0..lost)
            .map(|_| Lost { land: read.word(), name: read.word(), family: read.word(), woman: read.number() as i32, born: read.number(), since: read.number() })
            .collect();
        let secrets = (0..secrets).map(|_| Secret::read(read)).collect();
        Folk {
            year, next, all, order: (0..listed).collect(), numbered, by_id, seats, claims, lost, secrets,
            rules: crate::rules::rules(), moods: HashMap::new(), quarrels: HashMap::new(),
        }
    }

    /// Takes a new person, who has a whole number as id, into the order.
    pub fn add(&mut self, one: Person) -> usize {
        let place = self.all.len();
        self.by_id.insert(one.id, place);
        self.all.push(one);
        self.order.insert(self.numbered, place);
        self.numbered += 1;
        place
    }

    /// folk.all[id]
    pub fn find(&self, id: Word) -> Option<usize> {
        self.by_id.get(&id).copied()
    }
    /// folk.all[id], which must be there.
    pub fn who(&self, id: Word) -> usize {
        self.by_id[&id]
    }

    /// Nothing changes a mood or a quarrel during a call, so each answer is kept.
    pub fn mood(&mut self, town: Word) -> f64 {
        *self.moods.entry(town).or_insert_with(|| js::mood(town))
    }
    pub fn quarrel(&mut self, one: Word, two: Word) -> f64 {
        *self.quarrels.entry((one, two)).or_insert_with(|| js::quarrel(one, two))
    }

    pub fn age(&self, i: usize) -> f64 {
        self.year - self.all[i].born
    }
    pub fn adult(&self, i: usize) -> bool {
        self.all[i].alive() && self.age(i) >= self.rules.people.adult
    }
}
