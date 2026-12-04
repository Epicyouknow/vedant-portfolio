import React from 'react';
import { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { BlogPost } from '../../../data/blogs';
import { getServerBlogs, getServerBlogBySlug } from '../../../lib/serverBlogs';
import ArticleViewClient from './ArticleViewClient';

interface PageProps {
  params: Promise<{ slug: string }>;
}

// Generate static params for Next.js build optimization (ISR/SSG)
export async function generateStaticParams() {
  const blogs = getServerBlogs();
  return blogs.map((blog) => ({
    slug: blog.slug,
  }));
}

// Dynamic SEO metadata generation
export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const blog = getServerBlogBySlug(slug);

  if (!blog) {
    return {
      title: 'Article Not Found | VedantVerse',
    };
  }

  return {
    title: blog.seoMeta.title,
    description: blog.seoMeta.description,
    keywords: blog.seoMeta.keywords,
    alternates: {
      canonical: `https://vedantverse.in/blog/${blog.slug}`,
    },
    openGraph: {
      title: blog.seoMeta.title,
      description: blog.seoMeta.description,
      url: `https://vedantverse.in/blog/${blog.slug}`,
      images: [{ url: blog.coverImage || '/og-image.png' }],
      type: 'article',
      publishedTime: blog.publishDate,
      authors: [blog.author?.name || 'Vedant Tiwari'],
      tags: blog.tags,
    },
    twitter: {
      card: 'summary_large_image',
      title: blog.seoMeta.title,
      description: blog.seoMeta.description,
      images: [blog.coverImage || '/og-image.png'],
    },
  };
}

/**
 * Extracts FAQ question/answer pairs from markdown content (under FAQs heading)
 * so FAQPage structured data reflects all questions in the article.
 */
function extractFaqsFromContent(content: string, fallbackSummary: string) {
  const faqSectionMatch = content.split(/^##\s+(?:FAQs|Frequently asked questions)\b/im)[1];
  if (!faqSectionMatch) {
    return [
      {
        '@type': 'Question',
        name: 'What is the main takeaway of this guide?',
        acceptedAnswer: { '@type': 'Answer', text: fallbackSummary },
      },
    ];
  }

  // Stop at the next H2 section (e.g., ## Work with me)
  const faqBody = faqSectionMatch.split(/\n##\s+/)[0] || '';
  const questionBlocks = faqBody.split(/\n###\s+/).slice(1);
  const parsedFaqs = questionBlocks
    .map((block) => {
      const [rawQ, ...rest] = block.split('\n');
      const question = rawQ?.trim();
      const answer = rest
        .map((l) => l.trim())
        .filter(Boolean)
        .join(' ')
        .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
        .replace(/\*\*/g, '');
      if (!question || !answer) return null;
      return {
        '@type': 'Question',
        name: question,
        acceptedAnswer: {
          '@type': 'Answer',
          text: answer,
        },
      };
    })
    .filter(Boolean);

  return parsedFaqs.length > 0
    ? parsedFaqs
    : [
        {
          '@type': 'Question',
          name: 'What is the main takeaway of this guide?',
          acceptedAnswer: { '@type': 'Answer', text: fallbackSummary },
        },
      ];
}

export default async function ArticlePage({ params }: PageProps) {
  const { slug } = await params;
  const blog = getServerBlogBySlug(slug);
  const allBlogs = getServerBlogs();

  if (!blog) {
    notFound();
  }

  const canonicalUrl = `https://vedantverse.in/blog/${blog.slug}`;

  // Inject automated structured schemas inside script tags: Article + FAQPage + BreadcrumbList
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: blog.title,
    image: blog.coverImage.startsWith('http') ? blog.coverImage : `https://vedantverse.in${blog.coverImage}`,
    datePublished: blog.publishDate,
    dateModified: blog.publishDate,
    author: {
      '@type': 'Person',
      name: blog.author?.name || 'Vedant Tiwari',
      jobTitle: blog.author?.role || 'Senior Performance Marketing Executive',
      url: 'https://vedantverse.in',
      image: 'https://vedantverse.in/vedant_portrait.png',
    },
    publisher: {
      '@type': 'Organization',
      name: 'VedantVerse',
      logo: {
        '@type': 'ImageObject',
        url: 'https://vedantverse.in/favicon.png',
      },
    },
    description: blog.seoMeta?.description || blog.summary,
    mainEntityOfPage: {
      '@type': 'WebPage',
      '@id': canonicalUrl,
    },
  };

  const faqLd = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: extractFaqsFromContent(blog.content, blog.summary),
  };

  const breadcrumbLd = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      {
        '@type': 'ListItem',
        position: 1,
        name: 'Home',
        item: 'https://vedantverse.in',
      },
      {
        '@type': 'ListItem',
        position: 2,
        name: 'Blog',
        item: 'https://vedantverse.in/blog',
      },
      {
        '@type': 'ListItem',
        position: 3,
        name: blog.title,
        item: canonicalUrl,
      },
    ],
  };

  return (
    <section>
      {/* JSON-LD Schemas - Sanitized using unicode replacements */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c'),
        }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(faqLd).replace(/</g, '\\u003c'),
        }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(breadcrumbLd).replace(/</g, '\\u003c'),
        }}
      />

      {/* Render Client-Side Views */}
      <ArticleViewClient blog={blog} allBlogs={allBlogs} />
    </section>
  );
}
