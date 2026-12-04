---
name: vedantverse-blog-standard
description: Official editorial standard, structure, and writing blueprint for VedantVerse performance marketing blogs. Use whenever writing, generating, updating, or reviewing blog posts, case studies, or field notes for vedantverse.in.
---

# VedantVerse Performance Marketing Editorial Blueprint

This skill defines the mandatory structure, voice, SEO metadata, internal linking, and schema rules for all articles published on **VedantVerse** (`vedantverse.in/blog`). Every blog post must strictly follow this specification.

---

## 1. Core Principles & Voice

1. **Author Persona**: Vedant Tiwari, Senior Performance Marketing Executive & Media Planner in Mumbai managing paid media across Meta Ads, Google Ads (Search, Shopping, Performance Max, UAC, Demand Gen), GA4, CAPI, DV360, CM360, Quick Commerce, and JioHotstar.
2. **Tone**: Direct, empirical, tactical, zero-fluff. Use exact operational terms (*CPL, CPQL, CPR, CPI, ROAS, MER, EMQ, FCL/LCL negatives, CAPI deduplication, show-up rate*). Never inflate client figures or repeat unverified numbers.
3. **Metric Integrity**: Only cite verified, mathematically consistent numbers matching the client case study pages (e.g., Bellissima ₹802 CPL / ₹1,536 CPQL / 14%→48% show-up; Kaizen ₹624 CPL / ₹771 CPQL / 12%→36% show-up; Pannest 8.50% CTR / 342 B2B leads / ₹247 CPL; HFS Mumineen 3.85x ROAS; Cutistic 4.60x ROAS / ₹7.45L revenue; Koli Catch ₹34→₹18 CPI; TravelKitSR 16.5%→38.2% hook rate).

---

## 2. Mandatory Blog Template Skeleton

### SEO & URL Metadata
- **TITLE TAG (<=60 chars):** `[Primary keyword] | [Benefit] ([Year])`
- **META DESCRIPTION (<=155 chars):** `[Who it's for] + [what they'll learn] + [one proof point]`
- **SLUG:** `/blog/[primary-keyword-hyphenated]`

### In-Article Structural Flow
1. **H1:** `[Title]` (stored as JSON `title` and rendered by the page header)
2. **BYLINE:** `By Vedant Tiwari, Senior Performance Marketing Executive & Media Planner, Mumbai · Updated [date] · [X] min read`
3. **DIRECT ANSWER (40–60 words):** Starting with `**Short answer:**` — give the core tactical answer first, zero intro fluff.
4. **KEY TAKEAWAYS (`## Key takeaways`):** 4–6 concise bullets summarizing actionable rules.
5. **AT A GLANCE TABLE (`## [Industry / Topic] at a glance`):** High-density Markdown comparison or benchmark table.
6. **GRAPHIC VISUAL (`![descriptive alt text](/blog-charts/<slug>-chart.svg)`):** At least 1 table or chart graphic with descriptive alt text.
7. **CHANNEL MECHANICS (`## How [the channel/tactic] works for [industry]`):** Clear explanation of demand type, intent mechanics, or creative/keyword architecture.
8. **STEP-BY-STEP FRAMEWORK (`## Step-by-step setup: [Framework]`):** Numbered sequential implementation steps (`1.`, `2.`, `3.`...) including tracking/compliance checks where applicable.
9. **REAL EXAMPLE (`## Real example: [Client / Metric before→after / What changed / Time window]`):** Verified before→after metric shift, specific operational levers changed, time/campaign window, and link to the matching client case study (`/clients/<slug>`).
10. **COMMON MISTAKES (`## Common mistakes to avoid`):** 5–6 specific bullets detailing costly budget or compliance mistakes.
11. **30-60-90 DAY PLAN (`## 30-60-90 day plan`):** Concrete phased execution (**Days 1–30**, **Days 31–60**, **Days 61–90**).
12. **FAQS (`## Frequently asked questions`):** 5 questions formatted as `### Question?` with direct 2–3 sentence answers each.
13. **WORK WITH ME (`## Work with me`):** One clear consultation CTA (`https://vedantverse.in/#contact`) + direct link to the matching client case study (`/clients/<slug>`) and industry playbook page (`/industries`).
14. **ABOUT THE AUTHOR (`## About the author` — identical on every post):**
    `Vedant Tiwari is a Senior Performance Marketing Executive and Media Planner based in Mumbai. He plans, runs and reports on paid media across Meta Ads and Google Ads, and writes about what works at [VedantVerse](https://vedantverse.in).`

---

## 3. Schema, Internal Links & Media Requirements

- **SCHEMA:** `Article` + `FAQPage` + `BreadcrumbList` JSON-LD (automatically emitted by `src/app/blog/[slug]/page.tsx`).
- **INTERNAL LINKS (Mandatory in every post):**
  1. The matching client case study (`https://vedantverse.in/clients/<slug>` or `/clients/<slug>`), when mapped to a client.
  2. At least **2 related blog posts** (`/blog/<slug-1>`, `/blog/<slug-2>`).
  3. The **industries overview page** (`/industries`).
- **IMAGES:** Custom 16:9 SVG cover (`public/covers/<slug>.svg`) + at least 1 embedded table/chart SVG graphic (`public/blog-charts/<slug>-chart.svg`) with descriptive Markdown alt text.
