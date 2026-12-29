//! The mines rules of world/scripts/food/mines.mjs.

// The people in the crevices: 5,000 Sorenai slaves, 2,300 free miners in 120 camps, and 700 war prisoners and criminals.
const WORKERS: f64 = 8000.0;
const FREE_MINERS: f64 = 2300.0;
const PRISONERS: f64 = 700.0;
const SORENAI: f64 = WORKERS - FREE_MINERS - PRISONERS;

// Years that a Sorenai slave lives in the crevices, and a prisoner in the mines.
const LIVES: f64 = 15.0;
const PRISONER_LIVES: f64 = 10.0;

// Colored stones that one worker finds in a year.
const FINDS: f64 = 6.25;

// Sorenai caught in the first year, by 30 hunts with 25 hunters.
pub const CAUGHT: f64 = 300.0;
const FEWER_CAUGHT: f64 = 1.0 - 0.03;

// Prisoners and criminals that go to slave caravans in a normal year.
const SOLD: f64 = 70.0;
const MORE_SOLD: f64 = 1.09;

// The miners go deeper, and the easy stones become less.
const HARDER: f64 = 1.0 - 0.005;

// The lords do not sell more and more people for ever.
const MOST_SOLD: f64 = 4.0 * SOLD;

pub struct Mines {
    pub sorenai: f64,
    pub prisoners: f64,
    pub caught: f64,
    pub sold: f64,
    pub easy: f64,
}

pub fn first_mines() -> Mines {
    Mines {
        sorenai: SORENAI,
        prisoners: PRISONERS,
        caught: CAUGHT,
        sold: SOLD,
        easy: 1.0,
    }
}

/// One year later. Free miners take the empty places, so the number of workers stays the same.
/// Rule: food 3.
pub fn dig(mines: Mines) -> Mines {
    Mines {
        sorenai: mines.sorenai * (1.0 - 1.0 / LIVES) + mines.caught,
        prisoners: mines.prisoners * (1.0 - 1.0 / PRISONER_LIVES) + mines.sold,
        caught: mines.caught * FEWER_CAUGHT,
        sold: (mines.sold * MORE_SOLD).min(MOST_SOLD),
        easy: mines.easy * HARDER,
    }
}

pub fn stones(mines: &Mines) -> f64 {
    WORKERS * FINDS * mines.easy
}

/// Only the Sorenai see the strong stones well. A strong stone does the work of several weak ones, so without them a field needs more.
pub fn need(mines: &Mines) -> f64 {
    1.0 + 0.70 * (1.0 - mines.sorenai / SORENAI).max(0.0)
}
