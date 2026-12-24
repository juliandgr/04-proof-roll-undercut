export const IN_TO_MM = 25.4;
export const TON_TO_METRIC = 0.907185;

export function formatInches(inches, unitSystem, decimals = 1) {
  if (unitSystem === 'si') {
    return `${Math.round(inches * IN_TO_MM)} mm`;
  }
  return `${inches.toFixed(decimals)} in`;
}

export function formatWeight(shortTons, unitSystem) {
  if (unitSystem === 'si') {
    return `${(shortTons * TON_TO_METRIC).toFixed(1)} t`;
  }
  return `${Math.round(shortTons)} tons`;
}
