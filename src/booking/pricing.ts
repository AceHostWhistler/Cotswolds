import { DayType, Period, RATES, WEEKEND_DAYS } from './config';
import { addDays, weekdayOf } from './time';

/**
 * Date-based pricing. Special dates beat everything else; holidays get weekend rates.
 * Prices are per 4-hour block, before GST, and the same for morning and evening
 * unless the rule says otherwise.
 */

/** The nth given weekday (0 = Sunday) of a month, as YYYY-MM-DD. */
function nthWeekday(year: number, month: number, weekday: number, n: number): string {
  let d = `${year}-${String(month).padStart(2, '0')}-01`;
  let seen = 0;
  for (;;) {
    if (weekdayOf(d) === weekday && ++seen === n) return d;
    d = addDays(d, 1);
  }
}

/** Easter Sunday (Gregorian), as YYYY-MM-DD. */
function easter(year: number): string {
  const a = year % 19, b = Math.floor(year / 100), c = year % 100;
  const d = Math.floor(b / 4), e = b % 4, f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3);
  const h = (19 * a + b - d - g + 15) % 30, i = Math.floor(c / 4), k = c % 4;
  const l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451);
  const month = Math.floor((h + l - 7 * m + 114) / 31), day = ((h + l - 7 * m + 114) % 31) + 1;
  return `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

/** BC statutory holidays plus other big nights out, all charged weekend rates. */
export function holidaysOf(year: number): Record<string, string> {
  const ymd = (m: number, d: number) => `${year}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
  // Victoria Day: the Monday before May 25.
  let victoria = ymd(5, 24);
  while (weekdayOf(victoria) !== 1) victoria = addDays(victoria, -1);
  return {
    [ymd(1, 1)]: "New Year's Day",
    [nthWeekday(year, 2, 1, 3)]: 'Family Day',
    [addDays(easter(year), -2)]: 'Good Friday',
    [victoria]: 'Victoria Day',
    [ymd(7, 1)]: 'Canada Day',
    [nthWeekday(year, 8, 1, 1)]: 'BC Day',
    [nthWeekday(year, 9, 1, 1)]: 'Labour Day',
    [ymd(9, 30)]: 'Truth and Reconciliation Day',
    [nthWeekday(year, 10, 1, 2)]: 'Thanksgiving',
    [ymd(10, 31)]: 'Halloween',
    [ymd(11, 11)]: 'Remembrance Day',
    [ymd(12, 24)]: 'Christmas Eve',
    [ymd(12, 25)]: 'Christmas Day',
    [ymd(12, 26)]: 'Boxing Day',
  };
}

/** Fixed prices for special dates, checked in order. */
export const SPECIAL_DATES: { label: string; price: number; matches: (date: string) => boolean }[] = [
  // The Super Bowl is played on the second Sunday of February.
  { label: 'Super Bowl Sunday', price: 5000, matches: (d) => d === nthWeekday(Number(d.slice(0, 4)), 2, 0, 2) },
  { label: "New Year's Eve", price: 3500, matches: (d) => d.slice(5) === '12-31' },
  { label: "Valentine's Day", price: 3000, matches: (d) => d.slice(5) === '02-14' },
  { label: 'December weekend', price: 3000, matches: (d) => d.slice(5, 7) === '12' && WEEKEND_DAYS.includes(weekdayOf(d)) },
];

export type Rate = { amount: number; label: string; dayType: DayType; special: boolean };

/** What a 4-hour block costs on this date and period, with a label for the receipt. */
export function rateFor(date: string, period: Period): Rate {
  const periodLabel = period === 'morning' ? 'morning/lunch' : 'evening';
  const special = SPECIAL_DATES.find((s) => s.matches(date));
  if (special) return { amount: special.price, label: `${special.label} ${periodLabel}`, dayType: 'weekend', special: true };
  const holiday = holidaysOf(Number(date.slice(0, 4)))[date];
  if (holiday) return { amount: RATES.weekend[period], label: `${holiday} ${periodLabel} (weekend rate)`, dayType: 'weekend', special: true };
  const dayType: DayType = WEEKEND_DAYS.includes(weekdayOf(date)) ? 'weekend' : 'weekday';
  return { amount: RATES[dayType][period], label: `${dayType === 'weekend' ? 'Weekend' : 'Weekday'} ${periodLabel}`, dayType, special: false };
}
