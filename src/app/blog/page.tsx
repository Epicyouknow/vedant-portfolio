import React from 'react';
import { Metadata } from 'next';
import { getServerBlogs, getServerFeaturedBlog } from '../../lib/serverBlogs';
import BlogLandingClient from './BlogLandingClient';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

const BLOG_TITLE = 'Performance Marketing Blog | Meta & Google Ads | VedantVerse';
const BLOG_DESCRIPTION =
  'Tactical playbooks, client benchmarks, and step-by-step guides on Meta Ads, Google Ads, CAPI tracking, and scaling Indian D2C, real estate, and logistics brands.';

export const metadata: Metadata = {
  title: BLOG_TITLE,
  description: BLOG_DESCRIPTION,
  alternates: {
    canonical: 'https://vedantverse.in/blog',
  },
  openGraph: {
    title: BLOG_TITLE,
    description: BLOG_DESCRIPTION,
    url: 'https://vedantverse.in/blog',
    type: 'website',
    images: [{ url: '/og-image.png' }],
  },
  twitter: {
    card: 'summary_large_image',
    title: BLOG_TITLE,
    description: BLOG_DESCRIPTION,
    images: ['/og-image.png'],
  },
};

export default function BlogLandingPage() {
  const blogs = getServerBlogs();
  const featured = getServerFeaturedBlog();

  const collectionLd = {
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    name: BLOG_TITLE,
    description: BLOG_DESCRIPTION,
    url: 'https://vedantverse.in/blog',
    mainEntity: {
      '@type': 'ItemList',
      numberOfItems: blogs.length,
      itemListElement: blogs.slice(0, 20).map((b, idx) => ({
        '@type': 'ListItem',
        position: idx + 1,
        url: `https://vedantverse.in/blog/${b.slug}`,
        name: b.title,
      })),
    },
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(collectionLd).replace(/</g, '\\u003c'),
        }}
      />
      <BlogLandingClient
        initialBlogs={blogs}
        initialFeatured={featured}
      />
    </>
  );
}
