import React from 'react';
import type { GetServerSideProps } from 'next';
import ReelRoomNavigation from '@/components/ReelRoomNavigation';
import ReelRoomFooter from '@/components/ReelRoomFooter';
import BookingWidget from '@/components/booking/BookingWidget';
import SEO from '@/components/SEO';
import { MIN_SPEND_TIERS } from '@/booking/config';
import { champagneText } from '@/booking/slots';
import { offerKeyValid } from '@/booking/server/offer';

/** Private booking page with the minimum bar spend packages. Shared by email only. */
export const getServerSideProps: GetServerSideProps<{ offerKey: string }> = async ({ params, res }) => {
  const key = String(params?.key ?? '');
  if (!offerKeyValid(key)) return { notFound: true };
  res.setHeader('Cache-Control', 'private, no-store');
  return { props: { offerKey: key } };
};

export default function PrivateBooking({ offerKey }: { offerKey: string }) {
  return (
    <>
      <SEO title="Private Booking" description="Private booking link for The Reel Room Vancouver." noindex />
      <div className="min-h-screen bg-white">
        <ReelRoomNavigation />
        <section className="bg-black text-white pt-32 pb-12 sm:pt-36">
          <div className="max-w-4xl mx-auto px-4 text-center">
            <span className="hero-eyebrow">Private booking link</span>
            <h1 className="text-4xl sm:text-5xl font-light tracking-wide mt-5 mb-4">Bar packages</h1>
            <p className="text-white/75 font-light max-w-2xl mx-auto">
              Book your date and prepay a minimum bar spend as bar credit for your booking. Packages save on the studio rental fee
              and include champagne:
            </p>
            <ul className="mt-6 grid gap-2 sm:grid-cols-3 text-sm text-white/80">
              {MIN_SPEND_TIERS.map((t) => (
                <li key={t.spend} className="border border-white/15 rounded-xl px-4 py-3">
                  <span className="block text-lg text-[#ba9765]">${t.spend.toLocaleString('en-CA')} bar credit</span>
                  {t.discountPercent}% off the studio rental fee + {champagneText(t.champagne)}
                </li>
              ))}
            </ul>
          </div>
        </section>
        <section id="book" className="scroll-mt-24 bg-neutral-100 py-12 sm:py-16">
          <div className="max-w-6xl mx-auto px-4">
            <BookingWidget offerKey={offerKey} />
          </div>
        </section>
        <ReelRoomFooter />
      </div>
    </>
  );
}
