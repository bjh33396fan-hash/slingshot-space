// ROLE: the ship's refits as data. 6 refits, each one found by the rover at one dig site and fitted
// on the spot, so a discovery changes how the rest of the run plays: a cheaper burn, faster scans,
// a tougher hull, a longer-lived rover battery, a quicker drill or richer slingshots. Which worlds
// you land on decides which of these you fly home with. Rules read them through refitFactor().

/**
 * Each refit: the dig site that yields it, its name, the line shown when it is fitted, and the
 * one rule it changes (effect) with the factor applied to that rule.
 *   burn   - fuel the engine burns per second
 *   scan   - seconds a scan takes
 *   hurt   - hull lost per second inside a hazard, in space or on the ground
 *   drain  - rover battery used per second of driving
 *   dig    - seconds a dig takes
 *   swing  - data a slingshot banks
 */
export const REFITS = [
  { id: 'cells', site: 'ondine-core', name: 'Cold cells', effect: 'drain', factor: 0.7, line: 'rover battery drains 30% slower' },
  { id: 'drill', site: 'kessa-forge', name: 'Forge drill', effect: 'dig', factor: 0.6, line: 'digs finish 40% faster' },
  { id: 'plating', site: 'vow-door', name: 'Ward plating', effect: 'hurt', factor: 0.6, line: 'hazards hurt the hull 40% less' },
  { id: 'navlog', site: 'grave-recorder', name: 'Kestrel nav-log', effect: 'scan', factor: 0.6, line: 'scans finish 40% faster' },
  { id: 'baffles', site: 'grave-tank', name: 'Kestrel fuel baffles', effect: 'burn', factor: 0.8, line: 'the engine burns 20% less fuel' },
  { id: 'tablet', site: 'echo-tablet', name: 'Star tablet charts', effect: 'swing', factor: 2, line: 'slingshots bank double data' },
];

/** The refit a dig site yields, or null when the site holds only samples. */
export function refitAt(siteId) {
  return REFITS.find((refit) => refit.site === siteId) ?? null;
}

/** The combined factor every fitted refit applies to one rule (1 when none touches it). */
export function refitFactor(state, effect) {
  let factor = 1;
  for (const refit of REFITS) if (refit.effect === effect && state.refits.has(refit.id)) factor *= refit.factor;
  return factor;
}
