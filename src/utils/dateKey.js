/**
 * Local calendar-day helpers.
 *
 * Daily activity (the streak, the weekly dots, the mastery heatmap, missed-task
 * detection) is a calendar-day question, so it has to be answered on the user's
 * own calendar. Deriving the day with toISOString() answers it in UTC instead,
 * which for anyone east of UTC still reads as yesterday until UTC midnight
 * passes (02:00 in Cairo, 03:00 in Riyadh). These helpers keep every daily
 * comparison on the same local calendar.
 */

const pad = (value) => String(value).padStart(2, '0');

export const toLocalDayKey = (value) => {
  if (!value) return null;
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
};

/**
 * A history entry may carry a full ISO timestamp or a plain YYYY-MM-DD date.
 * A plain date is already a calendar day, so it is returned unchanged rather
 * than re-read through Date (which would treat it as UTC midnight and shift it
 * for every user east of UTC).
 */
export const dayKeyOfEntry = (entry) => {
  const raw = typeof entry === 'string' ? entry : entry?.date;
  if (!raw) return null;
  if (typeof raw === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(raw)) return raw;
  return toLocalDayKey(raw);
};
