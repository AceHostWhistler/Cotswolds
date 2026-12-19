import React from "react";
import ReelRoomNavigation from "@/components/ReelRoomNavigation";
import ReelRoomFooter from "@/components/ReelRoomFooter";
import SEO from "@/components/SEO";
import { SITE_URL } from "@/utils/seo";

const TermsOfService = () => {
  return (
    <>
      <SEO
        title="Terms of Service"
        description="Venue rental terms for The Reel Room Vancouver: booking, payment, food and beverage, minimum spend, A/V, venue rules, cancellation and insurance."
        canonical={`${SITE_URL}/terms`}
      />

      <div className="min-h-screen bg-white">
        <ReelRoomNavigation />

        <section className="pt-32 pb-12">
          <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
            <h1 className="text-4xl font-light text-gray-900 mb-8 tracking-tight">
              Terms of Service
            </h1>
            <p className="text-gray-600 mb-12 font-light">
              Last updated:{" "}
              {new Date().toLocaleDateString("en-US", {
                month: "long",
                day: "numeric",
                year: "numeric",
              })}
            </p>

            <div className="prose max-w-none prose-gray">
              <section className="mb-10">
                <h2 className="text-2xl font-medium mb-4 text-gray-900">
                  Introduction
                </h2>
                <p>
                  Welcome to The Reel Room. These terms and conditions govern your use
                  of our website and services. By accessing our website or using
                  our services, you agree to these terms. Please read them
                  carefully.
                </p>
                <p>
                  These Terms of Service (&quot;Terms&quot;) constitute a
                  legally binding agreement between you and The Reel Room governing
                  your access to and use of the website and services.
                </p>
              </section>

              <section className="mb-10">
                <h2 className="text-2xl font-medium mb-4 text-gray-900">
                  Rental Agreement
                </h2>
                <p>
                  Every rental is a Venue Rental Agreement between THE REEL ROOM
                  PRIVATE CINEMA INC. (the &quot;Venue Owner&quot;) and the renter
                  (the &quot;Renter&quot;) for the premises at 120 W 8th Ave,
                  Vancouver, BC. The terms below apply to every booking, including
                  bookings made online.
                </p>
                <ul className="list-disc pl-6 mb-6 space-y-2 text-gray-600">
                  <li>
                    <strong>Rental period:</strong> a 4-hour block at the date and
                    time booked.
                  </li>
                  <li>
                    <strong>Setup / early entry:</strong> 30-minute early access
                    before the start time for event setup and decor.
                  </li>
                  <li>
                    <strong>Capacity limit:</strong> the theatre seats 40; maximum
                    total venue capacity is limited to 75 guests.
                  </li>
                </ul>
              </section>

              <section className="mb-10">
                <h2 className="text-2xl font-medium mb-4 text-gray-900">
                  1. Venue Details &amp; Booking Security
                </h2>
                <ol className="list-[lower-alpha] pl-6 mb-6 space-y-3 text-gray-600">
                  <li>
                    <strong>Full Venue Fee Required:</strong> The Venue Owner
                    requires the full venue fee to be paid immediately in order to
                    secure the date and time. Food &amp; beverage payment will be
                    arranged at a later date under a separate agreement with our
                    catering partner.
                  </li>
                  <li>
                    <strong>Rental Rates &amp; Coverage:</strong> The venue fee
                    quoted at booking (plus applicable taxes) covers the exclusive
                    use of the theatre, main bar/lounge area, secondary 3rd floor
                    lounge, dedicated equipment/projector operator fee, and
                    standard post-event cleaning fee (valued at $250).
                  </li>
                  <li>
                    <strong>Overtime Charges:</strong> Delivery, setup, event
                    execution, clean-up, and load-out must occur strictly within
                    the agreed timeframe. Additional hours beyond the end of the
                    booked rental period will be billed at $400/hour.
                  </li>
                  <li>
                    <strong>Payment Processing Fees:</strong> The Venue Owner is
                    not responsible for any transaction, processing, credit card,
                    wire, or currency conversion fees incurred during payment
                    processing.
                  </li>
                </ol>
              </section>

              <section className="mb-10">
                <h2 className="text-2xl font-medium mb-4 text-gray-900">
                  2. Food, Beverage &amp; Minimum Spend
                </h2>
                <ol className="list-[lower-alpha] pl-6 mb-6 space-y-3 text-gray-600">
                  <li>
                    <strong>In-House Catering Exclusive:</strong> No outside food
                    or alcohol is permitted in the venue. All food and beverages
                    must be provided through our licensed catering partner
                    (coordinated with our Director of Food &amp; Beverage).
                  </li>
                  <li>
                    <strong>Staffing Requirements:</strong> For liability and guest
                    safety, a minimum of one (1) bartender and one (1) on-site
                    venue manager is required for all events.
                  </li>
                  <li>
                    <strong>Optional Minimum Spend Discount:</strong> If the Renter
                    commits to and achieves a minimum bar spend, the Venue Owner
                    will apply a discount to the base Venue Rental Fee and provide
                    complimentary champagne:
                    <ul className="list-disc pl-6 mt-2 space-y-1">
                      <li>
                        $3,500.00 CAD or more: 10% discount and one (1)
                        complimentary 1.5L bottle of champagne.
                      </li>
                      <li>
                        $5,000.00 CAD or more: 15% discount and one (1)
                        complimentary 1.5L bottle of champagne.
                      </li>
                      <li>
                        $7,500.00 CAD or more: 20% discount and two (2)
                        complimentary 1.5L bottles of champagne.
                      </li>
                    </ul>
                  </li>
                </ol>
                <div className="border-l-4 border-gray-900 bg-gray-50 px-5 py-4 text-gray-700">
                  <strong>Notice on Alcohol &amp; Drugs:</strong> No illegal drugs
                  or unapproved personal alcohol consumption are permitted on the
                  premises at any time. Inside smoking or vaping incurs an
                  immediate $2,000 fine.
                </div>
              </section>

              <section className="mb-10">
                <h2 className="text-2xl font-medium mb-4 text-gray-900">
                  3. Audio / Visual &amp; Projection Protocol
                </h2>
                <ol className="list-[lower-alpha] pl-6 mb-6 space-y-3 text-gray-600">
                  <li>
                    The Venue Owner or designated team member will operate all
                    visual/audio machinery and projection systems during the
                    rental period.
                  </li>
                  <li>
                    <strong>Screen Testing Requirement:</strong> The Renter must
                    disclose what they intend to project onto the screen at least
                    48 hours prior to the event (72 hours for Apple TV streaming
                    apps) to facilitate screen testing.
                  </li>
                  <li>
                    Visual material should be emailed to{" "}
                    <a href="mailto:info@reelroom.ca">info@reelroom.ca</a> in MP4
                    or PDF format.
                  </li>
                  <li>
                    Any special Digital Cinema Package (DCP) conversions or paid
                    live event/movie streaming platform fees will be charged as an
                    additional fee.
                  </li>
                </ol>
              </section>

              <section className="mb-10">
                <h2 className="text-2xl font-medium mb-4 text-gray-900">
                  4. Safety, Decor &amp; Venue Rules
                </h2>
                <ol className="list-[lower-alpha] pl-6 mb-6 space-y-3 text-gray-600">
                  <li>
                    <strong>Decor Restrictions:</strong> Only non-residue sticky
                    tack or masking tape is permitted on walls. Nails, staples, or
                    fasteners causing wall damage are prohibited; the Renter is
                    responsible for any repair costs.
                  </li>
                  <li>
                    <strong>Guest Access:</strong> Guests and staff are allowed in
                    the lounge and theatre space. Guests are not permitted in
                    restricted building areas unless escorted by a staff member.
                  </li>
                  <li>
                    <strong>Safety &amp; Security:</strong> The Renter is
                    responsible for taking reasonable steps regarding the safety
                    and security of its attendees during the event. Security
                    cameras are operational on-site for property security.
                  </li>
                  <li>
                    <strong>Damage Responsibility:</strong> The Renter assumes
                    financial liability for loss, theft, property damage, or
                    required deep cleaning caused directly by the Renter, its
                    employees, or its event guests, excluding reasonable wear and
                    tear. The Renter agrees to repair or replace any such damaged
                    items at its expense.
                  </li>
                </ol>
              </section>

              <section className="mb-10">
                <h2 className="text-2xl font-medium mb-4 text-gray-900">
                  5. Legal Terms, Cancellation &amp; Insurance
                </h2>
                <ol className="list-[lower-alpha] pl-6 mb-6 space-y-3 text-gray-600">
                  <li>
                    <strong>Cancellation &amp; Rescheduling:</strong> Event dates
                    are non-refundable but may be amended subject to mutual written
                    agreement and venue availability.
                  </li>
                  <li>
                    <strong>Liability &amp; Insurance:</strong> Except to the
                    extent caused by the negligence or willful misconduct of the
                    Venue Owner, its staff, or defects in its equipment or
                    premises, the Venue Owner is not responsible for general
                    liability, injury, or loss of personal property related to
                    events hosted at the venue. Venue Owner remains responsible for
                    injury, loss, or damage caused by its own staff, equipment, or
                    premises. Renters are encouraged to maintain independent event
                    insurance.
                  </li>
                  <li>
                    <strong>Governing Law:</strong> This Agreement shall be
                    governed by and construed in accordance with the laws of the
                    Province of British Columbia, Canada.
                  </li>
                </ol>
              </section>

              <section className="mb-10">
                <h2 className="text-2xl font-medium mb-4 text-gray-900">
                  Contact Information
                </h2>
                <p>
                  If you have any questions about these Terms, please contact
                  us:
                </p>
                <p className="mt-4">
                  <strong>The Reel Room Private Cinema Inc.</strong>
                  <br />
                  Email: info@reelroom.ca
                  <br />
                  120 W 8th Ave, Vancouver, BC, Canada
                </p>
              </section>
            </div>
          </div>
        </section>

        <ReelRoomFooter />
      </div>
    </>
  );
};

export default TermsOfService;
