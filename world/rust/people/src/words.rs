//! The words that Rust knows by their place, in the order of `words` in world/scripts/people/rust.mjs.

#![allow(dead_code)] // Some words have only a place here.

pub type Word = i32;

pub const UNDEFINED: Word = -1;
pub const NULL: Word = -2;
pub const NO_FIELD: Word = -3;

macro_rules! words {
    ($($name:ident)*) => { words!(@ 0, $($name)*); };
    (@ $at:expr, $name:ident $($rest:ident)*) => { pub const $name: Word = $at; words!(@ $at + 1, $($rest)*); };
    (@ $at:expr,) => {};
}
words!(EMPTY FIRST_CHILD FIRST_DAUGHTER ELECTION CLAN_CHOOSES TOWN_CHOOSES EACH_YEAR TASSUR_CHOOSE BEST_FIGHTER BEARERS_DUEL LEADER_NAMES
    OLMIRI ONDAVAN NONE CABAL APPRENTICE PRIEST BEARER WIZARD SLAVE BRIGAND WATCH COURT BIRTH LETTERS PAID MURDER LOVE DEAL PEACE
    MIROVA PIASSUT TIMPOZ COFLENS NARMAY OLD_AGE_DEATH A_SICKNESS A_DUEL A_RISING AN_EXECUTION A_BATTLE BIRTH_OF_A_CHILD REVENGE OLD_AGE FORGETS_THINGS
    KILLED_FOR_THE_SEAT WANTS_THE_SEAT_BACK SAW_THE_PEOPLE TOOK_THE_ONE_THEY_LOVED THE_COOK THE_CLERK THE_HEALER THE_KEEPER
    THE_OLDEST HEADS_CHOOSE RISING_LEADER COUNCIL NAMED_BY_A_LORD);

/// The empty text, `null` and `undefined` count as not there.
pub fn truthy(word: Word) -> bool {
    word > 0
}
