//! The mines rules of world/scripts/food/mines.mjs.

// The people in the crevices: 5,000 Sorenai slaves, 2,300 free miners in 120 camps, and 700 war prisoners and criminals.
const WORKERS: f64 = 8000.0;

// Years that a Sorenai slave lives in the crevices, and a prisoner in the mines.
const LIVES: f64 = 15.0;
const PRISONER_LIVES: f64 = 10.0;

// Colored stones that one worker finds in a year.
const FINDS: f64 = 6.25;

// Prisoners and criminals that go to slave caravans in a normal year.
const MORE_SOLD: f64 = 1.09;

// The miners go deeper, and the easy stones become less.
const HARDER: f64 = 1.0 - 0.005;

// The lords do not sell more and more people for ever.
const MOST_SOLD: f64 = 4.0 * 70.0;

pub struct Mines {
    pub sorenai: f64,
    pub prisoners: f64,
    pub caught: f64,
    pub sold: f64,
    pub easy: f64,
}

/// One year later. Free miners take the empty places, so the number of workers stays the same.
/// Rule: food 3.
pub fn dig(mines: Mines) -> Mines {
    Mines {
        sorenai: mines.sorenai * (1.0 - 1.0 / LIVES) + mines.caught,
        prisoners: mines.prisoners * (1.0 - 1.0 / PRISONER_LIVES) + mines.sold,
        caught: mines.caught * (1.0 - 0.03),
        sold: (mines.sold * MORE_SOLD).min(MOST_SOLD),
        easy: mines.easy * HARDER,
    }
}

pub fn stones(mines: &Mines) -> f64 {
    WORKERS * FINDS * mines.easy
}

/// Only the Sorenai see the strong stones well. A strong stone does the work of several weak ones, so without them a field needs more.
pub fn need(mines: &Mines) -> f64 {
    1.0 + 0.70 * (1.0 - mines.sorenai / 5000.0).max(0.0)
}
