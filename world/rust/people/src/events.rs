//! An event goes to JavaScript as a kind and some numbers. KINDS in world/scripts/people/rust.mjs has the same kinds in the same order.

use crate::js;

pub struct Event {
    kind: u32,
    numbers: Vec<f64>,
}

#[derive(Clone, Copy)]
pub enum Kind {
    OneRulerForTwo, AChildFollows, TheHeirFollows, HeirsFight, ATownWithoutALord, TheFamilyEnds, TheBearersDuel, AnElection, TheyChoose, TheBestFighterLeads,
    TheLeaderNames, ThePeopleTakeTheSeat, TheRegentDoesNotLeave, SomebodyComesBack, LoveAgainstTheFamily, AMarriageEnds, Friends, APromise, APromiseIsBroken, AChildOfTheDead,
    SomebodyForgives, ARulerWantsRevenge, Revenge, ABirthWantsTheSeat, ABirthRulesOn, ABirthComesOut, APaidMurderComesOut, ATrueMurderComesOut, AMurderComesOut, LettersBecomeAPeace,
    AMurder, ALostHeir, TheCourtFindsOut, AnOldRuler, ALordAgain, ASeatIsGivenAway, YoungerChildrenTakeLand, ARealmBreaks,
    AMarriage, APromisedMarriage,
    /// No news, which a caller of the thin functions still hears.
    Nothing,
    AHeadFights, TheGovernmentChanges,
}

impl Event {
    pub fn new(kind: Kind, numbers: impl Into<Vec<f64>>) -> Self {
        Event { kind: kind as u32, numbers: numbers.into() }
    }
    /// The news, or nothing.
    pub fn or_nothing(event: Option<Event>) -> Event {
        event.unwrap_or_else(|| Event::new(Kind::Nothing, []))
    }
    pub fn tell(self) {
        unsafe { js::tell(self.kind, self.numbers.as_ptr(), self.numbers.len()) }
    }
}
