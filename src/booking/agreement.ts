/**
 * The Venue Rental Agreement for one booking, filled in from what the guest chose.
 * Shown on the payment step and sent with the booking emails. The general version
 * of these terms lives at /terms.
 */
import { ADDONS, BLOCK_HOURS, CONTACT_EMAIL } from './config';
import { Extras, Quote, champagneText, minSpendTier, money, photoBoothOption } from './slots';
import { formatClock, formatDateLong, formatMoment, formatTimeLabel } from './time';

export type Renter = {
  name?: string;
  company?: string;
  email?: string;
  phone?: string;
  eventType?: string;
  headcount?: string;
};

export type AgreementItem = { title?: string; text: string };
export type AgreementSection = { heading: string; items: AgreementItem[]; notice?: AgreementItem };
export type Agreement = {
  intro: string;
  details: { label: string; value: string }[];
  sections: AgreementSection[];
};

export const VENUE_OWNER = 'THE REEL ROOM PRIVATE CINEMA INC.';
export const VENUE_ADDRESS = '120 W 8th Ave, Vancouver, BC';

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`;

export function buildAgreement(q: Quote, extras: Extras, renter: Renter = {}): Agreement {
  const tier = minSpendTier(extras.minSpend);
  const booth = photoBoothOption(extras.photoBooth);
  const venueFee = q.lines.find((l) => l.key === 'rental')?.amount ?? 0;
  const discount = -(q.lines.find((l) => l.key === 'minSpendDiscount')?.amount ?? 0);
  const blank = '________________';

  const details: Agreement['details'] = [
    { label: 'Renter company', value: renter.company?.trim() || 'N/A' },
    { label: 'Authorized signer', value: renter.name?.trim() || blank },
    { label: 'Contact', value: [renter.email?.trim(), renter.phone?.trim()].filter(Boolean).join(' · ') || blank },
    {
      label: 'Event date & time',
      value: `${formatDateLong(q.date)}, ${formatTimeLabel(q.time)} – ${formatClock(q.end)} (${q.hours}-hour rental period${
        extras.extraHours ? `: ${BLOCK_HOURS}-hour block plus ${plural(extras.extraHours, 'extra hour')}` : ''
      })`,
    },
    {
      label: 'Setup / early entry',
      value: extras.setup
        ? `Organizer granted ${ADDONS.setupMinutes}-minute early access (${formatClock(q.blockStart)}) for event setup and decor.`
        : 'No early access booked; setup takes place within the rental period.',
    },
    {
      label: 'Event',
      value: [renter.eventType?.trim(), renter.headcount?.trim() ? `${renter.headcount.trim()} guests` : ''].filter(Boolean).join(' · ') || blank,
    },
    { label: 'Capacity limit', value: 'Theatre seats 40; maximum total venue capacity limited to 75 guests.' },
  ];

  const addons = [
    extras.dcp ? `DCP playback for the full ${q.hours} hours (${money(q.hours * ADDONS.dcpHourlyRate)})` : '',
    booth ? `photo booth for ${booth.hours} hours, photos included (${money(booth.price)})` : '',
  ].filter(Boolean);

  const venue: AgreementItem[] = [
    {
      title: 'Full Venue Fee Required',
      text: `The Venue Owner requires the full venue fee to be paid immediately in order to secure the date and time. This booking's total of ${money(
        q.total
      )} (including ${money(q.gst)} GST) is paid in full at booking. Food & beverage payment will be arranged at a later date under a separate agreement with our catering partner.`,
    },
    {
      title: 'Rental Rates & Coverage',
      text: `The base venue fee of ${money(venueFee)} CAD (+ applicable taxes) covers the exclusive use of the theatre, main bar/lounge area, secondary 3rd floor lounge, dedicated equipment/projector operator fee, and standard post-event cleaning fee (valued at $250).${
        extras.extraHours
          ? ` ${plural(extras.extraHours, 'extra hour')} at $${ADDONS.extraHourRate}/hour (${money(extras.extraHours * ADDONS.extraHourRate)}) ${extras.extraHours === 1 ? 'is' : 'are'} added to the rental period.`
          : ''
      }`,
    },
    {
      title: 'Overtime Charges',
      text: `Delivery, setup, event execution, clean-up, and load-out must occur strictly within the agreed timeframe. Additional hours beyond ${formatClock(
        q.end
      )} will be billed at $${ADDONS.extraHourRate}/hour.`,
    },
  ];
  if (addons.length) venue.push({ title: 'Add-ons Booked', text: `${addons.join('; ')}.`.replace(/^./, (c) => c.toUpperCase()) });
  venue.push({
    title: 'Payment Processing Fees',
    text: 'The Venue Owner is not responsible for any transaction, processing, credit card, wire, or currency conversion fees incurred during payment processing.',
  });

  const food: AgreementItem[] = [
    {
      title: 'In-House Catering Exclusive',
      text: 'No outside food or alcohol is permitted in the venue. All food and beverages must be provided through our licensed catering partner (coordinated with our Director of Food & Beverage).',
    },
    {
      title: 'Staffing Requirements',
      text: 'For liability and guest safety, a minimum of one (1) bartender and one (1) on-site venue manager is required for all events.',
    },
  ];
  if (tier) {
    food.push({
      title: 'Minimum Spend Discount',
      text: `The Renter has prepaid a minimum bar spend of ${money(tier.spend)} CAD with this booking, held as bar credit for the event. On that basis the Venue Owner applies a ${
        tier.discountPercent
      }% discount to the base Venue Rental Fee (${money(discount)}, already deducted from this booking) and will provide ${champagneText(
        tier.champagne
      )}.`,
    });
  }

  const av: AgreementItem[] = [
    { text: 'The Venue Owner or designated team member will operate all visual/audio machinery and projection systems during the rental period.' },
    {
      title: 'Screen Testing Requirement',
      text: 'The Renter must disclose what they intend to project onto the screen at least 48 hours prior to the event (72 hours for Apple TV streaming apps) to facilitate screen testing.',
    },
    { text: `Visual material should be emailed to ${CONTACT_EMAIL} in MP4 or PDF format.` },
    {
      text: extras.dcp
        ? 'DCP playback is booked for this event (see above). Any special Digital Cinema Package (DCP) conversions or paid live event/movie streaming platform fees will be charged as an additional fee.'
        : 'Any special Digital Cinema Package (DCP) conversions or paid live event/movie streaming platform fees will be charged as an additional fee.',
    },
  ];

  return {
    intro: `This Venue Rental Agreement (the "Agreement") is entered into between ${VENUE_OWNER}, hereinafter referred to as the "Venue Owner," and the Renter named below, for the rental of the premises located at ${VENUE_ADDRESS}.`,
    details,
    sections: [
      { heading: '1. Venue Details & Booking Security', items: venue },
      {
        heading: tier ? '2. Food, Beverage & Minimum Spend' : '2. Food & Beverage',
        items: food,
        notice: {
          title: 'Notice on Alcohol & Drugs',
          text: 'No illegal drugs or unapproved personal alcohol consumption are permitted on the premises at any time. Inside smoking or vaping incurs an immediate $2,000 fine.',
        },
      },
      { heading: '3. Audio / Visual & Projection Protocol', items: av },
      {
        heading: '4. Safety, Decor & Venue Rules',
        items: [
          {
            title: 'Decor Restrictions',
            text: 'Only non-residue sticky tack or masking tape is permitted on walls. Nails, staples, or fasteners causing wall damage are prohibited; the Renter is responsible for any repair costs.',
          },
          {
            title: 'Guest Access',
            text: 'Guests and staff are allowed in the lounge and theatre space. Guests are not permitted in restricted building areas unless escorted by a staff member.',
          },
          {
            title: 'Safety & Security',
            text: 'The Renter is responsible for taking reasonable steps regarding the safety and security of its attendees during the event. Security cameras are operational on-site for property security.',
          },
          {
            title: 'Damage Responsibility',
            text: 'The Renter assumes financial liability for loss, theft, property damage, or required deep cleaning caused directly by the Renter, its employees, or its event guests, excluding reasonable wear and tear. The Renter agrees to repair or replace any such damaged items at its expense.',
          },
        ],
      },
      {
        heading: '5. Legal Terms, Cancellation & Insurance',
        items: [
          {
            title: 'Cancellation & Rescheduling',
            text: 'Event dates are non-refundable but may be amended subject to mutual written agreement and venue availability.',
          },
          {
            title: 'Liability & Insurance',
            text: 'Except to the extent caused by the negligence or willful misconduct of the Venue Owner, its staff, or defects in its equipment or premises, the Venue Owner is not responsible for general liability, injury, or loss of personal property related to events hosted at the venue. Venue Owner remains responsible for injury, loss, or damage caused by its own staff, equipment, or premises. Renters are encouraged to maintain independent event insurance.',
          },
          {
            title: 'Governing Law',
            text: 'This Agreement shall be governed by and construed in accordance with the laws of the Province of British Columbia, Canada.',
          },
        ],
      },
    ],
  };
}

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]!));

/** The agreement as email HTML, with a line recording the online acceptance. */
export function agreementHtml(a: Agreement, acceptedBy: string, acceptedAt: Date): string {
  const item = (i: AgreementItem) => `<li style="margin:0 0 6px">${i.title ? `<strong>${esc(i.title)}:</strong> ` : ''}${esc(i.text)}</li>`;
  return `
  <div style="border-top:1px solid #ddd;margin-top:24px;padding-top:16px;font-size:13px;line-height:1.5;color:#222">
    <h3 style="margin:0 0 4px;letter-spacing:.04em">VENUE RENTAL AGREEMENT</h3>
    <p style="margin:0 0 12px;color:#666">${esc(VENUE_OWNER)} · ${esc(VENUE_ADDRESS)} · ${esc(CONTACT_EMAIL)}</p>
    <p>${esc(a.intro)}</p>
    <table style="border-collapse:collapse;margin:8px 0 12px">${a.details
      .map((d) => `<tr><td style="padding:4px 14px 4px 0;color:#666;white-space:nowrap;vertical-align:top">${esc(d.label)}</td><td style="padding:4px 0">${esc(d.value)}</td></tr>`)
      .join('')}</table>
    ${a.sections
      .map(
        (s) => `<h4 style="margin:16px 0 6px">${esc(s.heading)}</h4><ol type="a" style="margin:0;padding-left:20px">${s.items.map(item).join('')}</ol>${
          s.notice ? `<p style="border-left:3px solid #222;background:#f5f5f5;padding:8px 12px"><strong>${esc(s.notice.title!)}:</strong> ${esc(s.notice.text)}</p>` : ''
        }`
      )
      .join('')}
    <p style="margin-top:16px;color:#444"><strong>Accepted online</strong> by ${esc(acceptedBy)} on ${esc(formatMoment(acceptedAt))} (Vancouver time), when paying for this booking.</p>
  </div>`;
}
