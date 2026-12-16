// The shop runs on India time (UTC+05:30, no daylight saving). The database stores UTC.
const OFFSET_MS = 330 * 60_000;

/** Current India date and time as 'YYYY-MM-DD' and 'HH:MM'. */
export function nowIST() {
  const s = new Date(Date.now() + OFFSET_MS).toISOString();
  return { date: s.slice(0, 10), time: s.slice(11, 16) };
}
export const addDays = (date, n) => new Date(Date.parse(`${date}T00:00:00Z`) + n * 864e5).toISOString().slice(0, 10);
/** 0 = Sunday, matching business_hours.weekday */
export const weekday = (date) => new Date(`${date}T00:00:00Z`).getUTCDay();
export const toMinutes = (t) => { const [h, m] = t.split(':').map(Number); return h * 60 + m; };
export const fromMinutes = (n) => `${String(Math.floor(n / 60)).padStart(2, '0')}:${String(n % 60).padStart(2, '0')}`;
/** '10:30:00' from the database to '10:30' */
export const hhmm = (t) => (t ? t.slice(0, 5) : null);
/** Minutes from now until an India date and time (negative if it has passed). */
export function minutesUntil(date, time) {
  const at = Date.parse(`${date}T${time}:00Z`) - OFFSET_MS;
  return (at - Date.now()) / 60_000;
}
