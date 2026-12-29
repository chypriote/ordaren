//! The mines rules of world/scripts/food/mines.mjs, which gives the numbers.

pub struct Numbers {
    pub workers: f64,
    pub sorenai: f64,
    pub lives: f64,
    pub prisoner_lives: f64,
    pub finds: f64,
    pub fewer_caught: f64,
    pub more_sold: f64,
    pub most_sold: f64,
    pub harder: f64,
    pub more_need: f64,
}

pub struct Mines {
    pub sorenai: f64,
    pub prisoners: f64,
    pub caught: f64,
    pub sold: f64,
    pub easy: f64,
}

/// One year later. Free miners take the empty places, so the number of workers stays the same.
/// Rule: food 3.
pub fn dig(mines: Mines, n: &Numbers) -> Mines {
    Mines {
        sorenai: mines.sorenai * (1.0 - 1.0 / n.lives) + mines.caught,
        prisoners: mines.prisoners * (1.0 - 1.0 / n.prisoner_lives) + mines.sold,
        caught: mines.caught * n.fewer_caught,
        sold: (mines.sold * n.more_sold).min(n.most_sold),
        easy: mines.easy * n.harder,
    }
}

pub fn stones(easy: f64, n: &Numbers) -> f64 {
    n.workers * n.finds * easy
}

/// Only the Sorenai see the strong stones well. A strong stone does the work of several weak ones, so without them a field needs more.
pub fn need(sorenai: f64, n: &Numbers) -> f64 {
    1.0 + n.more_need * (1.0 - sorenai / n.sorenai).max(0.0)
}
