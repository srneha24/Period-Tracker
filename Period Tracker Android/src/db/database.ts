import { type SQLiteDatabase } from 'expo-sqlite';
import { type Period, type ThemePreference } from '../types';

/**
 * Initializes the SQLite schema for periods and app settings.
 */
export async function migrateDb(db: SQLiteDatabase): Promise<void> {
  await db.execAsync(
    'CREATE TABLE IF NOT EXISTS periods (' +
      'id INTEGER PRIMARY KEY AUTOINCREMENT, ' +
      'start_date TEXT NOT NULL, ' +
      'end_date TEXT, ' +
      'total_days INTEGER' +
      '); ' +
      'CREATE TABLE IF NOT EXISTS app_settings (' +
      'key TEXT PRIMARY KEY NOT NULL, ' +
      'value TEXT NOT NULL' +
      ');'
  );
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
  db.runSync(
    'INSERT INTO periods (start_date, end_date, total_days) VALUES (?, ?, ?)',
    startDate,
    null,
    null
  );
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
  db.runSync(
    'INSERT INTO periods (start_date, end_date, total_days) VALUES (?, ?, ?)',
    startDate,
    endDate,
    totalDays
  );
}

/**
 * Updates an existing period record by ID.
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
}

/**
 * Deletes a period record by ID.
 */
export function deletePeriodRecord(db: SQLiteDatabase, id: number): void {
  db.runSync('DELETE FROM periods WHERE id = ?', id);
}
