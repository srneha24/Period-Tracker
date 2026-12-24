import { type SQLiteDatabase } from 'expo-sqlite';
import {
  type Period,
  type PeriodDay,
  type ThemePreference,
} from '../types';
import {
  MS_PER_DAY,
  formatDate,
  getToday,
  parseDate,
} from '../utils/dateUtils';

/**
 * Ensures period_days has a row for each date in a period's active range.
 */
function syncPeriodRangeDays(
  db: SQLiteDatabase,
  periodId: number,
  startDate: string,
  endDate: string | null
): void {
  const effectiveEnd = endDate ?? getToday();
  if (effectiveEnd < startDate) {
    return;
  }

  let currentMs = parseDate(startDate).getTime();
  const endMs = parseDate(effectiveEnd).getTime();

  while (currentMs <= endMs) {
    const dateStr = formatDate(new Date(currentMs));
    db.runSync(
      'INSERT OR IGNORE INTO period_days (period_id, date) VALUES (?, ?)',
      periodId,
      dateStr
    );
    currentMs += MS_PER_DAY;
  }
}

/**
 * Populates period_days for all existing periods (backfill & ongoing sync).
 */
export function syncPeriodDaysForAllPeriods(db: SQLiteDatabase): void {
  const periods = getAllPeriods(db);
  for (const period of periods) {
    syncPeriodRangeDays(db, period.id, period.start_date, period.end_date);
  }
}

/**
 * Initializes the SQLite schema for periods, period_days, and app_settings.
 */
export async function migrateDb(db: SQLiteDatabase): Promise<void> {
  await db.execAsync(
    'PRAGMA foreign_keys = ON; ' +
      'CREATE TABLE IF NOT EXISTS periods (' +
      'id INTEGER PRIMARY KEY AUTOINCREMENT, ' +
      'start_date TEXT NOT NULL, ' +
      'end_date TEXT, ' +
      'total_days INTEGER' +
      '); ' +
      'CREATE TABLE IF NOT EXISTS period_days (' +
      'id INTEGER PRIMARY KEY AUTOINCREMENT, ' +
      'period_id INTEGER NOT NULL, ' +
      'date TEXT NOT NULL, ' +
      'flow INTEGER CHECK (flow IS NULL OR (flow >= 0 AND flow <= 10)), ' +
      'note TEXT, ' +
      'UNIQUE(period_id, date), ' +
      'FOREIGN KEY (period_id) REFERENCES periods(id) ON DELETE CASCADE' +
      '); ' +
      'CREATE TABLE IF NOT EXISTS app_settings (' +
      'key TEXT PRIMARY KEY NOT NULL, ' +
      'value TEXT NOT NULL' +
      ');'
  );

  syncPeriodDaysForAllPeriods(db);
}

/**
 * Fetches all logged periods ordered from newest to oldest.
 */
export function getAllPeriods(db: SQLiteDatabase): Period[] {
  return db.getAllSync<Period>(
    'SELECT id, start_date, end_date, total_days ' +
      'FROM periods ORDER BY start_date DESC, id DESC'
  );
}

/**
 * Fetches all period day entries ordered chronologically.
 */
export function getAllPeriodDays(db: SQLiteDatabase): PeriodDay[] {
  return db.getAllSync<PeriodDay>(
    'SELECT id, period_id, date, flow, note ' +
      'FROM period_days ORDER BY date ASC, id ASC'
  );
}

/**
 * Updates flow rating (0-10) and note for a specific period day.
 */
export function upsertPeriodDayDetails(
  db: SQLiteDatabase,
  periodId: number,
  date: string,
  flow: number | null,
  note: string | null
): void {
  db.runSync(
    'INSERT INTO period_days (period_id, date, flow, note) ' +
      'VALUES (?, ?, ?, ?) ' +
      'ON CONFLICT(period_id, date) DO UPDATE SET ' +
      'flow = excluded.flow, note = excluded.note',
    periodId,
    date,
    flow,
    note
  );
}

/**
 * Reads saved theme preference and display name from app_settings.
 */
export function getAppSettings(db: SQLiteDatabase): {
  theme: ThemePreference;
  name: string;
} {
  const themeRow = db.getFirstSync<{ value: string }>(
    'SELECT value FROM app_settings WHERE key = ?',
    'theme'
  );
  const rawTheme = themeRow?.value;
  const theme: ThemePreference =
    rawTheme === 'system' || rawTheme === 'light' || rawTheme === 'dark'
      ? rawTheme
      : 'system';

  const nameRow = db.getFirstSync<{ value: string }>(
    'SELECT value FROM app_settings WHERE key = ?',
    'name'
  );
  const name = nameRow?.value ?? '';

  return { theme, name };
}

/**
 * Upserts a single setting key-value pair in app_settings.
 */
export function saveAppSetting(
  db: SQLiteDatabase,
  key: 'theme' | 'name',
  value: string
): void {
  db.runSync(
    'INSERT INTO app_settings (key, value) VALUES (?, ?) ' +
      'ON CONFLICT(key) DO UPDATE SET value = excluded.value',
    key,
    value
  );
}

/**
 * Inserts a new ongoing period starting on the given date.
 */
export function insertPeriodStart(
  db: SQLiteDatabase,
  startDate: string
): void {
  const result = db.runSync(
    'INSERT INTO periods (start_date, end_date, total_days) VALUES (?, ?, ?)',
    startDate,
    null,
    null
  );
  syncPeriodRangeDays(db, result.lastInsertRowId, startDate, null);
}

/**
 * Inserts a completed period with start, end, and inclusive total days.
 */
export function insertPeriodRange(
  db: SQLiteDatabase,
  startDate: string,
  endDate: string,
  totalDays: number
): void {
  const result = db.runSync(
    'INSERT INTO periods (start_date, end_date, total_days) VALUES (?, ?, ?)',
    startDate,
    endDate,
    totalDays
  );
  syncPeriodRangeDays(db, result.lastInsertRowId, startDate, endDate);
}

/**
 * Updates an existing period record by ID and synchronizes its day rows.
 */
export function updatePeriodRecord(
  db: SQLiteDatabase,
  id: number,
  startDate: string,
  endDate: string | null,
  totalDays: number | null
): void {
  db.runSync(
    'UPDATE periods SET start_date = ?, end_date = ?, total_days = ? ' +
      'WHERE id = ?',
    startDate,
    endDate,
    totalDays,
    id
  );
  const effectiveEnd = endDate ?? getToday();
  db.runSync(
    'DELETE FROM period_days WHERE period_id = ? AND (date < ? OR date > ?)',
    id,
    startDate,
    effectiveEnd
  );
  syncPeriodRangeDays(db, id, startDate, endDate);
}

/**
 * Deletes a period record and its associated day entries by ID.
 */
export function deletePeriodRecord(db: SQLiteDatabase, id: number): void {
  db.runSync('DELETE FROM period_days WHERE period_id = ?', id);
  db.runSync('DELETE FROM periods WHERE id = ?', id);
}
