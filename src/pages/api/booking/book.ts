import type { NextApiRequest, NextApiResponse } from 'next';
import { z } from 'zod';
import { quote, slotState, overlaps, normalizeExtras } from '@/booking/slots';
import { formatMoment } from '@/booking/time';
import { outlookBusy, outlookConfigured } from '@/booking/server/outlook';
import {
  authorizePayment,
  cancelOrder,
  cancelPayment,
  completePayment,
  createOrder,
  orderInterval,
  squareConfigured,
  SquareError,
  websiteOrders,
  type Guest,
} from '@/booking/server/square';
import { sendBookingEmails } from '@/booking/server/email';
import { offerKeyValid } from '@/booking/server/offer';

/**
 * POST /api/booking/book
 *
 * 1. Re-price the slot on the server and check it is still free (Outlook, fresh, plus website orders).
 * 2. Create a Square order and authorize the card without capturing.
 * 3. Check again for a booking that raced ours; if one won, release the card and stop.
 * 4. Capture the payment, then email the guest and Reel Room (with an Outlook invite).
 */

const Body = z.object({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  time: z.string().regex(/^\d{2}:\d{2}$/),
  extras: z
    .object({ extraHours: z.number().optional(), setup: z.boolean().optional(), dcp: z.boolean().optional(), photoBooth: z.number().int().optional(), minSpend: z.number().int().optional() })
    .optional(),
  expectedTotal: z.number(),
  sourceId: z.string().min(1).max(500),
  verificationToken: z.string().max(2000).optional(),
  guest: z.object({
    name: z.string().trim().min(2).max(120),
    email: z.string().trim().email().max(200),
    phone: z.string().trim().min(7).max(40),
    company: z.string().trim().max(120).optional(),
    eventType: z.string().trim().min(1).max(80),
    headcount: z.string().trim().min(1).max(20),
    notes: z.string().trim().max(2000).optional(),
  }),
  acceptedTerms: z.literal(true),
  offerKey: z.string().max(200).optional(),
});

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });
  if (!squareConfigured() || !outlookConfigured()) return res.status(503).json({ error: 'Online payments are not set up yet. Please email info@reelroom.ca to book.' });

  const parsed = Body.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'Please check your details and try again.' });
  const body = parsed.data;
  const guest = body.guest as Guest;
  const extras = normalizeExtras(body.extras);
  if (extras.minSpend && !offerKeyValid(body.offerKey)) {
    return res.status(400).json({ error: 'Minimum spend packages are only available through a private booking link.' });
  }
  const q = quote(body.date, body.time, extras);
  if (!q) return res.status(400).json({ error: 'That start time is not available.' });
  if (Math.abs(q.total - body.expectedTotal) > 0.005) {
    return res.status(409).json({ error: 'Prices changed while you were booking. Please review the new total.' });
  }

  const block = { start: q.blockStart.getTime(), end: q.blockEnd.getTime() };
  const day = 86_400_000;

  // 1. Is it still free?
  try {
    const [outlook, orders] = await Promise.all([
      outlookConfigured() ? outlookBusy(block.start - day, block.end + day, true) : Promise.resolve([]),
      websiteOrders(),
    ]);
    const state = slotState(q, [...outlook, ...orders.map(orderInterval)]);
    if (state !== 'open') {
      const msg =
        state === 'too-soon'
          ? 'That time is too soon to book online. Please email info@reelroom.ca.'
          : state === 'out-of-range'
            ? 'That date is too far ahead to book online.'
            : 'Sorry, that time was just booked. Please pick another time.';
      return res.status(409).json({ error: msg, taken: state === 'booked' });
    }
  } catch (e) {
    console.error('[booking] availability check failed', e);
    return res.status(502).json({ error: 'We could not check the calendar just now. Your card was not charged. Please try again.' });
  }

  // 2. Order + card authorization.
  let order;
  try {
    order = await createOrder(q, guest, extras);
  } catch (e) {
    console.error('[booking] create order failed', e);
    return res.status(502).json({ error: 'We could not start your booking. Your card was not charged. Please try again.' });
  }
  if (Math.abs(order.total_money.amount - Math.round(q.total * 100)) > 1) {
    console.error('[booking] Square total differs from quote', order.id, order.total_money, q.total);
    await cancelOrder(order);
    return res.status(500).json({ error: 'Something went wrong pricing your booking. Your card was not charged.' });
  }

  const note = `Reel Room ${formatMoment(q.start)} · ${q.hours}h · ${guest.name}`;
  let payment;
  try {
    payment = await authorizePayment(order, body.sourceId, body.verificationToken, guest, note);
  } catch (e) {
    await cancelOrder(order);
    const declined = e instanceof SquareError && e.errors.some((x) => x.category === 'PAYMENT_METHOD_ERROR');
    console.error('[booking] card authorization failed', e);
    return res.status(402).json({
      error: declined
        ? `Your card was declined${e instanceof SquareError && e.message ? ` (${e.message})` : ''}. Please try another card.`
        : 'We could not process your card. You were not charged. Please try again.',
    });
  }

  // 3. Did someone else get there first?
  try {
    const others = (await websiteOrders()).filter((o) => o.id !== order.id && overlaps(block, orderInterval(o)));
    const mine = Date.parse(order.created_at);
    const beaten = others.some(
      (o) => o.state === 'COMPLETED' || Date.parse(o.created_at) < mine || (Date.parse(o.created_at) === mine && o.id < order.id),
    );
    if (beaten) {
      await cancelPayment(payment.id);
      await cancelOrder(order);
      return res.status(409).json({ error: 'Sorry, that time was just booked by someone else. Your card was not charged.', taken: true });
    }
  } catch (e) {
    console.error('[booking] race check failed; continuing', e);
  }

  // 4. Capture.
  let done;
  try {
    done = await completePayment(payment.id);
  } catch (e) {
    console.error('[booking] capture failed', payment.id, e);
    await cancelPayment(payment.id);
    await cancelOrder(order);
    return res.status(502).json({ error: 'We could not finish your payment. Your card was not charged. Please try again.' });
  }

  try {
    await sendBookingEmails(q, extras, guest, order.id, done.receipt_url);
  } catch (e) {
    console.error('[booking] emails failed for order', order.id, e);
  }

  return res.status(200).json({
    ok: true,
    orderId: order.id,
    receiptUrl: done.receipt_url,
    start: q.start.toISOString(),
    end: q.end.toISOString(),
    total: q.total,
  });
}
