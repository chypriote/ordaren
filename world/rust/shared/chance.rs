//! The same chance as world/scripts/shared/chance.mjs, for world/rust/duel and world/rust/people. JavaScript gives the seed.
//! The duels do not use all of it.

pub struct Chance(pub u32);

impl Chance {
    pub fn next(&mut self) -> f64 {
        self.0 = self.0.wrapping_add(0x6d2b79f5);
        let state = self.0;
        let mut mixed = (state ^ (state >> 15)).wrapping_mul(state | 1);
        mixed ^= mixed.wrapping_add((mixed ^ (mixed >> 7)).wrapping_mul(mixed | 61));
        f64::from(mixed ^ (mixed >> 14)) / 4294967296.0
    }

    /// True in this part of the cases. It takes a number also when the part is 0.
    pub fn happens(&mut self, part: f64) -> bool {
        self.next() < part
    }

    /// The place of one of the weights. The ones with more weight come more often.
    pub fn pick(&mut self, weights: &[f64]) -> usize {
        let mut left = self.next() * weights.iter().fold(0.0, |all, &weight| all + weight);
        for (place, &weight) in weights.iter().enumerate() {
            left -= weight;
            if left < 0.0 {
                return place;
            }
        }
        weights.len() - 1
    }

    /// A number between the two. Numbers near the middle come more often.
    #[allow(dead_code)]
    pub fn near(&mut self, low: f64, high: f64) -> f64 {
        low + (high - low) * (self.next() + self.next() + self.next()) / 3.0
    }
}

/// The seed of the own rolls of a subject, from a seed and some names, as `at` of chance.mjs.
#[allow(dead_code)]
pub fn at(seed: u32, names: &[&str]) -> u32 {
    let mix = |number: u32| {
        let mixed = (number ^ (number >> 16)).wrapping_mul(0x85ebca6b);
        let mixed = (mixed ^ (mixed >> 13)).wrapping_mul(0xc2b2ae35);
        mixed ^ (mixed >> 16)
    };
    let mut mixed = mix(seed ^ 0x811c9dc5);
    for (i, name) in names.iter().enumerate() {
        let slash = if i > 0 { "/" } else { "" };
        for letter in slash.chars().chain(name.chars()) {
            mixed = (mixed ^ u32::from(letter)).wrapping_mul(0x01000193);
        }
    }
    mix(mixed)
}
