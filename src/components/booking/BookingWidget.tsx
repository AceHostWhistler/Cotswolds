import React, { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { ChevronLeft, ChevronRight, Check, Clock, Film, Camera, Timer, Loader2, CalendarCheck, Wine } from 'lucide-react';
import { ADDONS, BLOCK_HOURS, CONTACT_EMAIL, GST_PERCENT, MIN_SPEND_TIERS, Period, RATES, START_WINDOWS } from '@/booking/config';
import { Extras, Interval, NO_EXTRAS, champagneText, money, quote, slotState, startTimes, dayTypeOf, datesBetween } from '@/booking/slots';
import { addDays, formatClock, formatDateLong, formatMoment, formatTimeLabel, weekdayOf } from '@/booking/time';
import { rateFor } from '@/booking/pricing';
import { buildAgreement, STUDIO_ADDRESS, STUDIO_OWNER } from '@/booking/agreement';
import { squareKeysPresent, useSquareCard } from './useSquareCard';

type Availability = { from: string; to: string; range: { first: string; last: string }; busy: Interval[]; paymentsReady: boolean; calendarReady?: boolean };
type Guest = { name: string; email: string; phone: string; company: string; eventType: string; headcount: string; notes: string };
type Done = { orderId: string; receiptUrl?: string; start: string; end: string; total: number };

const BOOKING_TYPES = [
  'Film screening / premiere',
  'Production / reference playback',
  'Photo or video shoot',
  'Corporate screening / presentation',
  'Client review / approval',
  'Other',
];
const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const PERIODS: Period[] = ['morning', 'evening'];
const CARD_ID = 'rr-card-container';

const monthStart = (d: string) => `${d.slice(0, 7)}-01`;
function shiftMonth(first: string, n: number) {
  const [y, m] = first.split('-').map(Number);
  const t = new Date(Date.UTC(y, m - 1 + n, 1));
  return t.toISOString().slice(0, 10);
}
function monthEnd(first: string) {
  return addDays(shiftMonth(first, 1), -1);
}

/** offerKey: set only on the private booking link; shows the minimum bar spend packages. */
export default function BookingWidget({ offerKey }: { offerKey?: string } = {}) {
  const [month, setMonth] = useState<string | null>(null);
  const [avail, setAvail] = useState<Availability | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [date, setDate] = useState<string | null>(null);
  const [time, setTime] = useState<string | null>(null);
  const [extras, setExtras] = useState<Extras>(NO_EXTRAS);
  const [step, setStep] = useState<'pick' | 'details'>('pick');
  const [guest, setGuest] = useState<Guest>({ name: '', email: '', phone: '', company: '', eventType: '', headcount: '', notes: '' });
  const [terms, setTerms] = useState(false);
  const [paying, setPaying] = useState(false);
  const [payError, setPayError] = useState<string | null>(null);
  const [done, setDone] = useState<Done | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  // Busy time per loaded window, kept as the guest moves between months.
  const [windows, setWindows] = useState<Record<string, Availability>>({});

  const load = useCallback(async (first: string | null) => {
    setLoading(true);
    setLoadError(null);
    try {
      // A timestamp and no-store keep browsers from reusing an old (or error) response.
      const params = new URLSearchParams({ t: String(Date.now()) });
      if (first) {
        params.set('from', first);
        params.set('to', monthEnd(first));
      }
      const res = await fetch(`/api/booking/availability?${params}`, { cache: 'no-store' });
      const json: Availability | null = await res.json().catch(() => null);
      if (!res.ok || !json) throw new Error((json as any)?.error || 'We could not load the calendar just now. Please try again.');
      setAvail(json);
      setWindows((w) => ({ ...w, [json.from]: json }));
      if (!first) setMonth(monthStart(json.range.first));
    } catch (e: any) {
      setLoadError(e.message || 'Could not load availability.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load(null);
  }, [load]);

  // Load each month the first time it is viewed.
  useEffect(() => {
    if (!month || !avail) return;
    const from = month < avail.range.first ? avail.range.first : month;
    const covered = Object.values(windows).some((w) => w.from <= from && w.to >= monthEnd(month));
    if (!covered) load(month);
  }, [month]); // eslint-disable-line react-hooks/exhaustive-deps

  const busy = useMemo(() => Object.values(windows).flatMap((w) => w.busy), [windows]);
  const now = useMemo(() => new Date(), [avail]); // eslint-disable-line react-hooks/exhaustive-deps

  /** Open starts for a date with the current add-ons. */
  const openTimes = useCallback(
    (d: string, period: Period) =>
      startTimes(period).map((t) => {
        const q = quote(d, t, extras)!;
        return { time: t, state: slotState(q, busy, now) };
      }),
    [busy, extras, now],
  );

  const dayInfo = useCallback(
    (d: string) => {
      if (!avail || d < avail.range.first || d > avail.range.last) return { open: 0, total: 0, inRange: false };
      let open = 0;
      let total = 0;
      for (const p of PERIODS)
        for (const s of openTimes(d, p)) {
          if (s.state === 'too-soon' || s.state === 'out-of-range') continue;
          total++;
          if (s.state === 'open') open++;
        }
      return { open, total, inRange: total > 0 };
    },
    [avail, openTimes],
  );

  // Drop a chosen time that add-ons have made unavailable.
  useEffect(() => {
    if (!date || !time) return;
    const q = quote(date, time, extras);
    if (!q || slotState(q, busy, now) !== 'open') {
      setTime(null);
      setStep('pick');
      setNotice('That start time no longer fits with the add-ons you chose. Please pick another time.');
    }
  }, [extras, busy]); // eslint-disable-line react-hooks/exhaustive-deps

  const q = date && time ? quote(date, time, extras) : null;
  const paymentsReady = !!avail?.paymentsReady && squareKeysPresent;
  const card = useSquareCard(CARD_ID, step === 'details' && paymentsReady && !done);

  const guestValid =
    guest.name.trim().length >= 2 &&
    /^\S+@\S+\.\S+$/.test(guest.email.trim()) &&
    guest.phone.trim().length >= 7 &&
    !!guest.eventType &&
    !!guest.headcount.trim();

  async function pay(e: React.FormEvent) {
    e.preventDefault();
    if (!q || !guestValid || !terms) return;
    setPaying(true);
    setPayError(null);
    try {
      const { token, verificationToken } = await card.tokenize(q.total, guest);
      const res = await fetch('/api/booking/book', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          date: q.date,
          time: q.time,
          extras,
          expectedTotal: q.total,
          offerKey,
          sourceId: token,
          verificationToken,
          acceptedTerms: true,
          guest: { ...guest, company: guest.company || undefined, notes: guest.notes || undefined },
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        if (json.taken) {
          setTime(null);
          setStep('pick');
          setNotice(json.error);
          load(month);
          return;
        }
        throw new Error(json.error || 'Payment failed.');
      }
      setDone(json);
      if (typeof window !== 'undefined') document.getElementById('book')?.scrollIntoView({ behavior: 'smooth' });
    } catch (err: any) {
      setPayError(err.message || 'Payment failed.');
    } finally {
      setPaying(false);
    }
  }

  if (done) {
    return (
      <div className="rr-book rr-book--done">
        <CalendarCheck className="mx-auto mb-4 text-brand-gold" size={44} strokeWidth={1.25} />
        <h3 className="text-3xl page-heading text-white mb-3">You&apos;re booked</h3>
        <p className="text-brand-cream/90 mb-1">{formatMoment(new Date(done.start))}</p>
        <p className="text-white/70 mb-6">
          {money(done.total)} paid · confirmation sent to {guest.email}
        </p>
        <p className="text-white/70 max-w-lg mx-auto mb-6">
          We&apos;ll be in touch to introduce you to our catering and bar team and help plan the details of your booking.
        </p>
        {done.receiptUrl && (
          <a href={done.receiptUrl} target="_blank" rel="noreferrer" className="rr-btn rr-btn--ghost">
            View receipt
          </a>
        )}
      </div>
    );
  }

  if (avail && avail.calendarReady === false) {
    return (
      <div className="rr-book rr-book--done">
        <CalendarCheck className="mx-auto mb-4 text-brand-gold" size={44} strokeWidth={1.25} />
        <h3 className="text-3xl page-heading text-white mb-3">Online booking opens soon</h3>
        <p className="text-white/70 max-w-lg mx-auto mb-6">
          In the meantime, email us your preferred date and time and we&apos;ll confirm availability and send payment details.
        </p>
        <a href={`mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent('Booking request')}`} className="rr-btn rr-btn--primary">
          Email {CONTACT_EMAIL}
        </a>
      </div>
    );
  }

  const first = month;
  const lead = first ? weekdayOf(first) : 0;
  const days = first ? datesBetween(first, monthEnd(first)) : [];
  const canPrev = !!(first && avail && first > monthStart(avail.range.first));
  const canNext = !!(first && avail && shiftMonth(first, 1) <= avail.range.last);

  return (
    <div className="rr-book">
      <div className="rr-book__grid">
        {/* Left: calendar + times, or details + payment */}
        <div className="rr-book__main">
          {step === 'pick' ? (
            <>
              <div className="rr-step-label">1 · Choose a date</div>
              <div className="rr-cal">
                <div className="rr-cal__head">
                  <button type="button" className="rr-cal__nav" onClick={() => first && setMonth(shiftMonth(first, -1))} disabled={!canPrev} aria-label="Previous month">
                    <ChevronLeft size={18} />
                  </button>
                  <div className="rr-cal__title">{first ? `${MONTHS[Number(first.slice(5, 7)) - 1]} ${first.slice(0, 4)}` : ' '}</div>
                  <button type="button" className="rr-cal__nav" onClick={() => first && setMonth(shiftMonth(first, 1))} disabled={!canNext} aria-label="Next month">
                    <ChevronRight size={18} />
                  </button>
                </div>
                <div className="rr-cal__weekdays">
                  {WEEKDAYS.map((w) => (
                    <span key={w}>{w}</span>
                  ))}
                </div>
                <div className={`rr-cal__days ${loading ? 'is-loading' : ''}`}>
                  {Array.from({ length: lead }).map((_, i) => (
                    <span key={`b${i}`} />
                  ))}
                  {days.map((d) => {
                    const info = dayInfo(d);
                    const full = info.inRange && info.open === 0;
                    const weekend = dayTypeOf(d) === 'weekend';
                    return (
                      <button
                        key={d}
                        type="button"
                        disabled={!info.inRange || full || loading}
                        onClick={() => {
                          setDate(d);
                          setTime(null);
                          setNotice(null);
                        }}
                        className={`rr-day ${date === d ? 'is-selected' : ''} ${full ? 'is-full' : ''} ${weekend ? 'is-weekend' : ''}`}
                        aria-label={`${formatDateLong(d)}${full ? ', fully booked' : info.inRange ? `, ${info.open} start times open` : ''}`}
                      >
                        <span className="rr-day__num">{Number(d.slice(8))}</span>
                        {info.inRange && <span className={`rr-day__dot ${full ? 'is-full' : info.open < info.total ? 'is-some' : ''}`} />}
                      </button>
                    );
                  })}
                </div>
                <div className="rr-cal__legend">
                  <span><i className="rr-day__dot" /> Open</span>
                  <span><i className="rr-day__dot is-some" /> Partly booked</span>
                  <span><i className="rr-day__dot is-full" /> Booked</span>
                  <span className="rr-cal__legend-weekend">Shaded = Fri, Sat &amp; holiday rates</span>
                </div>
                {loadError && (
                  <p className="rr-error mt-4">
                    {loadError}{' '}
                    <button type="button" className="underline" onClick={() => load(month)}>
                      Try again
                    </button>
                  </p>
                )}
              </div>

              <div className="rr-step-label mt-8">2 · Choose a start time</div>
              {notice && <p className="rr-notice">{notice}</p>}
              {!date ? (
                <p className="text-white/60 text-sm">Pick a date to see open {BLOCK_HOURS}-hour blocks.</p>
              ) : (
                <div className="rr-periods">
                  <p className="text-brand-cream mb-1">{formatDateLong(date)}</p>
                  {PERIODS.map((p) => {
                    const slots = openTimes(date, p);
                    const rate = rateFor(date, p);
                    return (
                      <div key={p} className="rr-period">
                        <div className="rr-period__head">
                          <span className="rr-period__name">{START_WINDOWS[p].label}</span>
                          <span className="rr-period__price">
                            {money(rate.amount)} <small>+ GST · {BLOCK_HOURS} hrs</small>
                          </span>
                        </div>
                        <div className="rr-times">
                          {slots.map((s) => (
                            <button
                              key={s.time}
                              type="button"
                              disabled={s.state !== 'open'}
                              className={`rr-time ${time === s.time ? 'is-selected' : ''}`}
                              onClick={() => {
                                setTime(s.time);
                                setNotice(null);
                              }}
                            >
                              {formatTimeLabel(s.time)}
                            </button>
                          ))}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              <div className="rr-step-label mt-8">3 · Add-ons</div>
              <div className="rr-addons">
                <div className="rr-addon">
                  <Clock size={20} className="rr-addon__icon" />
                  <div className="rr-addon__text">
                    <div className="rr-addon__name">Extra hours</div>
                    <div className="rr-addon__desc">{money(ADDONS.extraHourRate)} per hour added to your block</div>
                  </div>
                  <div className="rr-stepper">
                    <button type="button" onClick={() => setExtras((x) => ({ ...x, extraHours: Math.max(0, x.extraHours - 1) }))} disabled={extras.extraHours === 0} aria-label="Fewer extra hours">
                      −
                    </button>
                    <span aria-live="polite">{extras.extraHours}</span>
                    <button type="button" onClick={() => setExtras((x) => ({ ...x, extraHours: Math.min(ADDONS.maxExtraHours, x.extraHours + 1) }))} disabled={extras.extraHours >= ADDONS.maxExtraHours} aria-label="More extra hours">
                      +
                    </button>
                  </div>
                </div>
                <Toggle
                  icon={<Timer size={20} className="rr-addon__icon" />}
                  name={`${ADDONS.setupMinutes}-minute setup`}
                  desc={`Free · get in ${ADDONS.setupMinutes} minutes before your start time`}
                  checked={extras.setup}
                  onChange={(v) => setExtras((x) => ({ ...x, setup: v }))}
                />
                <Toggle
                  icon={<Film size={20} className="rr-addon__icon" />}
                  name="DCP"
                  desc={`${money(ADDONS.dcpHourlyRate)} per hour, for your full booking (${BLOCK_HOURS + extras.extraHours} hrs = ${money(ADDONS.dcpHourlyRate * (BLOCK_HOURS + extras.extraHours))})`}
                  checked={extras.dcp}
                  onChange={(v) => setExtras((x) => ({ ...x, dcp: v }))}
                />
                <div className={`rr-addon${extras.photoBooth ? ' is-on' : ''}`}>
                  <Camera size={20} className="rr-addon__icon" />
                  <div className="rr-addon__text">
                    <div className="rr-addon__name">Photo booth</div>
                    <div className="rr-addon__desc">
                      {ADDONS.photoBoothOptions.map((o) => `${o.hours} hrs ${money(o.price)}`).join(' · ')} · photos included
                    </div>
                  </div>
                  <div className="rr-choice" role="radiogroup" aria-label="Photo booth">
                    {[{ hours: 0, price: 0 }, ...ADDONS.photoBoothOptions].map((o) => (
                      <button
                        key={o.hours}
                        type="button"
                        role="radio"
                        aria-checked={extras.photoBooth === o.hours}
                        className={extras.photoBooth === o.hours ? 'is-selected' : ''}
                        onClick={() => setExtras((x) => ({ ...x, photoBooth: o.hours }))}
                      >
                        {o.hours ? `${o.hours} hrs` : 'None'}
                      </button>
                    ))}
                  </div>
                </div>
                {offerKey && (
                <div className={`rr-addon rr-addon--wide${extras.minSpend ? ' is-on' : ''}`}>
                  <Wine size={20} className="rr-addon__icon" />
                  <div className="rr-addon__text">
                    <div className="rr-addon__name">Minimum bar spend package</div>
                    <div className="rr-addon__desc">
                      Prepay your bar spend now as bar credit for your booking, and save on the studio rental fee.
                    </div>
                    <ul className="rr-tiers">
                      {MIN_SPEND_TIERS.map((t) => (
                        <li key={t.spend}>
                          <strong>{money(t.spend).replace('.00', '')}+</strong> · {t.discountPercent}% off the studio rental fee
                          + {champagneText(t.champagne)}
                        </li>
                      ))}
                    </ul>
                  </div>
                  <div className="rr-choice" role="radiogroup" aria-label="Minimum bar spend">
                    {[0, ...MIN_SPEND_TIERS.map((t) => t.spend)].map((s) => (
                      <button
                        key={s}
                        type="button"
                        role="radio"
                        aria-checked={extras.minSpend === s}
                        className={extras.minSpend === s ? 'is-selected' : ''}
                        onClick={() => setExtras((x) => ({ ...x, minSpend: s }))}
                      >
                        {s ? `$${s.toLocaleString('en-CA')}` : 'No minimum'}
                      </button>
                    ))}
                  </div>
                </div>
                )}
              </div>
            </>
          ) : (
            <form onSubmit={pay} noValidate>
              <button type="button" className="rr-back" onClick={() => setStep('pick')}>
                <ChevronLeft size={16} /> Change date, time or add-ons
              </button>
              <div className="rr-step-label">4 · Your details</div>
              <div className="rr-fields">
                <Field label="Full name" value={guest.name} onChange={(v) => setGuest({ ...guest, name: v })} autoComplete="name" required />
                <Field label="Company (optional)" value={guest.company} onChange={(v) => setGuest({ ...guest, company: v })} autoComplete="organization" />
                <Field label="Email" type="email" value={guest.email} onChange={(v) => setGuest({ ...guest, email: v })} autoComplete="email" required />
                <Field label="Phone" type="tel" value={guest.phone} onChange={(v) => setGuest({ ...guest, phone: v })} autoComplete="tel" required />
                <label className="rr-field">
                  <span>Type of booking</span>
                  <select value={guest.eventType} onChange={(e) => setGuest({ ...guest, eventType: e.target.value })} required>
                    <option value="">Select…</option>
                    {BOOKING_TYPES.map((t) => (
                      <option key={t}>{t}</option>
                    ))}
                  </select>
                </label>
                <Field label="Expected headcount" type="number" value={guest.headcount} onChange={(v) => setGuest({ ...guest, headcount: v })} required />
                <label className="rr-field rr-field--wide">
                  <span>Anything we should know? (optional)</span>
                  <textarea rows={3} value={guest.notes} onChange={(e) => setGuest({ ...guest, notes: e.target.value })} placeholder="Run-of-show, AV needs, catering or bar interest…" />
                </label>
              </div>

              <div className="rr-step-label mt-8">5 · Payment</div>
              {paymentsReady ? (
                <>
                  <div id={CARD_ID} className="rr-card" />
                  {!card.ready && !card.error && (
                    <p className="text-white/60 text-sm flex items-center gap-2">
                      <Loader2 size={14} className="animate-spin" /> Loading secure card form…
                    </p>
                  )}
                  {card.error && <p className="rr-error">{card.error}</p>}
                  <p className="text-xs text-white/50 mt-2">Payments are processed securely by Square. Card details never touch our servers.</p>
                </>
              ) : (
                <p className="rr-notice">
                  Online payment is being set up. To book this time now, email{' '}
                  <a className="underline" href={`mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(`Booking request: ${q ? formatMoment(q.start) : ''}`)}`}>
                    {CONTACT_EMAIL}
                  </a>
                  .
                </p>
              )}

              {q && <AgreementPanel agreement={buildAgreement(q, extras, guest)} />}

              <label className="rr-terms">
                <input type="checkbox" checked={terms} onChange={(e) => setTerms(e.target.checked)} />
                <span>
                  I have read and agree to the Studio Rental Agreement above for this booking (also on our{' '}
                  <Link href="/terms" target="_blank" className="underline">
                    terms page
                  </Link>
                  ).
                </span>
              </label>
              {payError && <p className="rr-error">{payError}</p>}
              <button type="submit" className="rr-btn rr-btn--primary w-full mt-4" disabled={!q || !guestValid || !terms || paying || !paymentsReady || !card.ready}>
                {paying ? (
                  <>
                    <Loader2 size={16} className="animate-spin" /> Processing…
                  </>
                ) : (
                  `Pay now & confirm your reservation${q ? ` · ${money(q.total)}` : ''}`
                )}
              </button>
              {!guestValid && <p className="text-xs text-white/50 mt-2 text-center">Fill in your name, email, phone, booking type and headcount to continue.</p>}
            </form>
          )}
        </div>

        {/* Right: summary */}
        <aside className="rr-summary">
          <div className="rr-summary__inner">
            <div className="rr-summary__eyebrow">Your booking</div>
            {q ? (
              <>
                <div className="rr-summary__when">{formatDateLong(q.date)}</div>
                <div className="rr-summary__time">
                  {formatTimeLabel(q.time)} - {formatClock(q.end)} · {q.hours} hrs
                </div>
                {extras.setup && (
                  <div className="rr-summary__setup">
                    Setup from {formatClock(q.blockStart)}
                  </div>
                )}
                <ul className="rr-summary__lines">
                  {q.lines.map((l) => (
                    <li key={l.key}>
                      <span>{l.label}</span>
                      <span className={l.amount < 0 ? 'is-discount' : undefined}>{l.amount ? money(l.amount) : l.note || 'Free'}</span>
                    </li>
                  ))}
                  <li className="is-sub">
                    <span>Subtotal</span>
                    <span>{money(q.subtotal)}</span>
                  </li>
                  <li className="is-sub">
                    <span>GST ({GST_PERCENT}%)</span>
                    <span>{money(q.gst)}</span>
                  </li>
                  <li className="is-total">
                    <span>Total</span>
                    <span>{money(q.total)}</span>
                  </li>
                </ul>
                {step === 'pick' && (
                  <button type="button" className="rr-btn rr-btn--primary w-full" onClick={() => {
                      setStep('details');
                      document.getElementById('book')?.scrollIntoView({ behavior: 'smooth' });
                    }}
                  >
                    Continue to details &amp; payment
                  </button>
                )}
              </>
            ) : (
              <>
                <p className="text-white/60 text-sm mb-4">Pick a date and start time to see your total.</p>
                <ul className="rr-summary__rates">
                  <li><span>Weekday morning</span><span>{money(RATES.weekday.morning)}</span></li>
                  <li><span>Weekday evening</span><span>{money(RATES.weekday.evening)}</span></li>
                  <li><span>Weekend morning</span><span>{money(RATES.weekend.morning)}</span></li>
                  <li><span>Weekend evening</span><span>{money(RATES.weekend.evening)}</span></li>
                </ul>
                <p className="text-xs text-white/50 mt-3">{BLOCK_HOURS}-hour blocks · on-site manager and cleaning included · plus GST. Holidays are weekend rates; special dates are priced on the calendar.</p>
              </>
            )}
            <ul className="rr-summary__perks">
              <li><Check size={14} /> On-site manager & cleaning included</li>
              <li><Check size={14} /> Instant confirmation</li>
              <li><Check size={14} /> Catering & bar intro after booking</li>
            </ul>
          </div>
        </aside>
      </div>
    </div>
  );
}

function Toggle({ icon, name, desc, checked, onChange }: { icon: React.ReactNode; name: string; desc: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className={`rr-addon is-toggle ${checked ? 'is-on' : ''}`}>
      {icon}
      <div className="rr-addon__text">
        <div className="rr-addon__name">{name}</div>
        <div className="rr-addon__desc">{desc}</div>
      </div>
      <input type="checkbox" className="sr-only" checked={checked} onChange={(e) => onChange(e.target.checked)} />
      <span className="rr-switch" aria-hidden="true" />
    </label>
  );
}

function Field({
  label,
  value,
  onChange,
  type = 'text',
  autoComplete,
  required,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  type?: string;
  autoComplete?: string;
  required?: boolean;
}) {
  return (
    <label className="rr-field">
      <span>{label}</span>
      <input type={type} value={value} onChange={(e) => onChange(e.target.value)} autoComplete={autoComplete} required={required} min={type === 'number' ? 1 : undefined} />
    </label>
  );
}

function AgreementPanel({ agreement }: { agreement: ReturnType<typeof buildAgreement> }) {
  return (
    <details className="rr-agreement" open>
      <summary>
        <span>Your Studio Rental Agreement</span>
        <span className="rr-agreement__hint">Filled in from your booking</span>
      </summary>
      <div className="rr-agreement__body">
        <p className="rr-agreement__owner">
          {STUDIO_OWNER} · {STUDIO_ADDRESS}
        </p>
        <p>{agreement.intro}</p>
        <dl className="rr-agreement__details">
          {agreement.details.map((d) => (
            <React.Fragment key={d.label}>
              <dt>{d.label}</dt>
              <dd>{d.value}</dd>
            </React.Fragment>
          ))}
        </dl>
        {agreement.sections.map((s) => (
          <section key={s.heading}>
            <h4>{s.heading}</h4>
            <ol>
              {s.items.map((i, n) => (
                <li key={n}>
                  {i.title && <strong>{i.title}: </strong>}
                  {i.text}
                </li>
              ))}
            </ol>
            {s.notice && (
              <p className="rr-agreement__notice">
                <strong>{s.notice.title}: </strong>
                {s.notice.text}
              </p>
            )}
          </section>
        ))}
      </div>
    </details>
  );
}
