//! The harvest, mines and village rules of world/scripts/food. Rust only calculates. Each script gives its numbers one time,
//! so no number of the world is here.
//! The result must be the same to the last bit for the same seed. So do not change the order of a sum or a product,
//! and do not use mul_add.

mod harvest;
mod mines;
mod village;

use std::cell::Cell;

/// The place where JavaScript and Rust write numbers for each other.
const PLACES: usize = 256;

thread_local! {
    static BOARD: [Cell<f64>; PLACES] = const { [const { Cell::new(0.0) }; PLACES] };
}

fn read<const N: usize>(from: usize) -> [f64; N] {
    BOARD.with(|board| std::array::from_fn(|i| board[from + i].get()))
}

// The places of the numbers on the board, the same as in world/scripts/food/rust.mjs.
const HARVEST: usize = 100;
const MINES: usize = 110;
const VILLAGE: usize = 130;

fn harvest_numbers() -> harvest::Numbers {
    let [with, without, most_hands, war] = read(HARVEST);
    harvest::Numbers {
        with,
        without,
        most_hands,
        war,
    }
}

fn mines_numbers() -> mines::Numbers {
    let [workers, sorenai, lives, prisoner_lives, finds, fewer_caught, more_sold, most_sold, harder, more_need] = read(MINES);
    mines::Numbers {
        workers,
        sorenai,
        lives,
        prisoner_lives,
        finds,
        fewer_caught,
        more_sold,
        most_sold,
        harder,
        more_need,
    }
}

fn village_numbers() -> village::Numbers {
    let [days, until_harvest, eats] = read(VILLAGE);
    village::Numbers {
        days,
        until_harvest,
        eats,
    }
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

// The rules one by one, for the functions that the food scripts export.

/// `soil(stones)`: the part of a normal harvest that tired soil gives.
/// Input: stones (0 to 1). Output: the soil factor.
#[unsafe(no_mangle)]
pub extern "C" fn soil(stones: f64) -> f64 {
    harvest::soil(stones, &harvest_numbers())
}

/// `grain({fields, stones, hands, war}, sky)`: what the fields give.
/// Rule: food 2.
/// Input: fields, stones, hands, war (0 or 1), sky. Output: the grain in tons.
#[unsafe(no_mangle)]
pub extern "C" fn grain(fields: f64, stones: f64, hands: f64, war: bool, sky: f64) -> f64 {
    harvest::grain(
        harvest::GrainInput {
            fields,
            stones,
            hands,
            war,
        },
        sky,
        &harvest_numbers(),
    )
}

/// `dig(mines)`: one year later for the mines.
/// Rule: food 3.
/// Input: sorenai, prisoners, caught, sold, easy (5 numbers at board 0).
/// Output: writes 5 numbers to the board at place 10.
#[unsafe(no_mangle)]
pub extern "C" fn dig() -> bool {
    let [sorenai, prisoners, caught, sold, easy] = read::<5>(0);
    let mines = mines::Mines {
        sorenai,
        prisoners,
        caught,
        sold,
        easy,
    };
    let next = mines::dig(mines, &mines_numbers());
    write(10, &[next.sorenai, next.prisoners, next.caught, next.sold, next.easy]);
    true
}

/// `stones(mines)`: the stones that the miners find in a year.
/// Input: easy at board 0. Output: the stones at board 20.
#[unsafe(no_mangle)]
pub extern "C" fn stones() -> f64 {
    let [easy] = read::<1>(0);
    let result = mines::stones(easy, &mines_numbers());
    write(20, &[result]);
    result
}

/// `need(mines)`: what a field needs because of the strong stones.
/// Input: sorenai at board 0. Output: the need at board 21.
#[unsafe(no_mangle)]
pub extern "C" fn need() -> f64 {
    let [sorenai] = read::<1>(0);
    let result = mines::need(sorenai, &mines_numbers());
    write(21, &[result]);
    result
}

/// `reserve(days, people, fields)`: a store right after a harvest.
/// Input: days, people, fields at board 0. Output: the reserve at board 30.
#[unsafe(no_mangle)]
pub extern "C" fn reserve() -> f64 {
    let [days, people, fields] = read::<3>(0);
    let result = village::reserve(days, people, fields, &village_numbers());
    write(30, &[result]);
    result
}
