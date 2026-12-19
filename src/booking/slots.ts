import {
  ADDONS,
  BLOCK_HOURS,
  DayType,
  GST_PERCENT,
  MAX_MONTHS_AHEAD,
  MIN_NOTICE_HOURS,
  MIN_SPEND_TIERS,
  Period,
  START_STEP_MINUTES,
  START_WINDOWS,
} from './config';
import { addDays, minutesToTime, timeToMinutes, zonedDateKey, zonedTimeToUtc } from './time';
import { rateFor } from './pricing';

export type Extras = {
  extraHours: number;
  setup: boolean;
  dcp: boolean;
  /** Photo booth hours: 0 (none) or one of ADDONS.photoBoothOptions. */
  photoBooth: number;
  /** Minimum bar spend committed to: 0 (none) or one of MIN_SPEND_TIERS. */
  minSpend: number;
};

export const NO_EXTRAS: Extras = { extraHours: 0, setup: false, dcp: false, photoBooth: 0, minSpend: 0 };

/** A time range in milliseconds since the epoch, end exclusive. */
export type Interval = { start: number; end: number };

/** amount is negative for discounts. note replaces the price when amount is 0. taxable false = no GST. */
export type QuoteLine = { key: string; label: string; amount: number; note?: string; taxable?: boolean };

export type Quote = {
  date: string;
  time: string;
  period: Period;
  dayType: DayType;
  hours: number;
  lines: QuoteLine[];
  subtotal: number;
  gst: number;
  total: number;
  /** Guest's rental time. */
  start: Date;
  end: Date;
  /** Time held on the calendar: rental time plus setup. */
  blockStart: Date;
  blockEnd: Date;
};

/** Weekend for Fri/Sat, holidays and special dates (used for calendar shading). */
export function dayTypeOf(date: string): DayType {
  return rateFor(date, 'evening').dayType;
}

export function startTimes(period: Period): string[] {
  const { first, last } = START_WINDOWS[period];
  const out: string[] = [];
  for (let t = timeToMinutes(first); t <= timeToMinutes(last); t += START_STEP_MINUTES) out.push(minutesToTime(t));
  return out;
}

export function periodOf(time: string): Period | null {
  for (const period of ['morning', 'evening'] as Period[]) if (startTimes(period).includes(time)) return period;
  return null;
}

export function photoBoothOption(hours: number) {
  return ADDONS.photoBoothOptions.find((o) => o.hours === hours);
}

export function minSpendTier(spend: number) {
  return MIN_SPEND_TIERS.find((t) => t.spend === spend);
}

export function champagneText(bottles: number) {
  return `${bottles === 1 ? 'a' : bottles} complimentary 1.5L bottle${bottles === 1 ? '' : 's'} of champagne`;
}

export function normalizeExtras(raw: Partial<Extras> | undefined): Extras {
  const n = Math.floor(Number(raw?.extraHours ?? 0));
  return {
    extraHours: Number.isFinite(n) ? Math.min(Math.max(n, 0), ADDONS.maxExtraHours) : 0,
    setup: !!raw?.setup,
    dcp: !!raw?.dcp,
    photoBooth: photoBoothOption(Number(raw?.photoBooth))?.hours ?? 0,
    minSpend: minSpendTier(Number(raw?.minSpend))?.spend ?? 0,
  };
}

const round2 = (n: number) => Math.round(n * 100) / 100;

/** Round to the nearest whole number, halves to even (how Square rounds tax). */
function roundHalfEven(x: number) {
  const f = Math.floor(x);
  const d = x - f;
  if (Math.abs(d - 0.5) < 1e-9) return f % 2 === 0 ? f : f + 1;
  return Math.round(x);
}

/**
 * GST the way Square works it out when tax is applied per line (orders with untaxed bar
 * credit): each taxable line after its discount, rounded on its own. Discounts sit on the
 * rental line.
 */
function perLineGst(lines: QuoteLine[]) {
  const discount = lines.filter((l) => l.amount < 0).reduce((s, l) => s + l.amount, 0);
  let cents = 0;
  for (const l of lines) {
    if (l.amount <= 0 || l.taxable === false) continue;
    const net = Math.round((l.amount + (l.key === 'rental' ? discount : 0)) * 100);
    cents += roundHalfEven((net * GST_PERCENT) / 100);
  }
  return cents / 100;
}

/** Price and times for a start. Returns null if the start time is not one we offer. */
export function quote(date: string, time: string, extrasIn: Partial<Extras>): Quote | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return null;
  const period = periodOf(time);
  if (!period) return null;
  const extras = normalizeExtras(extrasIn);
  const rate = rateFor(date, period);
  const hours = BLOCK_HOURS + extras.extraHours;

  const lines: QuoteLine[] = [
    {
      key: 'rental',
      label: `${rate.label} rental · ${BLOCK_HOURS} hours (manager & cleaning included)`,
      amount: rate.amount,
    },
  ];
  if (extras.extraHours) {
    lines.push({
      key: 'extraHours',
      label: `Extra time · ${extras.extraHours} hour${extras.extraHours > 1 ? 's' : ''} × $${ADDONS.extraHourRate}`,
      amount: extras.extraHours * ADDONS.extraHourRate,
    });
  }
  const tier = minSpendTier(extras.minSpend);
  if (tier) {
    const rentalFee = rate.amount + extras.extraHours * ADDONS.extraHourRate;
    lines.push({
      key: 'minSpendDiscount',
      label: `Studio rental discount · ${tier.discountPercent}% (minimum bar spend)`,
      amount: -round2((rentalFee * tier.discountPercent) / 100),
    });
  }
  if (extras.dcp) {
    lines.push({ key: 'dcp', label: `DCP · ${hours} hours × $${ADDONS.dcpHourlyRate}`, amount: hours * ADDONS.dcpHourlyRate });
  }
  const booth = photoBoothOption(extras.photoBooth);
  if (booth) {
    lines.push({ key: 'photoBooth', label: `Photo booth · ${booth.hours} hours (photos included)`, amount: booth.price });
  }
  if (tier) {
    lines.push({
      key: 'barCredit',
      label: `Minimum bar spend, prepaid as bar credit · includes ${champagneText(tier.champagne)} (no GST)`,
      amount: tier.spend,
      taxable: false,
    });
  }
  if (extras.setup) {
    lines.push({ key: 'setup', label: `${ADDONS.setupMinutes}-minute setup before start`, amount: 0 });
  }

  const subtotal = round2(lines.reduce((s, l) => s + l.amount, 0));
  const gst = lines.some((l) => l.taxable === false) ? perLineGst(lines) : round2((subtotal * GST_PERCENT) / 100);
  const start = zonedTimeToUtc(date, time);
  const end = new Date(start.getTime() + hours * 3600_000);
  const blockStart = new Date(start.getTime() - (extras.setup ? ADDONS.setupMinutes * 60_000 : 0));
  return {
    date,
    time,
    period,
    dayType: rate.dayType,
    hours,
    lines,
    subtotal,
    gst,
    total: round2(subtotal + gst),
    start,
    end,
    blockStart,
    blockEnd: end,
  };
}

export function overlaps(a: Interval, b: Interval): boolean {
  return a.start < b.end && b.start < a.end;
}

/** First and last bookable calendar dates, as seen from `now`. */
export function bookableRange(now = new Date()): { first: string; last: string } {
  const today = zonedDateKey(now);
  const [y, m, d] = today.split('-').map(Number);
  const lastDate = new Date(Date.UTC(y, m - 1 + MAX_MONTHS_AHEAD, d));
  return { first: today, last: lastDate.toISOString().slice(0, 10) };
}

export type SlotState = 'open' | 'booked' | 'too-soon' | 'out-of-range';

/** Whether a start can be booked, given busy calendar time. */
export function slotState(q: Quote, busy: Interval[], now = new Date()): SlotState {
  const { last } = bookableRange(now);
  if (q.date > last) return 'out-of-range';
  if (q.start.getTime() < now.getTime() + MIN_NOTICE_HOURS * 3600_000) return 'too-soon';
  const block = { start: q.blockStart.getTime(), end: q.blockEnd.getTime() };
  if (busy.some((b) => overlaps(block, b))) return 'booked';
  // One booking per morning and one per evening: anything already in that part of the day closes it.
  const period = periodOf(q.time);
  if (period) {
    const w = PERIOD_SPAN[period];
    const span = { start: zonedTimeToUtc(q.date, w.from).getTime(), end: zonedTimeToUtc(addDays(q.date, w.toNextDay ? 1 : 0), w.to).getTime() };
    if (busy.some((b) => overlaps(span, b))) return 'booked';
  }
  return 'open';
}

/** The part of the day each period covers, for the one-booking-per-period rule. */
const PERIOD_SPAN: Record<Period, { from: string; to: string; toNextDay: boolean }> = {
  morning: { from: '07:00', to: '16:00', toNextDay: false },
  evening: { from: '17:00', to: '02:00', toNextDay: true },
};

/** Every date from `from` to `to`, inclusive. */
export function datesBetween(from: string, to: string): string[] {
  const out: string[] = [];
  for (let d = from; d <= to; d = addDays(d, 1)) out.push(d);
  return out;
}

export function money(n: number): string {
  return n.toLocaleString('en-CA', { style: 'currency', currency: 'CAD', minimumFractionDigits: 2 });
}
