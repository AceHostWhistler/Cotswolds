/**
 * The Studio Rental Agreement for one booking, filled in from what the guest chose.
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

export const STUDIO_OWNER = 'THE REEL ROOM PRIVATE CINEMA INC.';
export const STUDIO_ADDRESS = '120 W 8th Ave, Vancouver, BC';

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`;

export function buildAgreement(q: Quote, extras: Extras, renter: Renter = {}): Agreement {
  const tier = minSpendTier(extras.minSpend);
  const booth = photoBoothOption(extras.photoBooth);
  const rentalFee = q.lines.find((l) => l.key === 'rental')?.amount ?? 0;
  const discount = -(q.lines.find((l) => l.key === 'minSpendDiscount')?.amount ?? 0);
  const blank = '________________';

  const details: Agreement['details'] = [
    { label: 'Renter company', value: renter.company?.trim() || 'N/A' },
    { label: 'Authorized signer', value: renter.name?.trim() || blank },
    { label: 'Contact', value: [renter.email?.trim(), renter.phone?.trim()].filter(Boolean).join(' · ') || blank },
    {
      label: 'Booking date & time',
      value: `${formatDateLong(q.date)}, ${formatTimeLabel(q.time)} – ${formatClock(q.end)} (${q.hours}-hour rental period${
        extras.extraHours ? `: ${BLOCK_HOURS}-hour block plus ${plural(extras.extraHours, 'extra hour')}` : ''
      })`,
    },
    {
      label: 'Setup / early entry',
      value: extras.setup
        ? `Renter granted ${ADDONS.setupMinutes}-minute early access (${formatClock(q.blockStart)}) for setup.`
        : 'No early access booked; setup takes place within the rental period.',
    },
    {
      label: 'Booking type',
      value: [renter.eventType?.trim(), renter.headcount?.trim() ? `${renter.headcount.trim()} guests` : ''].filter(Boolean).join(' · ') || blank,
    },
    { label: 'Capacity limit', value: 'Theatre seats 40; maximum total studio capacity limited to 75 people.' },
  ];

  const addons = [
    extras.dcp ? `DCP playback for the full ${q.hours} hours (${money(q.hours * ADDONS.dcpHourlyRate)})` : '',
    booth ? `photo booth for ${booth.hours} hours, photos included (${money(booth.price)})` : '',
  ].filter(Boolean);

  const studio: AgreementItem[] = [
    {
      title: 'Full Rental Fee Required',
      text: `The Studio Owner requires the full rental fee to be paid immediately in order to secure the date and time. This booking's total of ${money(
        q.total
      )} (including ${money(q.gst)} GST) is paid in full at booking. Food & beverage payment will be arranged at a later date under a separate agreement with our catering partner.`,
    },
    {
      title: 'Rental Rates & Coverage',
      text: `The base studio rental fee of ${money(rentalFee)} CAD (+ applicable taxes) covers the exclusive use of the theatre, main bar/lounge area, secondary 3rd floor lounge, dedicated equipment/projector operator fee, and standard post-rental cleaning fee (valued at $250).${
        extras.extraHours
          ? ` ${plural(extras.extraHours, 'extra hour')} at $${ADDONS.extraHourRate}/hour (${money(extras.extraHours * ADDONS.extraHourRate)}) ${extras.extraHours === 1 ? 'is' : 'are'} added to the rental period.`
          : ''
      }`,
    },
    {
      title: 'Overtime Charges',
      text: `Delivery, setup, the rental itself, clean-up, and load-out must occur strictly within the agreed timeframe. Additional hours beyond ${formatClock(
        q.end
      )} will be billed at $${ADDONS.extraHourRate}/hour.`,
    },
  ];
  if (addons.length) studio.push({ title: 'Add-ons Booked', text: `${addons.join('; ')}.`.replace(/^./, (c) => c.toUpperCase()) });
  studio.push({
    title: 'Payment Processing Fees',
    text: 'The Studio Owner is not responsible for any transaction, processing, credit card, wire, or currency conversion fees incurred during payment processing.',
  });

  const food: AgreementItem[] = [
    {
      title: 'In-House Catering Exclusive',
      text: 'No outside food or alcohol is permitted in the studio. All food and beverages must be provided through our licensed catering partner (coordinated with our Director of Food & Beverage).',
    },
    {
      title: 'Staffing Requirements',
      text: 'For liability and guest safety, a minimum of one (1) bartender and one (1) on-site studio manager is required for all bookings.',
    },
  ];
  if (tier) {
    food.push({
      title: 'Minimum Spend Discount',
      text: `The Renter has prepaid a minimum bar spend of ${money(tier.spend)} CAD with this booking, held as bar credit for the booking. On that basis the Studio Owner applies a ${
        tier.discountPercent
      }% discount to the base studio rental fee (${money(discount)}, already deducted from this booking) and will provide ${champagneText(
        tier.champagne
      )}.`,
    });
  }

  const av: AgreementItem[] = [
    { text: 'The Studio Owner or designated team member will operate all visual/audio machinery and projection systems during the rental period.' },
    {
      title: 'Screen Testing Requirement',
      text: 'The Renter must disclose what they intend to project onto the screen at least 48 hours prior to the booking (72 hours for Apple TV streaming apps) to facilitate screen testing.',
    },
    { text: `Visual material should be emailed to ${CONTACT_EMAIL} in MP4 or PDF format.` },
    {
      text: extras.dcp
        ? 'DCP playback is booked for this booking (see above). Any special Digital Cinema Package (DCP) conversions or paid live-stream or movie streaming platform fees will be charged as an additional fee.'
        : 'Any special Digital Cinema Package (DCP) conversions or paid live-stream or movie streaming platform fees will be charged as an additional fee.',
    },
  ];

  return {
    intro: `This Studio Rental Agreement (the "Agreement") is entered into between ${STUDIO_OWNER}, hereinafter referred to as the "Studio Owner," and the Renter named below, for the rental of the premises located at ${STUDIO_ADDRESS}.`,
    details,
    sections: [
      { heading: '1. Studio Details & Booking Security', items: studio },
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
        heading: '4. Safety, Set Dressing & Studio Rules',
        items: [
          {
            title: 'Set Dressing Restrictions',
            text: 'Only non-residue sticky tack or masking tape is permitted on walls. Nails, staples, or fasteners causing wall damage are prohibited; the Renter is responsible for any repair costs.',
          },
          {
            title: 'Guest Access',
            text: 'Guests and staff are allowed in the lounge and theatre space. Guests are not permitted in restricted building areas unless escorted by a staff member.',
          },
          {
            title: 'Safety & Security',
            text: 'The Renter is responsible for taking reasonable steps regarding the safety and security of its attendees during the booking. Security cameras are operational on-site for property security.',
          },
          {
            title: 'Damage Responsibility',
            text: 'The Renter assumes financial liability for loss, theft, property damage, or required deep cleaning caused directly by the Renter, its employees, or its guests, excluding reasonable wear and tear. The Renter agrees to repair or replace any such damaged items at its expense.',
          },
        ],
      },
      {
        heading: '5. Legal Terms, Cancellation & Insurance',
        items: [
          {
            title: 'Cancellation & Rescheduling',
            text: 'Booking dates are non-refundable but may be amended subject to mutual written agreement and studio availability.',
          },
          {
            title: 'Liability & Insurance',
            text: 'Except to the extent caused by the negligence or willful misconduct of the Studio Owner, its staff, or defects in its equipment or premises, the Studio Owner is not responsible for general liability, injury, or loss of personal property related to bookings at the studio. The Studio Owner remains responsible for injury, loss, or damage caused by its own staff, equipment, or premises. Renters are encouraged to maintain independent insurance.',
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
    <h3 style="margin:0 0 4px;letter-spacing:.04em">STUDIO RENTAL AGREEMENT</h3>
    <p style="margin:0 0 12px;color:#666">${esc(STUDIO_OWNER)} · ${esc(STUDIO_ADDRESS)} · ${esc(CONTACT_EMAIL)}</p>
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
