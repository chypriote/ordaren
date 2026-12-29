//! The exchanges of one duel. JavaScript gives the fighters and writes the story from the numbers that come back.

use crate::chance::Chance;
use crate::rules::{self, MOVES, Move, NOTHING_MOVE, Result, STRONG};
use crate::setup::{LEVELS, Setup, setup};
use crate::table::{self, NEW, OLD, State};
use crate::{read, write};

#[link(wasm_import_module = "duel")]
unsafe extern "C" {
    /// The move of a fighter with a habit, as its place in the list of moves. JavaScript reads both sides from the board. -1 when the habit fails.
    fn habit(side: u32) -> i32;
    /// JavaScript reads one exchange from the board, when somebody watches.
    fn seen();
}

/// The numbers of one fighter that JavaScript writes on the board.
const FIGHTER: usize = 10;

const NOT_WOUNDED: u8 = 0;
const WOUNDED: u8 = 1;
const LAST: u8 = 2;

struct Fighter {
    strength: f64,
    courage: f64,
    cleverness: f64,
    training: f64,
    /// The element of a living sword, or -1.
    own: i32,
    great: bool,
    court: bool,
    habit: bool,
    fails: f64,
    turns: f64,
    living: bool,
    stance: u32,
    stays: u32,
    momentum: f64,
    force: f64,
    wounds: u32,
    broken: bool,
}

/// What one fighter plans, and the best answer when the fighter sees what comes.
struct Mind {
    state: &'static State,
    side: usize,
    turned: bool,
    brave: f64,
}

impl Mind {
    fn free(&self) -> impl Iterator<Item = usize> {
        (0..MOVES).filter(|&i| self.state.can[self.side][i])
    }

    fn plan(&self, setup: &Setup, luck: &mut Chance) -> usize {
        let (mut free, mut weights, mut count) = ([0; MOVES], [0.0; MOVES], 0);
        for i in self.free() {
            free[count] = i;
            weights[count] = self.state.often[self.side][i]
                * (if setup.moves[i].kind == STRONG {
                    self.brave
                } else {
                    1.0
                });
            count += 1;
        }
        free[luck.pick(&weights[..count])]
    }

    fn answer(&self, comes: usize) -> usize {
        let value = |i: usize| {
            if self.turned {
                -self.state.pays[comes][i]
            } else {
                self.state.pays[i][comes]
            }
        };
        self.free()
            .reduce(|best, i| if value(i) > value(best) { i } else { best })
            .expect("a fighter has a free move")
    }
}

/// The place of the level of training that is closest.
fn level(setup: &Setup, training: f64) -> usize {
    (1..LEVELS).fold(0, |best, i| {
        if (setup.levels[i].training - training).abs()
            < (setup.levels[best].training - training).abs()
        {
            i
        } else {
            best
        }
    })
}

fn thinks(setup: &Setup, me: &Fighter, enemy: &Fighter) -> Mind {
    let n = &setup.n;
    let levels = [level(setup, me.training), level(setup, enemy.training)];
    // Two fighters who meet the other way around think the same.
    let turned = if me.living == enemy.living {
        setup.levels[levels[0]].training < setup.levels[levels[1]].training
    } else {
        enemy.living
    };
    let (one, two) = if turned { (enemy, me) } else { (me, enemy) };
    let levels = if turned {
        [levels[1], levels[0]]
    } else {
        levels
    };
    let [mine, theirs] = [one, two].map(|who| {
        if who.living {
            n.counts.min(who.momentum) as usize
        } else {
            0
        }
    });
    let [age, enemy_age] = [one, two].map(|who| {
        if who.living && f64::from(who.stays) >= n.too_long {
            OLD
        } else {
            NEW
        }
    });
    let known = table::known([one.living, two.living], [one.great, two.great], levels);
    let between = ((two.stance + 5 - one.stance) % 5) as usize;
    Mind {
        state: known.at(table::index(setup, between, mine, theirs, age, enemy_age)),
        side: usize::from(turned),
        turned,
        brave: (me.courage + n.brave_more) / n.brave_part,
    }
}

/// Writes both sides on the board, for a habit.
fn show(sides: &[Fighter; 2]) {
    for (i, side) in sides.iter().enumerate() {
        let state = [side.stance, side.stays, side.wounds].map(f64::from);
        write(
            6 * i,
            &[
                state[0],
                state[1],
                state[2],
                side.momentum,
                side.force,
                f64::from(u8::from(side.broken)),
            ],
        );
    }
}

fn pick_weaker(sides: &[Fighter; 2], luck: &mut Chance) -> usize {
    rules::weaker(sides[0].force, sides[1].force).unwrap_or_else(|| luck.pick(&[1.0, 1.0]))
}

/// Plays one duel. Before it, JavaScript writes both fighters on the board. It gives back the side that loses, or -1 when a habit fails,
/// and it writes on the board: if the loser dies, the count of exchanges, the wounds of the winner, the side and the stance of the last surge
/// that wounded, and the side whose sword broke. A side that is not there is -1.
#[unsafe(no_mangle)]
pub extern "C" fn duel(seed: u32, to_the_death: bool, watched: bool) -> i32 {
    let setup = setup();
    let n = &setup.n;
    let mut luck = Chance(seed);
    let given: [[f64; FIGHTER]; 2] = [read(0), read(FIGHTER)];
    let mut sides = given.map(
        |[
            strength,
            courage,
            cleverness,
            training,
            own,
            great,
            court,
            habit,
            fails,
            turns,
        ]| {
            let own = own as i32;
            let living = own >= 0;
            // A fighter without a living sword begins in any stance.
            let stance = if living {
                own as u32
            } else {
                luck.pick(&[1.0; 5]) as u32
            };
            Fighter {
                strength,
                courage,
                cleverness,
                training,
                own,
                great: great != 0.0,
                court: court != 0.0,
                habit: habit != 0.0,
                fails,
                turns,
                living,
                stance,
                stays: 0,
                momentum: 0.0,
                force: n.force,
                wounds: 0,
                broken: false,
            }
        },
    );
    let (mut surge, mut broke_side) = ((-1.0, 0.0), -1.0);
    let mut blows = 0u32;
    let (loser, dies) = loop {
        blows += 1;
        let minds: [Mind; 2] = std::array::from_fn(|i| thinks(setup, &sides[i], &sides[1 - i]));
        let mut planned = [0; 2];
        for i in 0..2 {
            planned[i] = if sides[i].habit {
                show(&sides);
                // SAFETY: JavaScript gives this function when it starts the module.
                match usize::try_from(unsafe { habit(i as u32) }) {
                    Ok(place) => place,
                    Err(_) => return -1,
                }
            } else {
                minds[i].plan(setup, &mut luck)
            };
        }
        let moves: [usize; 2] = std::array::from_fn(|i| {
            let side = &sides[i];
            let comes = planned[1 - i];
            if luck.happens(rules::late(
                setup,
                side.fails,
                side.training,
                side.great,
                side.force,
            )) {
                NOTHING_MOVE
            } else if !side.habit
                && !rules::hides(
                    setup,
                    sides[1 - i].stance,
                    setup.moves[comes].kind,
                    setup.moves[comes].surge,
                )
                && luck.happens(rules::reads(setup, side.cleverness, side.training))
            {
                minds[i].answer(comes)
            } else {
                planned[i]
            }
        });
        let done: [&Move; 2] = moves.map(|place| &setup.moves[place]);
        let results: [Result; 2] = std::array::from_fn(|i| {
            let (side, enemy) = (&sides[i], &sides[1 - i]);
            rules::meets(
                setup,
                side.stance,
                done[i],
                enemy.stance,
                enemy.own,
                done[1 - i],
            )
        });
        let mut hits = [NOT_WOUNDED; 2];
        for i in 0..2 {
            let (enemy_strength, enemy_stance) = (sides[1 - i].strength, sides[1 - i].stance);
            let side = &mut sides[i];
            let (comes, result) = (done[1 - i], results[i]);
            if done[i].surge && luck.happens(rules::tired_by_a_surge(setup, side.strength)) {
                side.force -= 1.0;
            }
            if side.living {
                side.momentum =
                    rules::counted(setup, side.momentum, done[i], &result, n.most_momentum);
            }
            if result.pushed && luck.happens(n.tired_by_a_parry * enemy_strength / side.strength) {
                side.force -= 1.0;
            }
            if !luck.happens(
                result.hurt.unwrap_or(0.0)
                    * (if side.court { n.less_armor } else { 1.0 })
                    * side.turns,
            ) {
                continue;
            }
            side.wounds += 1;
            side.force -= if !result.heavy {
                n.light
            } else if luck.happens(n.deep) {
                n.force
            } else {
                n.heavy
            };
            if comes.surge && comes.kind == STRONG {
                surge = ((1 - i) as f64, f64::from(enemy_stance));
            }
            // Arms that tire after this do not kill.
            hits[i] = if result.heavy && side.force <= 0.0 {
                LAST
            } else {
                WOUNDED
            };
        }
        if watched {
            write(
                0,
                &[
                    f64::from(sides[0].stance),
                    f64::from(sides[1].stance),
                    moves[0] as f64,
                    moves[1] as f64,
                    f64::from(hits[0]),
                    f64::from(hits[1]),
                ],
            );
            // SAFETY: JavaScript gives this function when it starts the module.
            unsafe { seen() };
        }
        let broke = (0..2).find(|&i| {
            !sides[i].great
                && !sides[i].broken
                && sides[1 - i].great
                && rules::breaks_in(done[i].kind, done[1 - i].kind, done[1 - i].surge)
                && luck.happens(n.breaks)
        });
        for i in 0..2 {
            let side = &mut sides[i];
            side.stays = if rules::is_new(setup, results[i].reaches, done[i].to) {
                0
            } else {
                side.stays + 1
            };
            side.stance = (side.stance + rules::moves_on(&results[i], done[i])) % 5;
            if side.living && f64::from(side.stays) > n.too_long && luck.happens(n.tired_by_staying)
            {
                side.force -= 1.0;
            }
        }
        if sides.iter().any(|side| side.force <= 0.0) {
            let loser = pick_weaker(&sides, &mut luck);
            break (loser, hits[loser] == LAST && luck.happens(n.dies));
        }
        if let Some(i) = broke {
            broke_side = i as f64;
            if !luck.happens(n.fights_on_without) {
                break (i, false);
            }
            sides[i].broken = true;
            sides[i].force = (sides[i].force / n.broken_keeps).ceil();
        }
        let stops: [bool; 2] = std::array::from_fn(|i| {
            hits[i] != NOT_WOUNDED
                && luck.happens(rules::wants_to_stop(
                    setup,
                    sides[i].force,
                    sides[i].courage,
                ))
        });
        if (stops[0] || stops[1]) && !to_the_death {
            let loser = if stops[0] && stops[1] {
                pick_weaker(&sides, &mut luck)
            } else {
                usize::from(stops[1])
            };
            break (loser, false);
        }
    };
    let wounds = f64::from(sides[1 - loser].wounds);
    write(
        0,
        &[
            f64::from(u8::from(dies)),
            f64::from(blows),
            wounds,
            surge.0,
            surge.1,
            broke_side,
        ],
    );
    loser as i32
}
