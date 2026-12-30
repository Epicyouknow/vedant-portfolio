import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Thank You | VedantVerse',
  robots: {
    index: false,
    follow: false,
  },
  alternates: {
    canonical: 'https://vedantverse.in/performance-marketing/thank-you',
  },
};

export default function ThankYouLayout({ children }: { children: React.ReactNode }) {
  return children;
}
