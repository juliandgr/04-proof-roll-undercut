/**
 * Conceptual subgrade proof-roll deflection model (educational visualization only).
 * Computes elastic rolling-wave deflection (in) and permanent rutting rate based on:
 * - subgrade moisture content (%)
 * - undercut depth (in)
 * - GABC crushed-stone base thickness (in)
 * - woven geotextile separation fabric toggle
 * - gross tandem dump truck weight (short tons)
 */
export function computeProofRollMetrics(state) {
  const excessMc = Math.max(0, state.moisturePct - 11); // above optimum moisture
  const loadFactor = state.truckTons / 24.0;
  const softPocketMultiplier = 1.0 + excessMc * 0.14;

  // Structural benefit of undercut + geotextile + GABC lift
  const geoBonus = state.geotextile ? 0.56 : 1.0;
  const undercutFactor = 1.0 / (1.0 + state.undercutIn * 0.085);
  const gabcFactor = 1.0 / (1.0 + state.gabcIn * 0.095);

  const rawDeflectionIn = 0.36 * loadFactor * softPocketMultiplier * undercutFactor * gabcFactor * geoBonus;
  const peakDeflectionIn = Math.min(4.8, Math.max(0.08, rawDeflectionIn * 2.1));

  // Thresholds for neutral conceptual status
  const isFailing = peakDeflectionIn >= 1.25;
  const isMarginal = !isFailing && peakDeflectionIn >= 0.55;

  return {
    peakDeflectionIn,
    isFailing,
    isMarginal,
    totalLiftIn: state.undercutIn + state.gabcIn,
    softFactor: Math.min(1.0, Math.max(0.0, (peakDeflectionIn - 0.15) / 2.6)),
  };
}
