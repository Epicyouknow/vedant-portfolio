import React from 'react';
import { Metadata } from 'next';
import { getServerBlogs, getServerFeaturedBlog } from '../../lib/serverBlogs';
import BlogLandingClient from './BlogLandingClient';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

export const metadata: Metadata = {
  title: 'Performance Marketing Blog | Meta Ads & Google Ads Playbooks | VedantVerse',
  description:
    'Tactical playbooks, client benchmarks, and step-by-step guides on Meta Ads, Google Ads, CAPI tracking, and scaling Indian D2C, real estate, and logistics brands.',
  alternates: {
    canonical: 'https://vedantverse.in/blog',
  },
  openGraph: {
    title: 'Performance Marketing Blog | Meta Ads & Google Ads Playbooks | VedantVerse',
    description:
      'Tactical playbooks, client benchmarks, and step-by-step guides on Meta Ads, Google Ads, CAPI tracking, and scaling Indian D2C, real estate, and logistics brands.',
    url: 'https://vedantverse.in/blog',
    type: 'website',
  },
};

export default function BlogLandingPage() {
  const blogs = getServerBlogs();
  const featured = getServerFeaturedBlog();

  return (
    <BlogLandingClient
      initialBlogs={blogs}
      initialFeatured={featured}
    />
  );
}
