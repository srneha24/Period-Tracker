import { type CalendarDayInfo } from '../types';

export const MS_PER_DAY = 86400000;

/**
 * Formats a Date object as an ISO YYYY-MM-DD string.
 */
export function formatDate(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/**
 * Parses an ISO YYYY-MM-DD string into a local noon Date object.
 */
export function parseDate(value: string): Date {
  const [year, month, day] = value.split('-').map(Number);
  return new Date(year, month - 1, day, 12);
}

/**
 * Returns today's date formatted as YYYY-MM-DD.
 */
export function getToday(): string {
  return formatDate(new Date());
}

/**
 * Formats an ISO YYYY-MM-DD string for display (e.g. "24 Dec, 2026").
 */
export function prettyDate(value: string): string {
  const date = parseDate(value);
  const month = date.toLocaleDateString('en', { month: 'short' });
  return `${date.getDate()} ${month}, ${date.getFullYear()}`;
}

/**
 * Returns the whole-day difference from date string `a` to `b`.
 */
export function daysBetween(a: string, b: string): number {
  const diffMs = parseDate(b).getTime() - parseDate(a).getTime();
  return Math.round(diffMs / MS_PER_DAY);
}

/**
 * Returns the ceiling average of a numeric array, or null when empty.
 */
export function average(values: number[]): number | null {
  if (!values.length) {
    return null;
  }
  const sum = values.reduce((acc, val) => acc + val, 0);
  return Math.ceil(sum / values.length);
}

/**
 * Builds a 6x7 calendar grid matrix for the given month.
 */
export function buildMonthDays(month: Date): CalendarDayInfo[][] {
  const year = month.getFullYear();
  const monthIndex = month.getMonth();
  const firstDayOfWeek = new Date(year, monthIndex, 1).getDay();
  const daysInMonth = new Date(year, monthIndex + 1, 0).getDate();
  const daysInPrevMonth = new Date(year, monthIndex, 0).getDate();

  const rows: CalendarDayInfo[][] = [];

  for (let r = 0; r < 6; r++) {
    const rowCells: CalendarDayInfo[] = [];
    for (let c = 0; c < 7; c++) {
      const i = r * 7 + c;
      let dateString = '';
      let dayNumber = 0;
      let monthOffset: -1 | 0 | 1 = 0;
      let isCurrentMonth = true;

      if (i < firstDayOfWeek) {
        dayNumber = daysInPrevMonth - firstDayOfWeek + 1 + i;
        monthOffset = -1;
        isCurrentMonth = false;
        dateString = formatDate(new Date(year, monthIndex - 1, dayNumber, 12));
      } else if (i < firstDayOfWeek + daysInMonth) {
        dayNumber = i - firstDayOfWeek + 1;
        monthOffset = 0;
        isCurrentMonth = true;
        dateString = formatDate(new Date(year, monthIndex, dayNumber, 12));
      } else {
        dayNumber = i - (firstDayOfWeek + daysInMonth) + 1;
        monthOffset = 1;
        isCurrentMonth = false;
        dateString = formatDate(new Date(year, monthIndex + 1, dayNumber, 12));
      }

      rowCells.push({
        dateString,
        dayNumber,
        monthOffset,
        isCurrentMonth,
        col: c,
        row: r,
      });
    }
    rows.push(rowCells);
  }

  return rows;
}
