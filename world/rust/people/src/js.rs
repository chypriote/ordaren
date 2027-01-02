//! What Rust asks JavaScript, and what it tells JavaScript to change. See `imports` in world/scripts/people/rust.mjs.

use crate::words::Word;

#[link(wasm_import_module = "people")]
unsafe extern "C" {
    pub safe fn pow(one: f64, two: f64) -> f64;
    pub fn text(word: Word, place: *mut u8, room: usize) -> usize;
    pub safe fn join(kind: u32, of: Word) -> Word;
    pub safe fn number(n: f64) -> Word;
    pub safe fn years(n: f64) -> Word;

    pub safe fn set(person: usize, field: u32, value: f64);
    pub safe fn set_word(person: usize, field: u32, value: Word);
    pub safe fn set_flag(person: usize, field: u32, value: bool);
    pub safe fn set_from(person: usize, group: Word, home: Word, family: Word, since: f64);
    pub safe fn unset(person: usize, field: u32);
    pub safe fn unpromise(person: usize);
    pub safe fn promise(person: usize, to: Word, by: Word, since: f64);
    pub safe fn lived(person: usize, year: f64, stat: usize, by: f64, why: Word);
    pub safe fn befriend(person: usize, friend: Word);
    pub safe fn hate(person: usize, who: Word, of: Word, since: f64, deaths: f64);
    pub fn keep_grudges(person: usize, place: *const f64, length: usize);
    pub safe fn soften(person: usize, grudge: usize, stays: bool);
    pub safe fn forget(person: usize);
    pub fn born(place: *const f64, length: usize);

    pub safe fn set_seat(seat: usize, field: u32, value: f64);
    pub safe fn set_seat_word(seat: usize, field: u32, value: Word);
    pub safe fn unset_seat(seat: usize, field: u32);
    pub safe fn new_seat(id: Word, title: Word, land: Word, place: Word, holder: Word, since: f64);

    pub safe fn new_house(id: Word, title: Word, land: Word, place: Word, holder: Word, since: f64);

    pub safe fn claim(who: Word, seat: Word, since: f64);
    pub safe fn claim_who(claim: usize, who: Word);
    pub safe fn lose(land: Word, name: Word, family: Word, woman: i32, born: f64, since: f64);
    pub safe fn birth(who: Word, real: Word);
    pub safe fn murdered(who: Word, land: Word, since: f64, victim: Word, of: Word, blamed: Word);
    pub fn keep(list: u32, place: *const f64, length: usize);

    pub fn tell(kind: u32, place: *const f64, length: usize);
    pub safe fn mood(town: Word) -> f64;
    pub safe fn rival(town: Word, place: u32) -> Word;
    pub safe fn bid(town: Word, candidate: Word, ambition: f64, roll: f64) -> f64;
    pub safe fn quarrel(one: Word, two: Word) -> f64;
    pub safe fn km(one: Word, two: Word) -> f64;
    pub safe fn way(one: Word, two: Word) -> f64;
    pub safe fn person_name(home: Word, people: Word, woman: bool, state: u32) -> Word;
    pub safe fn town_name(place: Word, state: u32) -> Word;
    pub safe fn state() -> u32;
    pub safe fn duel(one: usize, two: usize, roll: f64) -> u32;
}
