//! The village rules of world/scripts/food/village.mjs: the reserve calculation.

pub struct Numbers {
    pub days: f64,
    pub until_harvest: f64,
    pub eats: f64,
}

/// A store right after a harvest. Who lives from fields eats a part of it until the next harvest. The rest is a reserve.
/// Fish and carts come all the time. "fields" is the part of the food that comes from fields.
pub fn reserve(days: f64, people: f64, fields: f64, n: &Numbers) -> f64 {
    if days.is_nan() || people.is_nan() || fields.is_nan() {
        return f64::NAN;
    }
    (days - n.until_harvest * fields.min(1.0)).max(0.0) / n.days * people * n.eats
}
