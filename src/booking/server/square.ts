import { randomUUID } from 'crypto';
import { CURRENCY, GST_PERCENT } from '../config';
import type { Interval, Quote } from '../slots';

/**
 * Square, called over its REST API.
 *
 * Env:
 *   SQUARE_ACCESS_TOKEN               from the Square Developer app (sandbox or production)
 *   NEXT_PUBLIC_SQUARE_ENVIRONMENT    "sandbox" (default) or "production"
 *   NEXT_PUBLIC_SQUARE_APPLICATION_ID used by the card form on the page
 *   NEXT_PUBLIC_SQUARE_LOCATION_ID    the Reel Room location
 *
 * Website bookings are stored as Square orders (source "Reel Room website"), so the
 * site needs no database: those orders are also what blocks booked time on the calendar.
 */

export const ORDER_SOURCE = 'Reel Room website';
const SQUARE_VERSION = '2025-01-23';
/** An unpaid order this young may still be mid-checkout, so it holds its time. */
const OPEN_ORDER_HOLD_MS = 15 * 60_000;

export function squareConfigured(): boolean {
  return !!(process.env.SQUARE_ACCESS_TOKEN && process.env.NEXT_PUBLIC_SQUARE_LOCATION_ID && process.env.NEXT_PUBLIC_SQUARE_APPLICATION_ID);
}

function baseUrl() {
  return process.env.NEXT_PUBLIC_SQUARE_ENVIRONMENT === 'production'
    ? 'https://connect.squareup.com'
    : 'https://connect.squareupsandbox.com';
}

export const locationId = () => process.env.NEXT_PUBLIC_SQUARE_LOCATION_ID as string;

export class SquareError extends Error {
  constructor(message: string, public status: number, public errors: { code?: string; detail?: string; category?: string }[] = []) {
    super(message);
  }
}

async function square<T>(method: string, path: string, body?: unknown): Promise<T> {
  const res = await fetch(`${baseUrl()}${path}`, {
    method,
    headers: {
      Authorization: `Bearer ${process.env.SQUARE_ACCESS_TOKEN}`,
      'Square-Version': SQUARE_VERSION,
      'Content-Type': 'application/json',
    },
    body: body === undefined ? undefined : JSON.stringify(body),
    cache: 'no-store',
  });
  const json = (await res.json().catch(() => ({}))) as any;
  if (!res.ok) {
    const errors = json.errors || [];
    throw new SquareError(errors.map((e: any) => e.detail || e.code).join('; ') || `Square ${res.status}`, res.status, errors);
  }
  return json as T;
}

const cents = (dollars: number) => Math.round(dollars * 100);

type Money = { amount: number; currency: string };
export type SquareOrder = {
  id: string;
  version: number;
  state: 'OPEN' | 'COMPLETED' | 'CANCELED' | 'DRAFT';
  created_at: string;
  metadata?: Record<string, string>;
  total_money: Money;
  net_amounts?: { total_money?: Money };
  refunds?: unknown[];
};

export type Guest = {
  name: string;
  email: string;
  phone: string;
  company?: string;
  eventType: string;
  headcount: string;
  notes?: string;
};

/** Order for a booking. Metadata holds what is needed to block time and contact the guest. */
export async function createOrder(q: Quote, guest: Guest, extras: { setup: boolean; dcp: boolean; photoBooth: number; extraHours: number; minSpend: number }) {
  const addons = [
    extras.extraHours ? `+${extras.extraHours}h` : '',
    extras.setup ? 'setup' : '',
    extras.dcp ? 'DCP' : '',
    extras.photoBooth ? `photo booth ${extras.photoBooth}h` : '',
    extras.minSpend ? `prepaid bar credit $${extras.minSpend} (private link)` : '',
  ].filter(Boolean);
  const discounts = q.lines.filter((l) => l.amount < 0);
  // Bar credit carries no GST, so tax and discount are applied per line instead of to the whole order.
  const perLine = q.lines.some((l) => l.taxable === false);
  const { order } = await square<{ order: SquareOrder }>('POST', '/v2/orders', {
    idempotency_key: randomUUID(),
    order: {
      location_id: locationId(),
      reference_id: `RR-${q.date}-${q.time.replace(':', '')}`,
      source: { name: ORDER_SOURCE },
      metadata: {
        blockStart: q.blockStart.toISOString(),
        blockEnd: q.blockEnd.toISOString(),
        start: q.start.toISOString(),
        hours: String(q.hours),
        addons: addons.join(', ').slice(0, 255) || 'none',
        name: guest.name.slice(0, 255),
        email: guest.email.slice(0, 255),
        phone: guest.phone.slice(0, 255),
        booking: `${guest.eventType} · ${guest.headcount} people`.slice(0, 255),
      },
      line_items: q.lines
        .filter((l) => l.amount > 0)
        .map((l) => ({
          name: l.label.slice(0, 500),
          quantity: '1',
          base_price_money: { amount: cents(l.amount), currency: CURRENCY },
          ...(perLine && l.taxable !== false ? { applied_taxes: [{ tax_uid: 'gst' }] } : {}),
          ...(perLine && l.key === 'rental' && discounts.length ? { applied_discounts: discounts.map((d) => ({ discount_uid: d.key })) } : {}),
        })),
      ...(discounts.length
        ? {
            discounts: discounts.map((l) => ({
              uid: l.key,
              name: l.label.slice(0, 255),
              type: 'FIXED_AMOUNT',
              amount_money: { amount: cents(-l.amount), currency: CURRENCY },
              scope: perLine ? 'LINE_ITEM' : 'ORDER',
            })),
          }
        : {}),
      taxes: [{ uid: 'gst', name: 'GST', percentage: String(GST_PERCENT), scope: perLine ? 'LINE_ITEM' : 'ORDER', type: 'ADDITIVE' }],
    },
  });
  return order;
}

export async function cancelOrder(order: SquareOrder) {
  try {
    await square('PUT', `/v2/orders/${order.id}`, {
      idempotency_key: randomUUID(),
      order: { location_id: locationId(), version: order.version, state: 'CANCELED' },
    });
  } catch (e) {
    console.error('[booking] could not cancel order', order.id, e);
  }
}

export type SquarePayment = { id: string; status: string; receipt_url?: string; order_id?: string };

/** Authorizes the card for the order total without capturing it yet. */
export async function authorizePayment(order: SquareOrder, sourceId: string, verificationToken: string | undefined, guest: Guest, note: string) {
  const { payment } = await square<{ payment: SquarePayment }>('POST', '/v2/payments', {
    idempotency_key: randomUUID(),
    source_id: sourceId,
    verification_token: verificationToken || undefined,
    amount_money: order.total_money,
    order_id: order.id,
    location_id: locationId(),
    autocomplete: false,
    buyer_email_address: guest.email,
    note: note.slice(0, 500),
    reference_id: order.id.slice(0, 40),
  });
  return payment;
}

export async function completePayment(paymentId: string) {
  const { payment } = await square<{ payment: SquarePayment }>('POST', `/v2/payments/${paymentId}/complete`, {});
  return payment;
}

export async function cancelPayment(paymentId: string) {
  try {
    await square('POST', `/v2/payments/${paymentId}/cancel`, {});
  } catch (e) {
    console.error('[booking] could not cancel payment', paymentId, e);
  }
}

/** Website orders that hold time: paid ones, and unpaid ones still mid-checkout. */
export async function websiteOrders(): Promise<SquareOrder[]> {
  const out: SquareOrder[] = [];
  let cursor: string | undefined;
  const since = new Date(Date.now() - 520 * 86_400_000).toISOString();
  do {
    const res = await square<{ orders?: SquareOrder[]; cursor?: string }>('POST', '/v2/orders/search', {
      location_ids: [locationId()],
      cursor,
      limit: 500,
      query: {
        filter: {
          source_filter: { source_names: [ORDER_SOURCE] },
          state_filter: { states: ['OPEN', 'COMPLETED'] },
          date_time_filter: { created_at: { start_at: since } },
        },
        sort: { sort_field: 'CREATED_AT', sort_order: 'DESC' },
      },
    });
    out.push(...(res.orders || []));
    cursor = res.cursor;
  } while (cursor);
  const now = Date.now();
  // A fully refunded booking frees its time again.
  const refunded = (o: SquareOrder) => !!o.refunds?.length && (o.net_amounts?.total_money?.amount ?? 1) <= 0;
  return out.filter(
    (o) =>
      o.metadata?.blockStart &&
      !refunded(o) &&
      (o.state === 'COMPLETED' || now - Date.parse(o.created_at) < OPEN_ORDER_HOLD_MS),
  );
}

export function orderInterval(o: SquareOrder): Interval {
  return { start: Date.parse(o.metadata!.blockStart), end: Date.parse(o.metadata!.blockEnd) };
}
