//! Good fighters choose as well as the rules allow. A table says for two fighters how often each one should take each move,
//! for each pair of stances and each momentum. The two play against each other in thought, and each one gives more weight to the moves that it regrets.

use std::cell::RefCell;

use crate::rules::{self, MOVES, Result};
use crate::setup::{LEVELS, Setup, setup};

/// Every move, and "nothing".
const ALL: usize = MOVES + 1;
/// How old a stance is for the sword: new, too old, or one exchange older.
pub const NEW: usize = 0;
pub const OLD: usize = 1;
const OLDER: usize = 2;
const AGES: usize = 3;

/// The place of a state in the list of worths.
pub fn index(
    setup: &Setup,
    between: usize,
    mine: usize,
    theirs: usize,
    age: usize,
    enemy_age: usize,
) -> usize {
    let counts = setup.n.counts as usize + 1;
    (((between * counts + mine) * counts + theirs) * AGES + age) * AGES + enemy_age
}

/// One state of a table. JavaScript can read it, so the order of the fields is fixed.
#[repr(C)]
pub struct State {
    pub at: u32,
    pub can: [[bool; MOVES]; 2],
    pub pays: [[f64; MOVES]; MOVES],
    pub often: [[f64; MOVES]; 2],
}

pub struct Table {
    pub states: Vec<State>,
    /// For each place in the list of worths, the state that is there.
    places: Vec<u32>,
}

impl Table {
    pub fn at(&self, place: usize) -> &State {
        &self.states[self.places[place] as usize]
    }
}

const TABLES: usize = 2 * 2 * 2 * 2 * LEVELS * LEVELS;

thread_local! {
    static KNOWN: RefCell<[Option<&'static Table>; TABLES]> = const { RefCell::new([None; TABLES]) };
}

/// The table of two fighters. It is made one time and kept.
pub fn known(living: [bool; 2], great: [bool; 2], levels: [usize; 2]) -> &'static Table {
    let flags = [living[0], living[1], great[0], great[1]]
        .iter()
        .fold(0, |all, &yes| 2 * all + usize::from(yes));
    let key = (flags * LEVELS + levels[0]) * LEVELS + levels[1];
    if let Some(table) = KNOWN.with_borrow(|known| known[key]) {
        return table;
    }
    let table: &'static Table = Box::leak(Box::new(solve(setup(), living, great, levels)));
    KNOWN.with_borrow_mut(|known| known[key] = Some(table));
    table
}

/// Each move gets the part of its regret. When no move has a regret, each allowed move gets the same part.
fn share(all: &[f64; MOVES], can: &[bool; MOVES]) -> [f64; MOVES] {
    let (mut total, mut free) = (0.0, 0.0);
    for i in 0..MOVES {
        total += all[i];
        free += if can[i] { 1.0 } else { 0.0 };
    }
    std::array::from_fn(|i| {
        if total > 0.0 {
            all[i] / total
        } else if can[i] {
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

/// What an exchange costs a fighter, in force. A wound weighs a little more, because the fighter can give up after it.
fn loses(setup: &Setup, result: &Result, surge: bool, turns: f64) -> f64 {
    let n = &setup.n;
    let wound = (if result.heavy {
        n.heavy + n.deep * (n.force - n.heavy)
    } else {
        n.light
    }) + n.worse;
    result.hurt.unwrap_or(0.0) * turns * wound
        + (if result.pushed {
            n.tired_by_a_parry
        } else {
            0.0
        })
        + (if surge {
            rules::tired_by_a_surge(setup, n.strength)
        } else {
            0.0
        })
}

/// The cells of one state: what each pair of moves costs now, and the place of the state after it.
struct Cells {
    now: [f64; ALL * ALL],
    next: [u32; ALL * ALL],
}

fn solve(setup: &Setup, living: [bool; 2], great: [bool; 2], levels: [usize; 2]) -> Table {
    let n = &setup.n;
    let counts = n.counts as usize;
    let most = living.map(|one| if one { counts } else { 0 });
    let ages = living.map(|one| if one { &[NEW, OLD][..] } else { &[NEW][..] });
    let [f, g] = std::array::from_fn(|i| {
        let level = &setup.levels[levels[i]];
        rules::late(setup, level.fails, level.training, great[i], n.force)
    });
    let turns: [f64; 2] = std::array::from_fn(|i| setup.levels[levels[i]].turns);
    let becomes = |side: usize, age: usize, fresh: bool| {
        if !living[side] || fresh {
            NEW
        } else if age == OLD {
            OLD
        } else {
            OLDER
        }
    };
    let (mut states, mut cells) = (Vec::new(), Vec::new());
    for between in 0..5u32 {
        let clashes: [(Result, Result, u32, f64); ALL * ALL] = std::array::from_fn(|cell| {
            let (one, two) = (&setup.moves[cell / ALL], &setup.moves[cell % ALL]);
            let first = rules::meets(setup, 0, one, between, -1, two);
            let second = rules::meets(setup, between, two, 0, -1, one);
            let next =
                (between + rules::moves_on(&second, two) + 5 - rules::moves_on(&first, one)) % 5;
            (
                first,
                second,
                next,
                loses(setup, &second, two.surge, turns[1])
                    - loses(setup, &first, one.surge, turns[0]),
            )
        });
        for mine in 0..=most[0] {
            for theirs in 0..=most[1] {
                for &age in ages[0] {
                    for &enemy_age in ages[1] {
                        let momentum = [mine as f64, theirs as f64];
                        let can = std::array::from_fn(|i| {
                            std::array::from_fn(|k| {
                                rules::may(setup, &setup.moves[k], living[i], momentum[i])
                            })
                        });
                        let mut state = Cells {
                            now: [0.0; ALL * ALL],
                            next: [0; ALL * ALL],
                        };
                        for (cell, (first, second, next, now)) in clashes.iter().enumerate() {
                            let (one, two) = (&setup.moves[cell / ALL], &setup.moves[cell % ALL]);
                            let then = becomes(0, age, rules::is_new(setup, first.reaches, one.to));
                            let enemy_then =
                                becomes(1, enemy_age, rules::is_new(setup, second.reaches, two.to));
                            let tires = n.tired_by_staying
                                * (f64::from(u8::from(enemy_then == OLD))
                                    - f64::from(u8::from(then == OLD)));
                            state.now[cell] = now + tires;
                            state.next[cell] = index(
                                setup,
                                *next as usize,
                                rules::counted(setup, momentum[0], one, first, most[0] as f64)
                                    as usize,
                                rules::counted(setup, momentum[1], two, second, most[1] as f64)
                                    as usize,
                                then,
                                enemy_then,
                            ) as u32;
                        }
                        let at =
                            index(setup, between as usize, mine, theirs, age, enemy_age) as u32;
                        states.push(State {
                            at,
                            can,
                            pays: [[0.0; MOVES]; MOVES],
                            often: [[0.0; MOVES]; 2],
                        });
                        cells.push(state);
                    }
                }
            }
        }
    }
    let length = index(setup, 5, 0, 0, NEW, NEW);
    rounds(setup, &mut states, &cells, length, f, g);
    let mut places = vec![0; length];
    for (place, state) in states.iter().enumerate() {
        places[state.at as usize] = place as u32;
    }
    states.shrink_to_fit();
    Table { states, places }
}

/// Runs the rounds. `f` and `g` are how often a move of each side fails. It leaves `pays` of the last round and `often` in each state.
fn rounds(setup: &Setup, states: &mut [State], cells: &[Cells], length: usize, f: f64, g: f64) {
    let n = &setup.n;
    let mut worth = vec![0.0; length];
    let mut regrets = vec![[[0.0; MOVES]; 2]; states.len()];
    let mut sums = vec![[[0.0; MOVES]; 2]; states.len()];
    let mut values = vec![0.0; states.len()];
    for round in 1..=n.rounds as u32 {
        let weight = f64::from(round);
        for s in 0..states.len() {
            let (cells, regrets, sums) = (&cells[s], &mut regrets[s], &mut sums[s]);
            let State { can, pays, .. } = &mut states[s];
            let sure: [f64; ALL * ALL] = std::array::from_fn(|cell| {
                cells.now[cell] + n.later * worth[cells.next[cell] as usize]
            });
            for a in 0..MOVES {
                for b in 0..MOVES {
                    pays[a][b] = (1.0 - f)
                        * ((1.0 - g) * sure[a * ALL + b] + g * sure[a * ALL + MOVES])
                        + f * ((1.0 - g) * sure[MOVES * ALL + b] + g * sure[MOVES * ALL + MOVES]);
                }
            }
            for _ in 0..n.tries as u32 {
                let (mine, theirs) = (share(&regrets[0], &can[0]), share(&regrets[1], &can[1]));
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
                    if can[0][k] {
                        regrets[0][k] = above_zero(regrets[0][k] + rows[k] - value);
                    }
                    if can[1][k] {
                        regrets[1][k] = above_zero(regrets[1][k] - columns[k] + value);
                    }
                    sums[0][k] += weight * mine[k];
                    sums[1][k] += weight * theirs[k];
                }
                values[s] = value;
            }
        }
        // The worth changes only after all states of a round are done.
        for (state, &value) in states.iter().zip(&values) {
            worth[state.at as usize] = value;
        }
        let between = |one: f64, two: f64| one + (two - one) / n.too_long;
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
    for (state, sums) in states.iter_mut().zip(&sums) {
        state.often = std::array::from_fn(|side| share(&sums[side], &state.can[side]));
    }
}
