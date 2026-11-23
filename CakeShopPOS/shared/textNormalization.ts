/** Normalize human-readable names without changing identifiers or barcodes. */
export function normalizeDisplayName(value: string): string {
  const compact = value.normalize('NFC').trim().replace(/\s+/gu, ' ')
  return compact.toLocaleLowerCase('en').replace(/(^|[\s\-/])\p{L}/gu, part => part.toLocaleUpperCase('en'))
}
