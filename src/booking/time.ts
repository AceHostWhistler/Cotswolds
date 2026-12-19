/**
 * Vancouver time, worked out here rather than by the runtime's time-zone data.
 *
 * British Columbia stopped changing its clocks in 2026: after the March 8, 2026 spring-forward
 * it stays on UTC-7 all year. Up-to-date browsers know this, but older Node.js builds
 * (including the one the site may run on) still switch to UTC-8 in November, which would
 * put server times an hour off from the page. So the rules live here.
 */
const BC_PERMANENT_UTC7_FROM = Date.UTC(2026, 2, 8, 10); // 2026-03-08 02:00 PST

/** n-th Sunday (1-based) of a month, as a UTC date number. */
function nthSunday(year: number, monthIndex: number, n: number): number {
  const firstDow = new Date(Date.UTC(year, monthIndex, 1)).getUTCDay();
  return 1 + ((7 - firstDow) % 7) + (n - 1) * 7;
}

/** Vancouver's offset from UTC in minutes (e.g. -420) at an instant. */
export function vancouverOffsetMinutes(t: number): number {
  if (t >= BC_PERMANENT_UTC7_FROM) return -420;
  const year = new Date(t).getUTCFullYear();
  // Before 2026: daylight time from the 2nd Sunday in March 02:00 PST to the 1st Sunday in November 02:00 PDT.
  const dstStart = Date.UTC(year, 2, nthSunday(year, 2, 2), 10);
  const dstEnd = Date.UTC(year, 10, nthSunday(year, 10, 1), 9);
  return t >= dstStart && t < dstEnd ? -420 : -480;
}

/** Parts of a moment as seen on a wall clock in Vancouver. */
export function zonedParts(date: Date) {
  const w = new Date(date.getTime() + vancouverOffsetMinutes(date.getTime()) * 60_000);
  return {
    year: w.getUTCFullYear(),
    month: w.getUTCMonth() + 1,
    day: w.getUTCDate(),
    hour: w.getUTCHours(),
    minute: w.getUTCMinutes(),
    second: w.getUTCSeconds(),
    weekday: w.getUTCDay(),
  };
}

/** The UTC instant for a Vancouver wall-clock date ("YYYY-MM-DD") and time ("HH:MM"). */
export function zonedTimeToUtc(date: string, time: string): Date {
  const [y, m, d] = date.split('-').map(Number);
  const [hh, mm] = time.split(':').map(Number);
  const wall = Date.UTC(y, m - 1, d, hh, mm);
  let guess = wall - vancouverOffsetMinutes(wall) * 60_000;
  guess = wall - vancouverOffsetMinutes(guess) * 60_000;
  return new Date(guess);
}

/** "YYYY-MM-DD" of a moment in Vancouver. */
export function zonedDateKey(date: Date): string {
  const p = zonedParts(date);
  return `${p.year}-${String(p.month).padStart(2, '0')}-${String(p.day).padStart(2, '0')}`;
}

/** Day of week (0 = Sunday) for a "YYYY-MM-DD" calendar date. */
export function weekdayOf(date: string): number {
  const [y, m, d] = date.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d)).getUTCDay();
}

export function addDays(date: string, days: number): string {
  const [y, m, d] = date.split('-').map(Number);
  const t = new Date(Date.UTC(y, m - 1, d + days));
  return t.toISOString().slice(0, 10);
}

export function minutesToTime(total: number): string {
  return `${String(Math.floor(total / 60)).padStart(2, '0')}:${String(total % 60).padStart(2, '0')}`;
}

export function timeToMinutes(time: string): number {
  const [h, m] = time.split(':').map(Number);
  return h * 60 + m;
}

/** "5:30 pm" style label for "HH:MM". */
export function formatTimeLabel(time: string): string {
  const [h, m] = time.split(':').map(Number);
  const hour = h % 12 === 0 ? 12 : h % 12;
  return `${hour}:${String(m).padStart(2, '0')} ${h < 12 || h === 24 ? 'am' : 'pm'}`;
}

/** Clock time of a moment in Vancouver, e.g. "8:30 pm". */
export function formatClock(date: Date): string {
  const p = zonedParts(date);
  return formatTimeLabel(`${String(p.hour).padStart(2, '0')}:${String(p.minute).padStart(2, '0')}`);
}

/** Label for a moment in Vancouver time, e.g. "Fri, Jan 8, 2027, 5:00 pm". */
export function formatMoment(date: Date): string {
  const wall = new Date(date.getTime() + vancouverOffsetMinutes(date.getTime()) * 60_000);
  const day = new Intl.DateTimeFormat('en-CA', { timeZone: 'UTC', weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' }).format(wall);
  return `${day}, ${formatClock(date)}`;
}

export function formatDateLong(date: string): string {
  const [y, m, d] = date.split('-').map(Number);
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'UTC',
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  }).format(new Date(Date.UTC(y, m - 1, d)));
}
