//! The harvest rules of world/scripts/food/harvest.mjs.

use crate::chance::Chance;

// Of 100 harvests in one region, so many are good (20 of 100 more grain), bad (30 of 100 less, in the first 10 years 15) or very bad
// (60 of 100 less, never in the first 10 years).
pub const GOOD: f64 = 0.20;
pub const BAD: f64 = 0.12;
pub const VERY_BAD: f64 = 0.005;

// Kg of grain from a hectare in Varagne at each harvest, with enough stones and without.
pub const WITH: f64 = 750.0;
pub const WITHOUT: f64 = 400.0;

// The part of the harvest that a war takes, in the villages that it touches.
pub const WAR: f64 = 0.25;

pub struct GrainInput {
    pub fields: f64,
    pub stones: f64,
    pub hands: f64,
    pub war: bool,
}

/// The part of a normal harvest that tired soil gives. "stones" is the part of its need that it gets.
pub fn soil(stones: f64) -> f64 {
    (WITHOUT + (WITH - WITHOUT) * stones.min(1.0)) / WITH
}

/// hands: the people of today for each person of the first day. More people break new ground, but slowly.
/// Rule: food 2.
pub fn grain(input: GrainInput, sky: f64) -> f64 {
    input.fields
        * soil(input.stones)
        * sky
        * input.hands.min(1.12)
        * if input.war { 1.0 - WAR } else { 1.0 }
}

/// 1 is a normal harvest. The first 10 years are mild.
/// Rule: food 1.
pub fn weather(year: f64, luck: &mut Chance) -> f64 {
    let calm = year <= crate::village::CALM_YEARS;
    if !calm && luck.happens(VERY_BAD) {
        return 0.4;
    }
    if luck.happens(BAD) {
        return if calm { 0.85 } else { 0.7 };
    }
    if luck.happens(GOOD) {
        return 1.2;
    }
    1.0
}
