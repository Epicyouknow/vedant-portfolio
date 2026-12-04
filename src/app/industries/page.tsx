import React from 'react';
import type { Metadata } from 'next';
import Navbar from '../../components/Navbar';
import IndustriesScaled from '../../components/IndustriesScaled';
import ContactAndFooter from '../../components/ContactAndFooter';

export const metadata: Metadata = {
  title: "Industries We've Scaled | Logistics, Real Estate, D2C & B2B | VedantVerse",
  description:
    'Explore how Vedant Tiwari scales Logistics & Freight, Real Estate, D2C & 925 Silver Jewellery, Food-Tech & Travel Apps, B2B Industrial, and Local Services across India.',
  alternates: {
    canonical: 'https://vedantverse.in/industries',
  },
  openGraph: {
    title: "Industries We've Scaled | Logistics, Real Estate, D2C & B2B | VedantVerse",
    description:
      'Performance playbooks across 6 core verticals: Logistics & Freight, Real Estate, D2C & Jewellery, Apps & Food-Tech, B2B Industrial, and Local Services.',
    url: 'https://vedantverse.in/industries',
    type: 'website',
  },
};

export default function IndustriesPage() {
  return (
    <div className="min-h-screen bg-[var(--bg-base)] text-[var(--text-primary)] transition-colors duration-200 flex flex-col justify-between">
      <Navbar />
      <main className="flex-1 w-full pt-16">
        <IndustriesScaled />
      </main>
      <ContactAndFooter />
    </div>
  );
}

