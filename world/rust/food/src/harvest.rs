//! The harvest rules of world/scripts/food/harvest.mjs.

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
    if stones.is_nan() {
        return f64::NAN;
    }
    (WITHOUT + (WITH - WITHOUT) * stones.min(1.0)) / WITH
}

/// hands: the people of today for each person of the first day. More people break new ground, but slowly.
/// Rule: food 2.
pub fn grain(input: GrainInput, sky: f64) -> f64 {
    if input.fields.is_nan() || input.stones.is_nan() || input.hands.is_nan() || sky.is_nan() {
        return f64::NAN;
    }
    input.fields
        * soil(input.stones)
        * sky
        * input.hands.min(1.12)
        * if input.war { 1.0 - WAR } else { 1.0 }
}
