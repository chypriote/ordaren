//! The numbers of the rules. They stand in the JavaScript of each module, which gives them here one time, in this order.

use std::cell::RefCell;

use crate::words::Word;

macro_rules! group {
    ($name:ident { $($field:ident)* }) => {
        #[derive(Clone, Copy, Default)]
        pub struct $name { $(pub $field: f64),* }
        impl $name {
            fn read(values: &[f64]) -> Option<Self> {
                let mut left = values.iter().copied();
                let read = Self { $($field: left.next()?),* };
                left.next().is_none().then_some(read)
            }
        }
    };
}

group!(People { adult from_the_parents wants_more wants_more_steep is_false is_false_steep });
group!(Training { home school order court guard duel child stays knows_no_living_sword first_sword school_age adult pupil rules knight_training knight_cleverness knight_loyalty });
group!(Seats { weak_years want_to_lead close without_a_lord own_child claim_years flees_to ambitious steep_ambition clever steep_clever bids });
group!(Heart {
    loves young an_enemy near war_in_the_house a_large_quarrel sends_home no_child too_old friends loyal neighbors same_age no_quarrel many_friends
    promises child_from child_to breaks revenge brave forgets forgives good has_guards others_fight new_life
});
group!(Court {
    another_father comes_out murder an_enemy appears lost_years oldest is_true helps_from old cannot_think found_out gives_away loyal no_child_comes wants_a_lord
    together young go fights_well farthest_news breaks near_the_new_land
});
group!(Generations {
    first_marriage last_child keeps_love keeps_deal keeps_peace marries marries_again with_a_family far_for_a_wedding years_between too_old enemies birth dies_at_birth weak old hero_danger hero_sword hero_sword_until
});

#[derive(Clone, Copy)]
pub struct Rules {
    pub people: People,
    pub training: Training,
    pub seats: Seats,
    pub heart: Heart,
    pub court: Court,
    pub generations: Generations,
    /// The part who die at each age in whole years.
    pub danger: [f64; DANGERS],
    /// The jobs of the court, for an old ruler.
    pub jobs: [Word; 4],
}

pub const DANGERS: usize = 201;

impl Rules {
    fn none() -> Rules {
        Rules {
            people: Default::default(), training: Default::default(), seats: Default::default(), heart: Default::default(), court: Default::default(),
            generations: Default::default(), danger: [0.0; DANGERS], jobs: [0; 4],
        }
    }
}

thread_local! {
    static RULES: RefCell<Rules> = RefCell::new(Rules::none());
}

pub fn rules() -> Rules {
    RULES.with_borrow(|rules| *rules)
}

/// False when JavaScript gives another count of numbers than Rust reads.
pub fn keep(group: u32, values: &[f64]) -> bool {
    RULES.with_borrow_mut(|rules| {
        match group {
            0 => People::read(values).map(|read| rules.people = read),
            1 => Training::read(values).map(|read| rules.training = read),
            2 => Seats::read(values).map(|read| rules.seats = read),
            3 => Heart::read(values).map(|read| rules.heart = read),
            4 => values.split_at_checked(values.len().saturating_sub(4)).and_then(|(numbers, jobs)| {
                rules.jobs = std::array::from_fn(|i| jobs[i] as Word);
                Court::read(numbers).map(|read| rules.court = read)
            }),
            5 => values.split_at_checked(DANGERS).and_then(|(danger, numbers)| {
                rules.danger.copy_from_slice(danger);
                Generations::read(numbers).map(|read| rules.generations = read)
            }),
            _ => None,
        }
        .is_some()
    })
}
