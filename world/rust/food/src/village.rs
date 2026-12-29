//! The village rules of world/scripts/food/village.mjs: the reserve calculation.

pub const DAYS: f64 = 400.0;
pub const EATS: f64 = 0.7 * DAYS / 1000.0;

/// A store right after a harvest. Who lives from fields eats a part of it until the next harvest, 200 days later. The rest is a reserve.
/// Fish and carts come all the time. "fields" is the part of the food that comes from fields.
pub fn reserve(days: f64, people: f64, fields: f64) -> f64 {
    if days.is_nan() || people.is_nan() || fields.is_nan() {
        return f64::NAN;
    }
    (days - DAYS / 2.0 * fields.min(1.0)).max(0.0) / DAYS * people * EATS
}
