/**
 * Formats an Algerian phone number cleanly as `0XXX XX XX XX` while typing.
 */
export function formatPhoneMask(raw: string): string {
  const digits = raw.replace(/\D/g, '').slice(0, 10)
  if (digits.length <= 4) return digits
  if (digits.length <= 6) return `${digits.slice(0, 4)} ${digits.slice(4)}`
  if (digits.length <= 8) return `${digits.slice(0, 4)} ${digits.slice(4, 6)} ${digits.slice(6)}`
  return `${digits.slice(0, 4)} ${digits.slice(4, 6)} ${digits.slice(6, 8)} ${digits.slice(8)}`
}
