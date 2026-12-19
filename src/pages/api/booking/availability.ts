import type { NextApiRequest, NextApiResponse } from 'next';
import { addDays, zonedTimeToUtc } from '@/booking/time';
import { bookableRange } from '@/booking/slots';
import { busyTime } from '@/booking/server/availability';
import { squareConfigured } from '@/booking/server/square';
import { outlookConfigured } from '@/booking/server/outlook';

/**
 * GET /api/booking/availability?from=YYYY-MM-DD&to=YYYY-MM-DD
 * Busy time only (start/end), never what the event is.
 */
export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'GET') return res.status(405).json({ error: 'Method not allowed' });
  const range = bookableRange();
  const from = typeof req.query.from === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(req.query.from) ? req.query.from : range.first;
  let to = typeof req.query.to === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(req.query.to) ? req.query.to : addDays(from, 41);
  if (to < from || to > addDays(from, 62)) to = addDays(from, 41);

  // Without the Outlook calendar the site can't tell what's free, so online booking stays closed.
  if (!outlookConfigured()) {
    return res.status(200).json({ from, to, range, busy: [], paymentsReady: false, calendarReady: false });
  }

  try {
    // Pad a day either side so late-night bookings and setup time are seen.
    const start = zonedTimeToUtc(addDays(from, -1), '00:00').getTime();
    const end = zonedTimeToUtc(addDays(to, 2), '00:00').getTime();
    const busy = await busyTime(start, end);
    res.setHeader('Cache-Control', 'no-store');
    return res.status(200).json({ from, to, range, busy, paymentsReady: squareConfigured(), calendarReady: true });
  } catch (e) {
    console.error('[booking] availability failed', e);
    return res.status(502).json({ error: 'We could not load the calendar just now. Please try again shortly.' });
  }
}
