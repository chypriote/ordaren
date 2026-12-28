// Scales in place of hard limits: a thing becomes more or less likely, step by step, and it seldom becomes impossible.
// Each number is rounded, because the last digits differ between computers.
const round = (number) => +number.toFixed(5);

// From 0 to 1: small well below the middle, a half at the middle, and nearly 1 well above it. A higher "steep" makes the change faster.
// Rule: century 6.
export const more = (what, middle, steep = 4) => (what > 0 ? round(1 / (1 + (middle / what) ** steep)) : 0);
// The other way around: nearly 1 well below the middle, and small well above it.
export const less = (what, middle, steep = 4) => round(1 - more(what, middle, steep));
