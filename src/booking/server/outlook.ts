import ical, { type VEvent } from 'node-ical';
import type { Interval } from '../slots';
import { vancouverOffsetMinutes, zonedTimeToUtc } from '../time';

/**
 * Busy time from the Reel Room Outlook calendar, read from its published .ics link
 * (env OUTLOOK_ICS_URL). Everything on the calendar blocks the room, whatever its
 * free/busy setting: all-day events block their whole day(s). Titles are never kept.
 */

const CACHE_MS = 2 * 60_000;
let cache: { at: number; busy: Interval[] } | null = null;

export function outlookConfigured(): boolean {
  return !!process.env.OUTLOOK_ICS_URL;
}

/**
 * Rewrites times stored in Vancouver time as UTC. Outlook's "British Columbia Standard Time"
 * zone is UTC-7 all year, which older Node.js time-zone data gets wrong in winter.
 */
const BC_ZONES = /^(British Columbia Standard Time|America\/Vancouver)$/i;
export function normalizeBcTimes(icsText: string): string {
  return icsText.replace(
    /^(DTSTART|DTEND|RECURRENCE-ID|EXDATE)((?:;[^:;\r\n]+)*);TZID="?([^:;"\r\n]+)"?((?:;[^:;\r\n]+)*):([0-9T,]+)\r?$/gm,
    (line, prop, pre, tzid, post, values) => {
      if (!BC_ZONES.test(tzid)) return line;
      const utc = String(values)
        .split(',')
        .map((v: string) => {
          const m = /^(\d{4})(\d{2})(\d{2})T(\d{2})(\d{2})(\d{2})$/.exec(v);
          if (!m) return v;
          const wall = Date.UTC(+m[1], +m[2] - 1, +m[3], +m[4], +m[5], +m[6]);
          let t = wall - vancouverOffsetMinutes(wall) * 60_000;
          t = wall - vancouverOffsetMinutes(t) * 60_000;
          return new Date(t).toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
        })
        .join(',');
      return `${prop}${pre}${post}:${utc}`;
    },
  );
}

export function parseBusy(icsText: string, from: number, to: number): Interval[] {
  const data = ical.sync.parseICS(normalizeBcTimes(icsText));
  const busy: Interval[] = [];
  for (const item of Object.values(data)) {
    if (!item || item.type !== 'VEVENT') continue;
    const ev = item as VEvent;
    if (String(ev.status || '').toUpperCase() === 'CANCELLED') continue;
    if (!ev.start) continue;
    // All-day dates come back as midnight in the server's own time zone; re-anchor them to Vancouver days.
    const allDay = ev.datetype === 'date';
    const at = (d: Date) =>
      allDay
        ? zonedTimeToUtc(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`, '00:00').getTime()
        : d.getTime();
    const push = (s: Date, e: Date | undefined) => {
      const start = at(s);
      const end = e ? at(e) : allDay ? start + 86_400_000 : start + 1;
      busy.push({ start, end: Math.max(end, start + 1) });
    };
    if (ev.rrule) {
      const length = ev.end ? ev.end.getTime() - ev.start.getTime() : 0;
      const occurrences = ical.expandRecurringEvent(ev, {
        from: new Date(from - 7 * 86_400_000),
        to: new Date(to),
      });
      for (const o of occurrences) push(o.start, o.end ?? new Date(o.start.getTime() + length));
    } else {
      push(ev.start, ev.end);
    }
  }
  return busy.filter((b) => b.end > from && b.start < to);
}

/** Busy intervals between `from` and `to`. `fresh` skips the short cache (used when booking). */
export async function outlookBusy(from: number, to: number, fresh = false): Promise<Interval[]> {
  const url = process.env.OUTLOOK_ICS_URL;
  if (!url) throw new Error('OUTLOOK_ICS_URL is not set');
  if (!fresh && cache && Date.now() - cache.at < CACHE_MS) {
    return cache.busy.filter((b) => b.end > from && b.start < to);
  }
  const res = await fetch(url, { cache: 'no-store' });
  if (!res.ok) throw new Error(`Outlook calendar returned ${res.status}`);
  const text = await res.text();
  // Cache a wide window so month-to-month browsing reuses one download.
  const now = Date.now();
  const all = parseBusy(text, now - 86_400_000, now + 520 * 86_400_000);
  cache = { at: now, busy: all };
  return all.filter((b) => b.end > from && b.start < to);
}
