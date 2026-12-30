---
kind: section
status: decided
tags: [great-swords-schools-and-duels]
old: ../../wiki/pages/rules-of-an-exchange
aliases: ["Dueling rules", "Rules of an exchange"]
---

# Dueling rules

[Chapter 11: Great swords, schools and duels](../../wiki/chapters/11-great-swords-schools-and-duels.md) › [How a sword fight works](../../wiki/pages/how-a-sword-fight-works.md)

This page has all rules of a duel, and it is the only source for them. Its tables and its [numbers](#all-numbers) stand in lists next to it. On GitHub, a link stands in the place of each list. The [website](https://chypriote.github.io/ordaren/base/rules/rules-of-an-exchange.html) shows the tables.

The [script of the living world](https://github.com/chypriote/ordaren/blob/main/world/scripts/war/duel.mjs) reads the numbers from the list. Tests compare it with the tables and the text here. The pages of the wiki tell how a duel looks and why the rules are so. They add no rule.

"Of 100" is a chance. At the table, roll a die of 100 sides.

## Before the duel

- **Force:** Each fighter has 10. Wounds and tired arms take it.
- **Swords:** A living sword and a dead one are both great swords. Every other sword is a normal one.
- **Momentum:** Only the bearer of a living sword counts it, from 0 to 10. It starts at 0. A fighter with a dead sword or a normal one has none, cannot make a surge, and pays nothing for a step.
- **First stance:** The bearer of a living sword starts in the stance of that sword. For everybody else, chance decides.
- **Stats:** Strength, cleverness and courage go from 1 to 10. Most people are near 5.
- **Training:** A number from 0 to 100.
- **Armor:** All chances to wound are for the [armor of an order](../../wiki/pages/what-fighters-wear.md#the-armor-of-an-order), the same for each rank. A court knight has only a breastplate and a helmet, and gets a [factor](#tired-arms-and-wounds).

## One exchange

A duel is a row of exchanges. Each one takes 1.75 seconds, and each fighter makes one move in it.

1. **Choose in secret:** a quick blow, a strong blow, a parry, a step, a surge for attack or a surge for defense.
2. **[Does the move fail?](#a-move-that-fails)** Roll for each fighter.
3. **[Does somebody see the sign?](#signs)** Who sees it can change the own move.
4. **Compare the two moves** in the tables below. Both happen at the same time.
5. **Change the stances and count the momentum.**
6. **Roll for [tired arms and wounds](#tired-arms-and-wounds).**
7. **[Does the duel end?](#the-end-of-an-exchange)** If not, start again.

## A move that fails

- **Chance to fail:** 40 × (1 ÷ 40)^(training ÷ 100), of 100.
- **With a normal sword:** Multiply it by 1.5 − training ÷ 200.
- **With less than 5 force** at the start of the exchange: Add 2 for each force below 5.

Here is the same for a die, in whole numbers, together with the factor for wounds. For a training between two lines, take the nearest one. Exactly in the middle, take the lower one.

[Training](dueling/training.csv)

A fighter whose move fails does nothing, stays in the stance, pays nothing and gains nothing. This is also true for a step and a surge. When both moves fail, nothing happens.

## Signs

- **Chance to see the sign of the enemy:** 3 × cleverness × (0.5 + training ÷ 100), of 100.
- **What has a sign:** every move, also a step and a move that fails. Only in the stance of metal, a quick blow and a parry have none. A surge has one in each stance, because the blade starts to shine.
- **Who sees nothing:** a fighter whose own move fails.
- **Who sees a sign** knows the move, but not if it fails. This fighter can change the own move one time, to every move that the fighter can pay. The new move does not fail.
- **When both see a sign,** both answer the first choice of the other one, and nobody changes again.

## Every pair of moves

Which stance beats or feeds which one is on the page [The circle of five](../../wiki/pages/the-circle-of-five.md). Read each row from both sides: when the enemy beats you, look for the row where you are the enemy. A row without a stance counts for every pair of stances that has no own row.

- **Move on:** The fighter stands in the next stance of the circle before the next exchange starts. "Stay" is the same stance as before, also when it was broken.
- **Momentum:** The number is the whole change in this exchange. A move is paid first, then the fighter gains, up to 10. At last, a surge of the enemy takes 1, but only when it goes through a parry, breaks a stance or meets a move that fails. It never goes below 0. The number in the table already counts all of this.
- **Wounded:** The chance to get a wound, of 100, before the [factors](#tired-arms-and-wounds). "–" means that no wound is possible. A table has no other roll. Everything else in a row always happens, also when the blow does not wound.

[Every pair of moves](dueling/moves.csv)

## Steps

A step takes the whole exchange and brings the fighter into another stance. The enemy cannot stop it. Between two stances, no parry is possible, and no stance beats or feeds the other.

- **Clean step:** into the style that beats yours, for example from fire to water. It costs 2 momentum, or what is left.
- **Forced step:** into the style that yours beats, for example from fire to metal.
- **Forward step:** into the next style of the circle. It gains nothing.
- **Backward step:** into the style before. It costs 2 momentum, or what is left. In the next exchange, the fighter cannot make a strong blow or a surge for attack, also not after a sign. If the step fails, this does not count. The script leaves this step out, because it is never the best choice.

[Steps](dueling/steps.csv)

"Other step" is a forced, forward or backward one. The backward step still costs its 2. Against a parry, a step or a move that fails, each step arrives, and nobody is wounded.

## Surges

- **Surge for attack:** It comes out of a strong blow and costs 2 momentum.
- **Surge for defense:** It comes out of a parry and costs 1 momentum.
- **The look:** [What a surge looks like](../../wiki/pages/what-a-surge-looks-like.md) describes it. The look changes no rule.
- **Before the exchange starts,** the fighter must have this momentum.

[Surges](dueling/surges.csv)

- **Against a parry, a step, a move that fails or another surge for defense,** a surge for defense has nothing to stop. It costs 1, and nobody is wounded.
- **A surge never holds a fighter back.** It wounds and takes momentum, as the table says, and nothing more. It does not hold a limb, take a weapon, slow a fighter or make the ground slippery.
- **The magic of a school** changes no rule.

## Tired arms and wounds

**Tired arms** take 1 force. More than one of these can happen in the same exchange, and a wound can come on top.

| What tires the arms | How often, of 100 |
|---|---|
| Your parry is pushed back by a strong blow | 50 × strength of the enemy ÷ own strength |
| You make a surge | (15 − own strength) ÷ 1.5 |
| Your living sword is too long in one style | 10 |

**Too long in one style:** Count the exchanges, with this one, since the last strong blow or surge for attack that moved on, or the last clean step. The count begins at the start of the duel. When it is above 10, roll in each exchange. Every other move counts as staying, also the other steps and a move that fails. This happens only with a living sword.

**Wounds:** Multiply the chance in the table of moves by each of these factors, and round it at the end. Above 100, the blow always wounds.

| What counts | Factor |
|---|---|
| The training of the one who is hit | 0.85 × 0.4^(training ÷ 100) |
| Who makes the surge stands in the stance of the own sword | 1.25 |
| The one who is hit has the armor of a court knight | 1.5 |

A light wound takes 1 force, and a heavy one takes 2. But in 5 of 100 cases, a heavy wound takes 10.

## The end of an exchange

Look at these points in this order:

1. **Is somebody without force?** Then the duel ends. If both are, the one with less force loses, and chance decides when it is the same. If a heavy wound of this exchange took the last force, the loser dies in 80 of 100 cases. In all other cases, the loser gives up.
2. **Does a normal sword break?** This can happen in 4 of 100 cases when its strong blow or its parry meets a great sword that makes a strong blow or a surge for attack, or when its strong blow meets a surge for defense. A move that fails meets nothing, and two normal swords never break each other. Then this fighter gives up in 80 of 100 cases. If not, the fighter goes on with all moves and half of the force, rounded up. A broken sword cannot break again. A great sword never breaks.
3. **Does a wounded fighter give up?** A player decides this. For everybody else, roll one time for each fighter who was wounded in this exchange: lost force × (16 − courage) ÷ 4, of 100. The lost force is 10 less the force that is left now. If both want to give up, the one with less force does, and chance decides when it is the same.

When a fight goes to the death, nobody can give up at point 3, and the loser always dies.

## The ultimate, in the old time

Nobody alive can make an ultimate, so the script leaves it out. In a duel of the old time, these rules came on top of the others.

- **Before 10 momentum,** the enemy stops it with the rules above. A surge that goes through takes 1 momentum, a fighter with a broken stance gains nothing, and a wound can end the duel.
- **At 10 momentum,** the ultimate is one move, and it kills the enemy. It can only [fail as each move can fail](#a-move-that-fails). Then the fighter pays nothing and can try again in the next exchange. Nothing else stops it, and there is no extra roll.
- **The call before the release** is only what people see. The enemy knows what comes, but it is too late.

What it costs, and what can kill the wielder, is on the page [Momentum economy](../../wiki/pages/momentum-economy.md#the-ultimate-in-the-old-time).

## All numbers

The script reads these numbers. A chance of 0.05 is 5 of 100. When a number here changes, change it in the text and the tables above too. The tests compare them with the script.

[All numbers](dueling/numbers.csv)
