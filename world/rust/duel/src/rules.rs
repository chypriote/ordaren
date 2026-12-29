//! The dueling rules of wiki/pages/rules-of-an-exchange.md, one function for each.

use crate::setup::Setup;

/// The moves that a fighter can take. The move after the last one is "nothing", for a move that fails.
pub const MOVES: usize = 8;
pub const NOTHING_MOVE: usize = MOVES;

// The kinds of moves, in the order of KINDS in duel.mjs.
pub const QUICK: i32 = 0;
pub const STRONG: i32 = 1;
pub const PARRY: i32 = 2;
pub const STEP: i32 = 3;
pub const NOTHING: i32 = 4;

#[derive(Clone, Copy)]
pub struct Move {
    pub kind: i32,
    pub surge: bool,
    pub costs: f64,
    /// How far the stance goes on in the circle.
    pub to: u32,
    /// How often a quick blow, a strong blow and a surge catch this step.
    pub caught: [f64; 3],
}

#[derive(Clone, Copy, Default)]
pub struct Result {
    pub reaches: bool,
    pub answers: bool,
    pub struck: bool,
    pub heavy: bool,
    pub pushed: bool,
    /// How often the blow of the enemy hurts. None when the rule does not say it.
    pub hurt: Option<f64>,
}

fn beats(one: u32, two: u32) -> bool {
    (one + 2) % 5 == two
}

fn feeds(one: u32, two: u32) -> bool {
    (one + 1) % 5 == two
}

/// What one move does against another one.
pub fn meets(
    setup: &Setup,
    stance: u32,
    mine: &Move,
    enemy_stance: u32,
    enemy_own: i32,
    comes: &Move,
) -> Result {
    let n = &setup.n;
    let (wins, loses) = (beats(stance, enemy_stance), beats(enemy_stance, stance));
    let none = Result::default();
    let hurt = |hurt: f64| Result {
        hurt: Some(hurt),
        ..Result::default()
    };
    let heavy = |hurt: f64| Result {
        hurt: Some(hurt),
        heavy: true,
        ..Result::default()
    };
    let reaches = Result {
        reaches: true,
        ..none
    };
    let struck = comes.surge;
    let broken = Result {
        struck,
        ..heavy(if comes.surge {
            n.surge_breaks
        } else {
            n.breaks_stance
        })
    };
    let result = match (mine.kind, comes.kind) {
        (QUICK, QUICK) => hurt(n.both_quick),
        (QUICK, STRONG) => {
            if loses {
                broken
            } else if comes.surge {
                heavy(n.breaks_out * n.surge_parry)
            } else {
                none
            }
        }
        (QUICK, PARRY) => hurt(n.answer),
        (STRONG, QUICK) => {
            if wins {
                Result {
                    reaches: true,
                    ..hurt(n.both_quick)
                }
            } else {
                hurt(n.answer)
            }
        }
        (STRONG, STRONG) => {
            if loses {
                broken
            } else {
                Result {
                    reaches: true,
                    ..heavy(
                        (if comes.surge {
                            n.surge_strong
                        } else {
                            n.both_strong
                        }) * (if wins { n.from_the_better_stance } else { 1.0 }),
                    )
                }
            }
        }
        // A surge for defense stops every normal blow, and every surge that does not beat it. When it stops a surge, it answers.
        (STRONG, PARRY) => {
            if comes.surge && !(mine.surge && wins) {
                heavy(if mine.surge { n.surge_answer } else { 0.0 })
            } else if feeds(stance, enemy_stance) && !mine.surge {
                hurt(n.answer)
            } else {
                reaches
            }
        }
        (PARRY, QUICK) => Result {
            answers: true,
            ..none
        },
        (PARRY, STRONG) => {
            if mine.surge {
                if loses && comes.surge {
                    broken
                } else {
                    Result {
                        answers: feeds(enemy_stance, stance),
                        ..none
                    }
                }
            } else if comes.surge {
                Result {
                    struck,
                    ..heavy(n.surge_parry)
                }
            } else if loses {
                broken
            } else if feeds(enemy_stance, stance) {
                Result {
                    answers: true,
                    ..none
                }
            } else {
                Result {
                    pushed: true,
                    ..none
                }
            }
        }
        (NOTHING, QUICK) => hurt(n.failed),
        (NOTHING, STRONG) => Result {
            struck,
            ..heavy(if comes.surge { n.surge_parry } else { n.failed })
        },
        (STRONG, NOTHING) | (STRONG, STEP) => reaches,
        (STEP, QUICK) => hurt(mine.caught[0]),
        (STEP, STRONG) => heavy(if comes.surge {
            mine.caught[2]
        } else {
            mine.caught[1]
        }),
        _ => none,
    };
    match result.hurt {
        Some(value) if value != 0.0 && comes.surge && enemy_own == enemy_stance as i32 => Result {
            hurt: Some(value * n.own_stance),
            ..result
        },
        _ => result,
    }
}

/// Only in the stance of metal, a quick blow and a parry give no sign.
pub fn hides(setup: &Setup, stance: u32, kind: i32, surge: bool) -> bool {
    !surge && f64::from(stance) == setup.n.metal && (kind == QUICK || kind == PARRY)
}

pub fn price(setup: &Setup, done: &Move) -> f64 {
    if !done.surge {
        done.costs
    } else if done.kind == PARRY {
        setup.n.defense_costs
    } else {
        setup.n.surge_costs
    }
}

/// A surge needs a living sword and enough momentum.
pub fn may(setup: &Setup, next: &Move, living: bool, momentum: f64) -> bool {
    !next.surge || (living && momentum >= price(setup, next))
}

/// The momentum after one exchange. A move is paid first, then the fighter gains 1, and a surge of the enemy takes 1.
pub fn counted(setup: &Setup, momentum: f64, done: &Move, result: &Result, most: f64) -> f64 {
    let gains = if result.reaches || result.answers {
        1.0
    } else {
        0.0
    };
    let takes = if result.struck { 1.0 } else { 0.0 };
    (((momentum - price(setup, done)).max(0.0) + gains).min(most) - takes).max(0.0)
}

pub fn moves_on(result: &Result, done: &Move) -> u32 {
    if result.reaches { 1 } else { done.to }
}

/// Only a strong blow that moves on and a clean step make the stance new.
pub fn is_new(setup: &Setup, reaches: bool, to: u32) -> bool {
    reaches || f64::from(to) == setup.n.clean_to
}

pub fn breaks_in(kind: i32, comes_kind: i32, comes_surge: bool) -> bool {
    (kind == STRONG || kind == PARRY) && (comes_kind == STRONG || (comes_surge && kind == STRONG))
}

pub fn weaker(one: f64, two: f64) -> Option<usize> {
    if one == two {
        None
    } else {
        Some(if one < two { 0 } else { 1 })
    }
}

pub fn late(setup: &Setup, fails: f64, training: f64, great: bool, force: f64) -> f64 {
    let n = &setup.n;
    fails
        * (if great {
            1.0
        } else {
            1.0 + n.heavy_sword * (1.0 - training / 100.0)
        })
        + n.tired_body * (n.tired_body_below - force).max(0.0)
}

pub fn reads(setup: &Setup, cleverness: f64, training: f64) -> f64 {
    setup.n.reads * cleverness * (setup.n.reads_untrained + training / 100.0)
}

pub fn wants_to_stop(setup: &Setup, force: f64, courage: f64) -> f64 {
    let n = &setup.n;
    n.stops * (n.force - force) * (n.stops_courage - courage) / n.stops_part
}

pub fn tired_by_a_surge(setup: &Setup, strength: f64) -> f64 {
    (setup.n.surge_tires_below - strength) / setup.n.surge_tires_part
}
