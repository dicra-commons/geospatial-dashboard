/**
 * Formats a number to scientific notation (exponential format).
 * Example: 0.000062 -> 6.20e-5
 */
export function formatScientific(
  value: number | string | null | undefined,
  fractionDigits?: number
): string {
  if (value === null || value === undefined || value === '') return '';

  if (
    typeof value === 'string' &&
    fractionDigits === undefined &&
    /^[+-]?\d*(\.\d+)?e[+-]?\d+$/i.test(value.trim())
  ) {
    return value.trim();
  }

  const num = Number(value);
  if (isNaN(num)) return '';
  if (num === 0) return '0';

  return fractionDigits !== undefined
    ? num.toExponential(fractionDigits)
    : num.toExponential();
}
