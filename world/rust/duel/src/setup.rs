//! What JavaScript gives Rust one time: the numbers of the dueling rules, the levels of training and the moves.

use std::cell::Cell;

use crate::rules::{MOVES, Move};

/// The levels of training for which a fighter plans.
pub const LEVELS: usize = 3;

/// The same names in the same order as NUMBERS in duel.mjs.
#[repr(C)]
#[derive(Clone, Copy)]
pub struct Numbers {
    pub force: f64,
    pub light: f64,
    pub heavy: f64,
    pub surge_costs: f64,
    pub defense_costs: f64,
    pub most_momentum: f64,
    pub both_quick: f64,
    pub answer: f64,
    pub both_strong: f64,
    pub breaks_stance: f64,
    pub failed: f64,
    pub surge_parry: f64,
    pub surge_strong: f64,
    pub surge_breaks: f64,
    pub surge_answer: f64,
    pub breaks_out: f64,
    pub own_stance: f64,
    pub less_armor: f64,
    pub deep: f64,
    pub tired_by_a_parry: f64,
    pub surge_tires_below: f64,
    pub surge_tires_part: f64,
    pub strength: f64,
    pub too_long: f64,
    pub tired_by_staying: f64,
    pub breaks: f64,
    pub fights_on_without: f64,
    pub broken_keeps: f64,
    pub dies: f64,
    pub worse: f64,
    pub heavy_sword: f64,
    pub tired_body_below: f64,
    pub tired_body: f64,
    pub reads: f64,
    pub reads_untrained: f64,
    pub stops: f64,
    pub stops_courage: f64,
    pub stops_part: f64,
    pub brave_more: f64,
    pub brave_part: f64,
    pub counts: f64,
    pub later: f64,
    pub rounds: f64,
    pub tries: f64,
    pub metal: f64,
    /// Where a clean step goes.
    pub clean_to: f64,
    pub from_the_better_stance: f64,
}

const NUMBERS: usize = size_of::<Numbers>() / size_of::<f64>();
/// The numbers of one move: kind, surge, costs, to, and how often it is caught by a quick blow, a strong blow and a surge.
const MOVE: usize = 7;

#[derive(Clone, Copy)]
pub struct Level {
    pub training: f64,
    /// How often a move fails, and how often a blow is not turned away. JavaScript computes them, because they need a power.
    pub fails: f64,
    pub turns: f64,
}

pub struct Setup {
    pub n: Numbers,
    pub levels: [Level; LEVELS],
    /// Every move, and at the end "nothing".
    pub moves: [Move; MOVES + 1],
}

thread_local! {
    static SETUP: Cell<Option<&'static Setup>> = const { Cell::new(None) };
}

/// The setup of `start`.
pub fn setup() -> &'static Setup {
    SETUP.get().expect("duel.mjs must call start first")
}

impl Setup {
    pub const COUNT: usize = NUMBERS + 3 * LEVELS + MOVE * (MOVES + 1);

    pub fn keep(values: &[f64; Self::COUNT]) {
        let (numbers, rest) = values.split_at(NUMBERS);
        let (levels, moves) = rest.split_at(3 * LEVELS);
        // SAFETY: Numbers is repr(C) with f64 fields only, and the list has as many numbers as it has fields.
        let n = unsafe { numbers.as_ptr().cast::<Numbers>().read() };
        let levels = std::array::from_fn(|i| Level {
            training: levels[3 * i],
            fails: levels[3 * i + 1],
            turns: levels[3 * i + 2],
        });
        let moves = std::array::from_fn(|i| {
            let [kind, surge, costs, to, quick, strong, surged] =
                std::array::from_fn(|k| moves[MOVE * i + k]);
            Move {
                kind: kind as i32,
                surge: surge != 0.0,
                costs,
                to: to as u32,
                caught: [quick, strong, surged],
            }
        });
        SETUP.set(Some(Box::leak(Box::new(Setup { n, levels, moves }))));
    }
}
