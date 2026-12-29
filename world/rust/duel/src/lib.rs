//! The duels of world/scripts/war/duel.mjs: the dueling rules, the tables of the fighters and the exchanges.
//! JavaScript gives all numbers one time, so no rate of the world is here, and it writes all text.
//! The result must be the same to the last bit for the same seed. So do not change the order of a sum or a product, do not use mul_add,
//! and do not change when a number is taken from the chance.

#[path = "../../shared/chance.rs"]
mod chance;
mod duel;
mod rules;
mod setup;
mod table;

use std::cell::Cell;

use rules::{Move, Result};
use setup::{Setup, setup};

/// The place where JavaScript and Rust write numbers for each other.
const PLACES: usize = 256;

thread_local! {
    static BOARD: [Cell<f64>; PLACES] = const { [const { Cell::new(0.0) }; PLACES] };
}

fn read<const N: usize>(from: usize) -> [f64; N] {
    BOARD.with(|board| std::array::from_fn(|i| board[from + i].get()))
}

fn write(from: usize, values: &[f64]) {
    BOARD.with(|board| {
        for (place, &value) in board[from..].iter().zip(values) {
            place.set(value);
        }
    });
}

#[unsafe(no_mangle)]
pub extern "C" fn board() -> *const f64 {
    BOARD.with(|board| board.as_ptr().cast())
}

/// Reads the numbers, the levels of training and the moves from the board. False when JavaScript wrote another count of numbers than Rust reads.
#[unsafe(no_mangle)]
pub extern "C" fn start(count: usize) -> bool {
    if count != Setup::COUNT || count > PLACES {
        return false;
    }
    Setup::keep(&read::<{ Setup::COUNT }>(0));
    true
}

// The rules one by one, for the functions that duel.mjs exports.

/// The result of `rules::meets` as bits, and how often it hurts at place 0 of the board.
#[allow(clippy::too_many_arguments)]
#[unsafe(no_mangle)]
pub extern "C" fn meets(
    stance: u32,
    kind: i32,
    surge: bool,
    quick: f64,
    strong: f64,
    surged: f64,
    enemy_stance: u32,
    enemy_own: i32,
    comes_kind: i32,
    comes_surge: bool,
) -> u32 {
    let mine = Move {
        kind,
        surge,
        costs: 0.0,
        to: 0,
        caught: [quick, strong, surged],
    };
    let comes = Move {
        kind: comes_kind,
        surge: comes_surge,
        costs: 0.0,
        to: 0,
        caught: [0.0; 3],
    };
    let result = rules::meets(setup(), stance, &mine, enemy_stance, enemy_own, &comes);
    let Result {
        reaches,
        answers,
        struck,
        heavy,
        pushed,
        hurt,
    } = result;
    write(0, &[hurt.unwrap_or(0.0)]);
    [reaches, answers, struck, heavy, pushed, hurt.is_some()]
        .iter()
        .enumerate()
        .map(|(i, &yes)| u32::from(yes) << i)
        .sum()
}

#[allow(clippy::too_many_arguments)]
#[unsafe(no_mangle)]
pub extern "C" fn counted(
    momentum: f64,
    kind: i32,
    surge: bool,
    costs: f64,
    reaches: bool,
    answers: bool,
    struck: bool,
    most: f64,
) -> f64 {
    let done = Move {
        kind,
        surge,
        costs,
        to: 0,
        caught: [0.0; 3],
    };
    rules::counted(
        setup(),
        momentum,
        &done,
        &Result {
            reaches,
            answers,
            struck,
            ..Result::default()
        },
        most,
    )
}

/// If a fighter can take the move with this place in the list of moves.
#[unsafe(no_mangle)]
pub extern "C" fn may(place: usize, living: bool, momentum: f64) -> bool {
    let setup = setup();
    rules::may(setup, &setup.moves[place], living, momentum)
}

#[unsafe(no_mangle)]
pub extern "C" fn is_new(reaches: bool, to: u32) -> bool {
    rules::is_new(setup(), reaches, to)
}

#[unsafe(no_mangle)]
pub extern "C" fn hides(stance: u32, kind: i32, surge: bool) -> bool {
    rules::hides(setup(), stance, kind, surge)
}

#[unsafe(no_mangle)]
pub extern "C" fn breaks_in(kind: i32, comes_kind: i32, comes_surge: bool) -> bool {
    rules::breaks_in(kind, comes_kind, comes_surge)
}

/// 0 or 1 for the fighter with less force, and -1 when chance decides.
#[unsafe(no_mangle)]
pub extern "C" fn weaker(one: f64, two: f64) -> i32 {
    rules::weaker(one, two).map_or(-1, |side| side as i32)
}

#[unsafe(no_mangle)]
pub extern "C" fn late(fails: f64, training: f64, great: bool, force: f64) -> f64 {
    rules::late(setup(), fails, training, great, force)
}

#[unsafe(no_mangle)]
pub extern "C" fn reads(cleverness: f64, training: f64) -> f64 {
    rules::reads(setup(), cleverness, training)
}

#[unsafe(no_mangle)]
pub extern "C" fn wants_to_stop(force: f64, courage: f64) -> f64 {
    rules::wants_to_stop(setup(), force, courage)
}

#[unsafe(no_mangle)]
pub extern "C" fn tired_by_a_surge(strength: f64) -> f64 {
    rules::tired_by_a_surge(setup(), strength)
}

/// The table of two fighters, as `duel` uses it: its states, one after the other. The levels are places in the list of levels.
#[unsafe(no_mangle)]
pub extern "C" fn table(
    living: bool,
    enemy_living: bool,
    great: bool,
    enemy_great: bool,
    level: usize,
    enemy_level: usize,
) -> *const table::State {
    table::known(
        [living, enemy_living],
        [great, enemy_great],
        [level, enemy_level],
    )
    .states
    .as_ptr()
}

#[unsafe(no_mangle)]
pub extern "C" fn table_length(
    living: bool,
    enemy_living: bool,
    great: bool,
    enemy_great: bool,
    level: usize,
    enemy_level: usize,
) -> usize {
    table::known(
        [living, enemy_living],
        [great, enemy_great],
        [level, enemy_level],
    )
    .states
    .len()
}
