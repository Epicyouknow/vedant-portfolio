import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Thank You | VedantVerse',
  robots: {
    index: false,
    follow: false,
  },
  alternates: {
    canonical: 'https://vedantverse.in/thank-you',
  },
};

export default function ThankYouRootLayout({ children }: { children: React.ReactNode }) {
  return children;
}
