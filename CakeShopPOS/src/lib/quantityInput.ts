// Convert display units into the product's base unit; validation and persistence belong to the backend.
export function baseQuantity(unit: string, mode: 'kg'|'g', quantity?: number | null, kg?: number | null, grams?: number | null): number {
  if (!['kg','g'].includes(unit.toLowerCase())) return Number(quantity ?? 0)
  const baseGram = unit.toLowerCase() === 'g'
  if (kg != null || grams != null) return baseGram ? Number(kg ?? 0)*1000+Number(grams ?? 0) : Number(kg ?? 0)+Number(grams ?? 0)/1000
  if (baseGram) return mode === 'kg' ? Number(quantity ?? 0)*1000 : Number(quantity ?? 0)
  return mode === 'g' ? Number(quantity ?? 0)/1000 : Number(quantity ?? 0)
}
