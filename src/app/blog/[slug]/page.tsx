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
export const revalidate = 3600;

export async function generateStaticParams() {
  const blogs = getServerBlogs();
  return blogs.map((blog) => ({
    slug: blog.slug,
  }));
}

function clampTitle(raw: string, maxLen = 60): string {
  if (!raw || raw.length <= maxLen) return raw;
  const sliced = raw.slice(0, maxLen);
  const lastSpace = sliced.lastIndexOf(' ');
  return (lastSpace > 30 ? sliced.slice(0, lastSpace) : sliced).trim();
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

  const metaTitle = clampTitle(blog.seoMeta?.title || blog.title, 60);
  const metaDescription = blog.seoMeta?.description || blog.summary;
  const metaImage = blog.coverImage || '/og-image.png';

  return {
    title: metaTitle,
    description: metaDescription,
    alternates: {
      canonical: `https://vedantverse.in/blog/${blog.slug}`,
    },
    openGraph: {
      title: metaTitle,
      description: metaDescription,
      url: `https://vedantverse.in/blog/${blog.slug}`,
      images: [{ url: metaImage }],
      type: 'article',
      publishedTime: blog.publishDate,
      authors: [blog.author?.name || 'Vedant Tiwari'],
      tags: blog.tags,
    },
    twitter: {
      card: 'summary_large_image',
      title: metaTitle,
      description: metaDescription,
      images: [metaImage],
    },
  };
}

/**
 * Extracts FAQ question/answer pairs from markdown content (under FAQs heading)
 * so FAQPage structured data reflects all questions in the article.
 */
function extractFaqsFromContent(content: string) {
  const faqSectionMatch = content.split(/^##\s+(?:FAQs|Frequently asked questions)\b/im)[1];
  if (!faqSectionMatch) {
    return [];
  }

  // Stop at the next H2 section (e.g., ## Work with me)
  const faqBody = faqSectionMatch.split(/\n##\s+/)[0] || '';
  const questionBlocks = faqBody.split(/\n###\s+/).slice(1);
  return questionBlocks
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
    .filter((item): item is { '@type': string; name: string; acceptedAnswer: { '@type': string; text: string } } => Boolean(item));
}

export default async function ArticlePage({ params }: PageProps) {
  const { slug } = await params;
  const blog = getServerBlogBySlug(slug);
  const allBlogs = getServerBlogs();

  if (!blog) {
    notFound();
  }

  const canonicalUrl = `https://vedantverse.in/blog/${blog.slug}`;

  const sameCategory = allBlogs.filter(
    (b) => b.slug !== blog.slug && b.category === blog.category
  );
  const otherPosts = allBlogs.filter(
    (b) => b.slug !== blog.slug && b.category !== blog.category
  );
  const relatedPosts = [...sameCategory, ...otherPosts]
    .slice(0, 3)
    .map(({ slug: relSlug, title, category, readingTime }) => ({
      slug: relSlug,
      title,
      category,
      readingTime,
    }));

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
      sameAs: ['https://www.linkedin.com/in/vedant-tiwarii'],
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

  const extractedFaqs = extractFaqsFromContent(blog.content);
  const faqLd =
    extractedFaqs.length > 0
      ? {
          '@context': 'https://schema.org',
          '@type': 'FAQPage',
          mainEntity: extractedFaqs,
        }
      : null;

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
      {faqLd && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(faqLd).replace(/</g, '\\u003c'),
          }}
        />
      )}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(breadcrumbLd).replace(/</g, '\\u003c'),
        }}
      />

      {/* Render Client-Side Views */}
      <ArticleViewClient blog={blog} relatedPosts={relatedPosts} />
    </section>
  );
}
