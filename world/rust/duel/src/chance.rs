//! The same chance as world/scripts/shared/chance.mjs, for the rolls of one duel. JavaScript gives the seed.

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
}
