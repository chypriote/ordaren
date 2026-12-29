//! The rounds of solve() in world/scripts/war/duel.mjs. JavaScript prepares the states and gives all numbers: no dueling rule and no rate is here.
//! The result must be the same as in JavaScript to the last bit. So do not change the order of a sum or a product, and do not use mul_add.

use std::cell::RefCell;
use std::slice::{from_raw_parts, from_raw_parts_mut};

/// The moves that a fighter can take.
const MOVES: usize = 8;
/// The same moves and "nothing", for a move that fails.
const ALL: usize = MOVES + 1;
/// How old a stance is, as in duel.mjs.
const NEW: usize = 0;
const OLD: usize = 1;
const OLDER: usize = 2;
const AGES: usize = 3;

thread_local! {
    /// The memory that JavaScript writes into and reads from. It is a list of u64, so that each f64 in it is aligned.
    static ROOM: RefCell<Vec<u64>> = const { RefCell::new(Vec::new()) };
}

/// Makes room for so many bytes and gives their address. The memory can grow here, so JavaScript makes its views after this call.
#[unsafe(no_mangle)]
pub extern "C" fn room(bytes: usize) -> *mut u8 {
    ROOM.with_borrow_mut(|room| {
        room.clear();
        room.resize(bytes.div_ceil(8), 0);
        room.as_mut_ptr().cast()
    })
}

/// Each move gets the part of its regret. When no move has a regret, each allowed move gets the same part.
fn share(all: &[f64; MOVES], can: &[u8]) -> [f64; MOVES] {
    let (mut total, mut free) = (0.0, 0.0);
    for i in 0..MOVES {
        total += all[i];
        free += if can[i] != 0 { 1.0 } else { 0.0 };
    }
    std::array::from_fn(|i| {
        if total > 0.0 {
            all[i] / total
        } else if can[i] != 0 {
            1.0 / free
        } else {
            0.0
        }
    })
}

/// Math.max(0, value) of JavaScript, also for -0.
fn above_zero(value: f64) -> f64 {
    if value > 0.0 { value } else { 0.0 }
}

/// Runs the rounds. For each state, in the same order in each list:
/// `at` is its place in `worth`, `can` the allowed moves of both sides, `now` and `next` the cells of each pair of moves.
/// It writes `pays` of the last round (MOVES * MOVES for each state) and `sums` (2 * MOVES for each state).
///
/// # Safety
/// Each pointer must point to a list of this length in the room.
#[unsafe(no_mangle)]
pub unsafe extern "C" fn solve(
    states: usize,
    length: usize,
    f: f64,
    g: f64,
    later: f64,
    rounds: u32,
    tries: u32,
    too_long: f64,
    at: *const u32,
    can: *const u8,
    now: *const f64,
    next: *const u32,
    pays: *mut f64,
    sums: *mut f64,
) {
    let (at, can, now, next, pays, sums) = unsafe {
        (
            from_raw_parts(at, states),
            from_raw_parts(can.cast::<[u8; 2 * MOVES]>(), states),
            from_raw_parts(now.cast::<[f64; ALL * ALL]>(), states),
            from_raw_parts(next.cast::<[u32; ALL * ALL]>(), states),
            from_raw_parts_mut(pays.cast::<[[f64; MOVES]; MOVES]>(), states),
            from_raw_parts_mut(sums.cast::<[[f64; MOVES]; 2]>(), states),
        )
    };
    let mut worth = vec![0.0; length];
    let mut regrets = vec![[[0.0; MOVES]; 2]; states];
    let mut values = vec![0.0; states];
    sums.fill([[0.0; MOVES]; 2]);
    for round in 1..=rounds {
        let weight = f64::from(round);
        for s in 0..states {
            let (can, now, next, pays, regrets, sums) = (
                &can[s],
                &now[s],
                &next[s],
                &mut pays[s],
                &mut regrets[s],
                &mut sums[s],
            );
            let sure: [f64; ALL * ALL] =
                std::array::from_fn(|cell| now[cell] + later * worth[next[cell] as usize]);
            for a in 0..MOVES {
                for b in 0..MOVES {
                    pays[a][b] = (1.0 - f)
                        * ((1.0 - g) * sure[a * ALL + b] + g * sure[a * ALL + MOVES])
                        + f * ((1.0 - g) * sure[MOVES * ALL + b] + g * sure[MOVES * ALL + MOVES]);
                }
            }
            for _ in 0..tries {
                let (mine, theirs) = (
                    share(&regrets[0], &can[..MOVES]),
                    share(&regrets[1], &can[MOVES..]),
                );
                let (mut rows, mut columns) = ([0.0; MOVES], [0.0; MOVES]);
                let mut value = 0.0;
                for a in 0..MOVES {
                    for b in 0..MOVES {
                        rows[a] += pays[a][b] * theirs[b];
                        columns[b] += pays[a][b] * mine[a];
                    }
                    value += rows[a] * mine[a];
                }
                for k in 0..MOVES {
                    if can[k] != 0 {
                        regrets[0][k] = above_zero(regrets[0][k] + rows[k] - value);
                    }
                    if can[MOVES + k] != 0 {
                        regrets[1][k] = above_zero(regrets[1][k] - columns[k] + value);
                    }
                    sums[0][k] += weight * mine[k];
                    sums[1][k] += weight * theirs[k];
                }
                values[s] = value;
            }
        }
        // The worth changes only after all states of a round are done.
        for (&at, &value) in at.iter().zip(&values) {
            worth[at as usize] = value;
        }
        let between = |one: f64, two: f64| one + (two - one) / too_long;
        for at in (0..worth.len()).step_by(AGES * AGES) {
            for age in [NEW, OLD] {
                worth[at + age * AGES + OLDER] =
                    between(worth[at + age * AGES + NEW], worth[at + age * AGES + OLD]);
            }
            for age in [NEW, OLD, OLDER] {
                worth[at + OLDER * AGES + age] =
                    between(worth[at + NEW * AGES + age], worth[at + OLD * AGES + age]);
            }
        }
    }
}
