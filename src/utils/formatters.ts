export function formatLabel(str: string): string {
  if (!str) return str;

  // If no underscores to return as-is
  if (!str.includes('_')) return str;

  // Split by underscores to Capitalize each to Join with space
  return str
    .split('_')
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
    .join(' ');
}

export function cleanDate(date: string | Date | undefined | null): string {
  if (!date) return '';

  // If it's a Date object, convert to ISO first
  const iso = date instanceof Date ? date.toISOString() : date;

  // Split at "T" and keep left side
  return iso.split('T')[0];
}

export function transformDateToYYYYMMDD(
  date: string | undefined | null,
): string {
  if (!date) return '';

  // Expected format: DD-MM-YYYY
  const parts = date.split('-');
  if (parts.length !== 3) return '';

  const [day, month, year] = parts;

  if (!day || !month || !year) return '';

  const newYear = String(Number(year) + 1);
  const newMonth = month.padStart(2, '0');
  const newDay = '01';

  return `${newYear}${newMonth}${newDay}`;
}

export function getNearestAvailableDate(dates: string[]): string | undefined {
  if (!dates?.length) return undefined;

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  // Convert "DD-MM-YYYY" to timestamp
  const parsed = dates
    .map((d) => {
      const [dd, mm, yyyy] = d.split('-').map(Number);
      return {
        original: d,
        time: new Date(yyyy, mm - 1, dd).getTime(),
      };
    })
    .sort((a, b) => a.time - b.time); // ascending

  // If exact match for today to return it
  const todayMatch = parsed.find((p) => p.time === today.getTime());
  if (todayMatch) return todayMatch.original;

  // Separate past and future
  const past = parsed.filter((p) => p.time < today.getTime());
  const future = parsed.filter((p) => p.time > today.getTime());

  // Prefer nearest past date
  if (past.length > 0) return past[past.length - 1].original;

  // Otherwise fallback to the earliest future date
  if (future.length > 0) return future[0].original;

  return undefined;
}

export function getOrdinalSuffix(n: number) {
  const last = n % 10;
  const lastTwo = n % 100;

  if (lastTwo >= 11 && lastTwo <= 13) return 'th';
  if (last === 1) return 'st';
  if (last === 2) return 'nd';
  if (last === 3) return 'rd';
  return 'th';
}
