import type { Interval } from '../slots';
import { outlookBusy, outlookConfigured } from './outlook';
import { orderInterval, squareConfigured, websiteOrders } from './square';

/**
 * All time the room is taken between `from` and `to`: the Outlook calendar plus bookings
 * already made on the website (which may not have reached Outlook yet).
 */
export async function busyTime(from: number, to: number, fresh = false): Promise<Interval[]> {
  const [outlook, orders] = await Promise.all([
    outlookConfigured() ? outlookBusy(from, to, fresh) : Promise.resolve([]),
    squareConfigured() ? websiteOrders() : Promise.resolve([]),
  ]);
  const site = orders.map(orderInterval).filter((b) => b.end > from && b.start < to);
  return [...outlook, ...site];
}
