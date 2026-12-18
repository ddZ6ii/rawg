/**
 * Formats a number for display in the user's locale.
 *
 * @example
 * formatNumber(12345) // → '12,345' (en-US)
 */
export function formatNumber(
  value: number,
  options?: Intl.NumberFormatOptions,
): string {
  // `undefined` locale → user's system locale
  return new Intl.NumberFormat(undefined, options).format(value)
}
