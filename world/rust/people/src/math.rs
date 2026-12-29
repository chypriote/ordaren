//! The numbers that must be the same as in JavaScript: the scales of shared/scales.mjs, and Math.round.

use crate::js;

/// The same as `+number.toFixed(5)`: the nearest step of 0.00001, and an exact half goes up.
fn five_digits(number: f64) -> f64 {
    let bits = number.to_bits();
    let exponent = ((bits >> 52) & 0x7ff) as i32;
    if number < 0.0 || exponent == 0 || exponent >= 1075 {
        return number;
    }
    // number = mantissa / 2^below, so number * 100000 is exact in 128 bits.
    let mantissa = u128::from((bits & 0xf_ffff_ffff_ffff) | (1 << 52));
    let below = (1075 - exponent) as u32;
    if below >= 100 {
        return 0.0;
    }
    let steps = (mantissa * 100_000 + (1u128 << (below - 1))) >> below;
    steps as f64 / 100_000.0
}

/// From 0 to 1: small well below the middle, a half at the middle, and nearly 1 well above it.
pub fn more(what: f64, middle: f64, steep: f64) -> f64 {
    if what > 0.0 { five_digits(1.0 / (1.0 + js::pow(middle / what, steep))) } else { 0.0 }
}

/// The other way around.
pub fn less(what: f64, middle: f64, steep: f64) -> f64 {
    five_digits(1.0 - more(what, middle, steep))
}

/// Math.round of JavaScript: a half goes up.
pub fn round(number: f64) -> f64 {
    let below = number.floor();
    if number - below >= 0.5 { below + 1.0 } else { below }
}
