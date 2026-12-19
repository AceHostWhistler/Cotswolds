/**
 * Reel Room booking rules and prices. Shared by the booking page and the booking API.
 *
 * Every price is in dollars, before 5% GST. Rental prices already include the card fee,
 * the on-site manager and cleaning.
 */

export const CURRENCY = 'CAD';
export const GST_PERCENT = 5;

/** A rental is one 4-hour block. */
export const BLOCK_HOURS = 4;

/** "Weekend" means Friday and Saturday starts (0 = Sunday). Sunday is priced as a weekday. */
export const WEEKEND_DAYS = [5, 6];

export type Period = 'morning' | 'evening';
export type DayType = 'weekday' | 'weekend';

export const RATES: Record<DayType, Record<Period, number>> = {
  weekday: { morning: 2000, evening: 2350 },
  weekend: { morning: 2200, evening: 2850 },
};

/** Start times offered, every 30 minutes, in Vancouver time ("HH:MM", inclusive). */
export const START_WINDOWS: Record<Period, { first: string; last: string; label: string }> = {
  morning: { first: '07:00', last: '12:00', label: 'Morning / lunch' },
  evening: { first: '17:00', last: '20:30', label: 'Evening' },
};
export const START_STEP_MINUTES = 30;

/** How soon and how far ahead guests can book online. */
export const MIN_NOTICE_HOURS = 48;
export const MAX_MONTHS_AHEAD = 16;

export const ADDONS = {
  extraHourRate: 400,
  maxExtraHours: 4,
  /** DCP is hired for the whole booking, charged per hour. */
  dcpHourlyRate: 50,
  /** Free setup time, blocked on the calendar before the start time. */
  setupMinutes: 30,
  /** Photo booth with photos included: hours offered and the flat price for each. */
  photoBoothOptions: [
    { hours: 2, price: 700 },
    { hours: 4, price: 1000 },
  ],
};

/**
 * Minimum bar spend packages, offered only through the private booking link
 * (/private-booking/<MIN_SPEND_LINK_KEY>), never on the public site. The guest prepays the
 * bar spend with the booking as bar credit (no GST added here; drinks are taxed on the bar
 * tab), and gets a discount on the studio rental fee (rental block plus extra hours) and champagne.
 */
export const MIN_SPEND_TIERS = [
  { spend: 3500, discountPercent: 10, champagne: 1 },
  { spend: 5000, discountPercent: 15, champagne: 1 },
  { spend: 7500, discountPercent: 20, champagne: 2 },
];

export const CONTACT_EMAIL = 'info@reelroom.ca';
