import React from 'react';
import Link from 'next/link';

/** Link to the online booking calendar on /book-now (replaced the old Calendly popup). */
interface BookNowLinkProps {
  text: string;
  className?: string;
}

const BookNowLink: React.FC<BookNowLinkProps> = ({ text, className = '' }) => (
  <Link href="/book-now#book" className={className}>
    {text}
  </Link>
);

export default BookNowLink;
