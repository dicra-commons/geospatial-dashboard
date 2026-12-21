export const formatDate = (d: string) => {
  if (!d) return '';
  return new Date(d).toLocaleDateString('en-IN', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
};

export const parseDDMMYYYYToISO = (dateStr: string): string => {
  if (!dateStr) return '';

  const [day, month, year] = dateStr.split('-');
  return `${year}-${month}-${day}`;
};

export const formatDateDisplay = (
  dateStr: string | undefined | null,
): string => {
  if (!dateStr) return '';
  const parts = dateStr.split('-');
  if (parts.length !== 3) return dateStr;
  const [dd, mm, yyyy] = parts;
  const months = [
    'Jan',
    'Feb',
    'Mar',
    'Apr',
    'May',
    'Jun',
    'Jul',
    'Aug',
    'Sep',
    'Oct',
    'Nov',
    'Dec',
  ];
  const monthIdx = parseInt(mm, 10) - 1;
  if (monthIdx >= 0 && monthIdx < 12) {
    return `${dd} ${months[monthIdx]} ${yyyy}`;
  }
  return dateStr;
};

const parseLocalDate = (dateStr: string): Date | null => {
  if (!dateStr) return null;
  const trimmed = dateStr.trim();

  const ddmmyyyy = /^(\d{2})-(\d{2})-(\d{4})$/.exec(trimmed);
  if (ddmmyyyy) {
    const [, dd, mm, yyyy] = ddmmyyyy;
    const d = new Date(Number(yyyy), Number(mm) - 1, Number(dd));
    return isNaN(d.getTime()) ? null : d;
  }

  const yyyymmdd = /^(\d{4})-(\d{2})-(\d{2})/.exec(trimmed);
  if (yyyymmdd) {
    const [, yyyy, mm, dd] = yyyymmdd;
    const d = new Date(Number(yyyy), Number(mm) - 1, Number(dd));
    return isNaN(d.getTime()) ? null : d;
  }

  const parsed = new Date(trimmed);
  if (isNaN(parsed.getTime())) return null;
  return new Date(parsed.getFullYear(), parsed.getMonth(), parsed.getDate());
};

const isLastDayOfMonth = (date: Date): boolean => {
  const nextDay = new Date(
    date.getFullYear(),
    date.getMonth(),
    date.getDate() + 1,
  );
  return nextDay.getDate() === 1;
};

const addMonthsSafe = (baseDate: Date, months: number): Date => {
  const targetYear = baseDate.getFullYear();
  const targetMonth = baseDate.getMonth() + months;
  const lastDayOfTargetMonth = new Date(
    targetYear,
    targetMonth + 1,
    0,
  ).getDate();

  if (isLastDayOfMonth(baseDate)) {
    return new Date(targetYear, targetMonth, lastDayOfTargetMonth);
  }

  const clampedDay = Math.min(baseDate.getDate(), lastDayOfTargetMonth);
  return new Date(targetYear, targetMonth, clampedDay);
};

const addFrequencyToDate = (
  baseDate: Date,
  frequency: string | number,
): Date | null => {
  const next = new Date(baseDate.getTime());

  if (typeof frequency === 'number') {
    if (!Number.isFinite(frequency) || frequency <= 0) return null;
    next.setDate(next.getDate() + Math.round(frequency));
    return next;
  }

  const freq = frequency.trim().toLowerCase();
  if (!freq) return null;

  if (freq === 'daily') {
    next.setDate(next.getDate() + 1);
    return next;
  }
  if (freq === 'weekly') {
    next.setDate(next.getDate() + 7);
    return next;
  }
  if (freq === 'biweekly' || freq === 'bi-weekly' || freq === 'fortnightly') {
    next.setDate(next.getDate() + 14);
    return next;
  }
  if (freq === 'monthly') {
    return addMonthsSafe(baseDate, 1);
  }
  if (freq === 'quarterly') {
    return addMonthsSafe(baseDate, 3);
  }
  if (freq === 'yearly' || freq === 'annual' || freq === 'annually') {
    return addMonthsSafe(baseDate, 12);
  }

  const match = /(\d+)\s*(day|days|d|week|weeks|w|month|months|mo|year|years|yr|yrs|y)?/.exec(
    freq,
  );
  if (!match) return null;

  const amount = parseInt(match[1], 10);
  if (!Number.isFinite(amount) || amount <= 0) return null;

  const unit = match[2] || 'days';
  if (unit.startsWith('w')) {
    next.setDate(next.getDate() + amount * 7);
  } else if (unit.startsWith('m')) {
    return addMonthsSafe(baseDate, amount);
  } else if (unit.startsWith('y')) {
    return addMonthsSafe(baseDate, amount * 12);
  } else {
    next.setDate(next.getDate() + amount);
  }

  return next;
};

const isFrequency180 = (frequency: string | number): boolean => {
  if (typeof frequency === 'number') {
    return Math.round(frequency) === 180;
  }
  const freq = frequency.trim().toLowerCase();
  const match = /^(\d+)\s*(day|days|d)?$/.exec(freq);
  return Boolean(match && parseInt(match[1], 10) === 180);
};

const getNextUpdateDate = (
  lastUpdatedDateStr: string | null | undefined,
  frequency: string | number | null | undefined,
  bufferDays?: number,
): Date | null => {
  if (!lastUpdatedDateStr || frequency === null || frequency === undefined) {
    return null;
  }

  const lastDate = parseLocalDate(lastUpdatedDateStr);
  if (!lastDate) return null;

  const nextUpdateDate = addFrequencyToDate(lastDate, frequency);
  if (!nextUpdateDate) return null;

  const effectiveBufferDays =
    bufferDays !== undefined ? bufferDays : isFrequency180(frequency) ? 6 : 3;

  if (effectiveBufferDays > 0) {
    nextUpdateDate.setDate(nextUpdateDate.getDate() + effectiveBufferDays);
  }

  return nextUpdateDate;
};

export const getExpectedUpdateDate = (
  lastUpdatedDateStr: string | null | undefined,
  frequency: string | number | null | undefined,
  bufferDays?: number,
): string | null => {
  const nextUpdateDate = getNextUpdateDate(
    lastUpdatedDateStr,
    frequency,
    bufferDays,
  );
  if (!nextUpdateDate) return null;

  // The source is late when the date has gone by (yearly crop layers last dated 1 Jan 2025 gave "~ 4 Jan 2026"):
  // the caller says "As per data source" instead of a date in the past.
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  if (nextUpdateDate < today) return null;

  return nextUpdateDate.toLocaleDateString('en-IN', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
};
