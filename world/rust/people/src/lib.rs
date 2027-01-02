//! The larger rules of the people: the scripts in world/scripts/people. JavaScript keeps folk, writes it here for one call,
//! and gets each change back at once. The numbers of the rules come from JavaScript too, and it writes all text.
//! The result must be the same to the last bit for the same seed. So do not change the order of a sum or a product, do not use mul_add,
//! and do not change when a number is taken from the chance.

#[path = "../../shared/chance.rs"]
mod chance;
mod court;
mod events;
mod folk;
mod heart;
mod js;
mod math;
mod people;
mod rules;
mod seats;
mod training;
mod words;
mod year;

use std::cell::{Cell, RefCell};

use folk::{Folk, Luck, Read, Secret};
use people::New;
use words::{NO_FIELD, UNDEFINED};

thread_local! {
    /// The place where JavaScript writes the numbers of a call.
    static ROOM: RefCell<Vec<f64>> = const { RefCell::new(Vec::new()) };
    /// The state of the chance after the last call.
    static STATE: Cell<u32> = const { Cell::new(0) };
}

#[unsafe(no_mangle)]
pub extern "C" fn room(length: usize) -> *mut f64 {
    ROOM.with_borrow_mut(|room| {
        room.resize(length, 0.0);
        room.as_mut_ptr()
    })
}

/// Takes the numbers of one group of rules from the room. False when JavaScript gives another count than Rust reads.
#[unsafe(no_mangle)]
pub extern "C" fn rules(group: u32, length: usize) -> bool {
    ROOM.with_borrow(|room| rules::keep(group, &room[..length]))
}

#[unsafe(no_mangle)]
pub extern "C" fn state() -> u32 {
    STATE.get()
}

/// One call of a function of world/scripts/people. `what` is a place in OP of rust.mjs. Gives the place of the person that it makes.
#[unsafe(no_mangle)]
pub extern "C" fn play(what: u32, seed: u32, state: u32) -> usize {
    // The room is taken out, so that a call from JavaScript in the middle cannot change it.
    let numbers = ROOM.take();
    let mut read = Read::new(&numbers);
    let mut folk = Folk::read(&mut read);
    let mut luck = Luck::new(seed);
    luck.roll.0 = state;
    let mut made = 0;
    match what {
        0 => folk.a_year(&luck),
        1 => {
            let [home, people, group, family, faith, name, order, is, sword, job] = std::array::from_fn(|_| read.word());
            let (years, woman, fled) = (read.number(), read.word(), read.number());
            let stats = std::array::from_fn(|_| Some(read.number()).filter(|number| !number.is_nan()));
            let parents = (0..read.count()).map(|_| read.count()).collect();
            let woman = (woman != UNDEFINED && woman != NO_FIELD).then_some(woman == 1);
            made = folk.new_person(&mut luck, New { home, years, parents, people, woman, group, family, faith, name, stats, order, is, sword, job, fled });
        }
        2 => folk.household(read.count(), &mut luck),
        3 => folk.fill_seats(&mut luck, false),
        4 => {
            let (seat, mood) = (read.count(), read.number());
            folk.follow(seat, &mut luck, false, mood);
        }
        5 => {
            let (seat, mood) = (read.count(), read.number());
            folk.election(seat, &mut luck, false, mood);
        }
        6 => {
            let town = read.word();
            folk.overthrow(town, &mut luck);
        }
        7 => folk.comes_back(&mut luck, false),
        8 => folk.end_of_regent(read.count(), &mut luck, false),
        9 => folk.court(&luck),
        10 => folk.heart(&luck),
        11 => {
            let secret = Secret::read(&mut read);
            folk.reveal(secret, &mut luck, false);
        }
        12 => folk.realms_break(&mut luck, false),
        13 => folk.without_a_lord(read.count(), &mut luck),
        14 => {
            let child = read.count();
            folk.another_father(child, &mut luck);
        }
        15 => {}
        16 => {
            let seat = read.count();
            folk.heads_of(seat, &mut luck);
        }
        _ => {}
    }
    STATE.set(luck.roll.0);
    made
}
