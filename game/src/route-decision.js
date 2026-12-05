// Turning distance into a decision the player can read at a
// glance: what the burn costs, what reserve remains, and why
// the destination might still be worth the risk.

export function describeRouteDecision(state, site, known, fuelCost) {
  if (state.phase === 'over') {
    return {
      label: 'Contract complete',
      text: 'The Lantern is home and the survey is filed. Start again to chase a richer route.',
      tone: 'calm',
    };
  }
  if (!site) {
    return {
      label: 'Route call',
      text: 'Pick a site to compare its burn against your reserve.',
      tone: 'calm',
    };
  }

  if (known === 'unknown') {
    return {
      label: 'Route call · blind burn',
      text: `≈${fuelCost} fuel to reach an unknown signal. Scan closer before committing.`,
      tone: 'risk',
    };
  }

  const reserve = Math.round(state.fuel - fuelCost);
  if (site.kind === 'depot') {
    return {
      label: 'Route call · home leg',
      text: reserve < 0
        ? `≈${fuelCost} fuel home · short by ${Math.abs(reserve)}. Scoop, drift, or find fuel first.`
        : `≈${fuelCost} fuel home · ${reserve} reserve on arrival. Docking restores fuel and hull.`,
      tone: reserve < 12 ? 'risk' : 'calm',
    };
  }

  const reward = known === 'charted' ? 'already charted' : `${site.yieldData} ◆ survey yield`;
  const hazard = site.hazard === 'none' ? 'calm approach' : `${site.hazard} hazard`;
  return {
    label: reserve < 0 ? 'Route call · not enough fuel' : reserve < 18 ? 'Route call · tight reserve' : 'Route call',
    text: reserve < 0
      ? `Direct burn ≈${fuelCost} fuel · short by ${Math.abs(reserve)} · refuel before committing · ${reward}.`
      : `Direct burn ≈${fuelCost} fuel · leaves ${reserve} reserve · ${reward} · ${hazard}.`,
    tone: reserve < 18 ? 'risk' : 'calm',
  };
}
