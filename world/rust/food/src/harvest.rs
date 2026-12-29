//! The harvest rules of world/scripts/food/harvest.mjs.

pub struct Numbers {
    pub with: f64,
    pub without: f64,
    pub most_hands: f64,
    pub war: f64,
}

pub struct GrainInput {
    pub fields: f64,
    pub stones: f64,
    pub hands: f64,
    pub war: bool,
}

/// The part of a normal harvest that tired soil gives. "stones" is the part of its need that it gets.
pub fn soil(stones: f64, n: &Numbers) -> f64 {
    if stones.is_nan() {
        return f64::NAN;
    }
    (n.without + (n.with - n.without) * stones.min(1.0)) / n.with
}

/// hands: the people of today for each person of the first day. More people break new ground, but slowly.
/// Rule: food 2.
pub fn grain(input: GrainInput, sky: f64, n: &Numbers) -> f64 {
    if input.fields.is_nan() || input.stones.is_nan() || input.hands.is_nan() || sky.is_nan() {
        return f64::NAN;
    }
    input.fields
        * soil(input.stones, n)
        * sky
        * input.hands.min(n.most_hands)
        * if input.war { 1.0 - n.war } else { 1.0 }
}
