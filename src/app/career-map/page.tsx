import React from 'react';
import type { Metadata } from 'next';
import Navbar from '../../components/Navbar';
import InteractiveCareerMap from '../../components/InteractiveCareerMap';
import ContactAndFooter from '../../components/ContactAndFooter';

export const metadata: Metadata = {
  title: 'Interactive Career Transit Map | VedantVerse — Vedant Tiwari',
  description:
    'An interactive transit journey through Vedant Tiwari’s performance marketing career since August 2024 — from freelance media buying to scaling logistics, D2C, real estate, and app brands.',
  alternates: {
    canonical: 'https://vedantverse.in/career-map',
  },
};

export default function CareerMapPage() {
  return (
    <div className="min-h-screen bg-[var(--bg-base)] text-[var(--text-primary)] transition-colors duration-200 flex flex-col justify-between">
      <Navbar />
      <main className="flex-1 w-full pt-16">
        <InteractiveCareerMap />
      </main>
      <ContactAndFooter />
    </div>
  );
}

