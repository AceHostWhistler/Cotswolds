import nodemailer from 'nodemailer';
import { CONTACT_EMAIL } from '../config';
import { money, type Extras, type Quote } from '../slots';
import { agreementHtml, buildAgreement } from '../agreement';
import { formatClock, formatMoment } from '../time';
import type { Guest } from './square';

/**
 * Booking emails, sent through the site's existing Gmail login (env SMTP_USER, SMTP_PASSWORD).
 * The Reel Room copy (env BOOKING_NOTIFY_EMAIL, default info@reelroom.ca) carries a calendar
 * invite, so the booking can be added to the Outlook calendar in one click.
 */

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);
const icsText = (s: string) => s.replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n');
const icsDate = (d: Date) => d.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');

function transporter() {
  return nodemailer.createTransport({
    service: 'gmail',
    auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASSWORD },
  });
}

function invite(q: Quote, guest: Guest, orderId: string, organizer: string, attendee: string) {
  const description = [
    `Guest: ${guest.name}${guest.company ? ` (${guest.company})` : ''}`,
    `Email: ${guest.email}`,
    `Phone: ${guest.phone}`,
    `Booking type: ${guest.eventType}, ${guest.headcount} people`,
    `Rental: ${formatMoment(q.start)} – ${formatClock(q.end)}`,
    ...q.lines.map((l) => `${l.label}: ${l.note && !l.amount ? l.note : money(l.amount)}`),
    `GST: ${money(q.gst)}`,
    `Paid: ${money(q.total)}`,
    guest.notes ? `Notes: ${guest.notes}` : '',
    `Square order: ${orderId}`,
  ]
    .filter(Boolean)
    .join('\n');
  return [
    'BEGIN:VCALENDAR',
    'PRODID:-//Reel Room//Website booking//EN',
    'VERSION:2.0',
    'METHOD:REQUEST',
    'BEGIN:VEVENT',
    `UID:${orderId}@reelroom.ca`,
    `DTSTAMP:${icsDate(new Date())}`,
    `DTSTART:${icsDate(q.blockStart)}`,
    `DTEND:${icsDate(q.blockEnd)}`,
    `SUMMARY:${icsText(`Booking (website, paid) – ${guest.name}`)}`,
    `DESCRIPTION:${icsText(description)}`,
    `ORGANIZER;CN=Reel Room website:mailto:${organizer}`,
    `ATTENDEE;ROLE=REQ-PARTICIPANT;PARTSTAT=NEEDS-ACTION;RSVP=TRUE:mailto:${attendee}`,
    'STATUS:CONFIRMED',
    'TRANSP:OPAQUE',
    'END:VEVENT',
    'END:VCALENDAR',
  ].join('\r\n');
}

function summaryHtml(q: Quote, guest: Guest) {
  const rows = q.lines
    .map((l) => `<tr><td style="padding:4px 12px 4px 0">${esc(l.label)}</td><td align="right">${l.note && !l.amount ? esc(l.note) : money(l.amount)}</td></tr>`)
    .join('');
  return `
    <p><strong>${esc(formatMoment(q.start))}</strong> to ${esc(formatClock(q.end))} (${q.hours} hours)${
      q.blockStart < q.start ? `<br/>Setup from ${esc(formatClock(q.blockStart))}` : ''
    }</p>
    <table style="border-collapse:collapse;font-size:14px">${rows}
      <tr><td style="padding:4px 12px 4px 0">GST (5%)</td><td align="right">${money(q.gst)}</td></tr>
      <tr><td style="padding:8px 12px 4px 0"><strong>Total paid</strong></td><td align="right"><strong>${money(q.total)}</strong></td></tr>
    </table>
    <p>Booking type: ${esc(guest.eventType)} · ${esc(guest.headcount)} people</p>`;
}

export async function sendBookingEmails(q: Quote, extras: Extras, guest: Guest, orderId: string, receiptUrl?: string) {
  const from = process.env.SMTP_USER;
  if (!from || !process.env.SMTP_PASSWORD) {
    console.error('[booking] SMTP_USER / SMTP_PASSWORD not set; booking emails not sent for order', orderId);
    return;
  }
  const notify = process.env.BOOKING_NOTIFY_EMAIL || CONTACT_EMAIL;
  const agreement = agreementHtml(buildAgreement(q, extras, guest), guest.name, new Date());
  const mail = transporter();
  const results = await Promise.allSettled([
    mail.sendMail({
      from: `"Reel Room website" <${from}>`,
      to: notify,
      replyTo: guest.email,
      subject: `New paid booking: ${formatMoment(q.start)} – ${guest.name}`,
      html: `<h2>New website booking (paid)</h2>
        ${summaryHtml(q, guest)}
        <p>${esc(guest.name)}${guest.company ? ` · ${esc(guest.company)}` : ''}<br/>
        <a href="mailto:${esc(guest.email)}">${esc(guest.email)}</a> · ${esc(guest.phone)}</p>
        ${guest.notes ? `<p><strong>Notes:</strong><br/>${esc(guest.notes).replace(/\n/g, '<br/>')}</p>` : ''}
        <p style="color:#666;font-size:12px">Square order ${esc(orderId)}. The attached invite adds this booking to the Outlook calendar.</p>
        ${agreement}`,
      icalEvent: { method: 'REQUEST', filename: 'reel-room-booking.ics', content: invite(q, guest, orderId, from, notify) },
    }),
    mail.sendMail({
      from: `"The Reel Room" <${from}>`,
      to: guest.email,
      replyTo: CONTACT_EMAIL,
      subject: `Your Reel Room booking is confirmed – ${formatMoment(q.start)}`,
      html: `<p>Hi ${esc(guest.name.split(' ')[0])},</p>
        <p>Thanks for booking the Reel Room. Your time is reserved and payment has been received.</p>
        ${summaryHtml(q, guest)}
        ${receiptUrl ? `<p><a href="${esc(receiptUrl)}">View your Square receipt</a></p>` : ''}
        <p>We'll be in touch to introduce you to our catering and bar team and help plan your booking.
        Questions anytime: <a href="mailto:${CONTACT_EMAIL}">${CONTACT_EMAIL}</a>.</p>
        <p>The Reel Room · Mount Pleasant, Vancouver</p>
        <p>Your rental agreement for this booking is below for your records.</p>
        ${agreement}`,
    }),
  ]);
  results.forEach((r) => r.status === 'rejected' && console.error('[booking] email failed for order', orderId, r.reason));
}
