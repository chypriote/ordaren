//! The village rules of world/scripts/food/village.mjs: constants and the reserve calculation.

// What a person eats in a day, in kg of grain: 280 kg in a year.
pub const FOOD: f64 = 0.7;
pub const DAYS: f64 = 400.0;
pub const EATS: f64 = FOOD * DAYS / 1000.0;

// What a person who pulls a cart eats in a day, in kg of grain.
pub const PULLER_EATS: f64 = 0.8;
pub const LOAD: f64 = 250.0;

// Births and deaths for 1,000 people in a year, without hunger, war or a great sickness.
pub const BIRTHS: f64 = 37.0;
pub const DEATHS: f64 = 36.0;

// Of each 10 of 100 food that is missing in a year, this part of the people dies, and this part leaves.
pub const DIE: f64 = 0.1;
pub const LEAVE: f64 = 0.3;

// Of the people who leave because of hunger, this part becomes bandits.
pub const BANDITS: f64 = 0.05;

// The first 10 years are mild.
pub const CALM_YEARS: f64 = 10.0;

/// A store right after a harvest. Who lives from fields eats a part of it until the next harvest, 200 days later. The rest is a reserve.
/// Fish and carts come all the time. "fields" is the part of the food that comes from fields.
pub fn reserve(days: f64, people: f64, fields: f64) -> f64 {
    (days - DAYS / 2.0 * fields.min(1.0)).max(0.0) / DAYS * people * EATS
}
